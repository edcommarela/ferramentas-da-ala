-- FERRAMENTAS DA ALA — Caravanas ao Templo: caronas, Batistério (com ordenanças) e horário da sessão
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run. Pode rodar de novo sem problema.
-- Rode DEPOIS de "participacao.sql".
-- Ônibus continua opcional (sem limite de lugares no ônibus = caravana sem ônibus). Limite total de inscritos vazio = sem limite.

alter table public.atividade_links add column if not exists sessao text not null default '' check (char_length(sessao) <= 20);
alter table public.atividade_links add column if not exists carona boolean not null default false;
alter table public.atividade_links add column if not exists batisterio boolean not null default false;
alter table public.atividade_links add column if not exists bat_vagas int check (bat_vagas is null or bat_vagas between 1 and 500);   -- vazio = sem limite
alter table public.atividade_links add column if not exists link_agenda text not null default '' check (char_length(link_agenda) <= 300);

alter table public.atividade_confirmacoes add column if not exists carona text not null default '' check (carona in ('','preciso','proprio','oferece'));
alter table public.atividade_confirmacoes add column if not exists carona_vagas int not null default 0 check (carona_vagas between 0 and 20);
alter table public.atividade_confirmacoes add column if not exists carro uuid;      -- carro (confirmação de quem oferece) em que a pessoa foi encaixada
alter table public.atividade_confirmacoes add column if not exists bat boolean not null default false;
alter table public.atividade_confirmacoes add column if not exists ordenanca text not null default '' check (ordenanca in ('','Batismo','Iniciatória','Investidura','Selamento'));
alter table public.atividade_confirmacoes add column if not exists bat_ctrl text not null default '' check (bat_ctrl in ('','conf','espera'));
alter table public.atividade_confirmacoes add column if not exists agenda boolean not null default false;   -- agendamento pelo site feito
grant update (carro, bat_ctrl, agenda) on public.atividade_confirmacoes to authenticated;

create or replace function public.atividade_info(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare l record; v_ala text; v_tot int; v_bus int; v_esp int;
begin
  select * into l from public.atividade_links where token = p_token;
  if not found then return json_build_object('ok', false); end if;
  select valor into v_ala from public.config_ala where chave = 'ala';
  select count(*) filter (where not espera), count(*) filter (where onibus and not espera), count(*) filter (where espera) into v_tot, v_bus, v_esp from public.atividade_confirmacoes where link_id = l.id;
  return json_build_object('ok', true, 'ativo', l.ativo, 'nome', l.nome, 'data', l.data, 'hora', l.hora, 'local', l.local, 'org', l.org, 'tipo', l.tipo, 'retorno', l.retorno, 'valor', l.valor, 'detalhes', l.detalhes, 'cartaz', l.cartaz, 'vagas', l.vagas, 'total', v_tot, 'onibus_vagas', l.onibus_vagas, 'onibus_usados', v_bus, 'espera', v_esp, 'ala', coalesce(v_ala, ''),
    'sessao', l.sessao, 'carona', l.carona, 'batisterio', l.batisterio, 'bat_vagas', l.bat_vagas, 'link_agenda', l.link_agenda);
end $$;

drop function if exists public.atividade_confirmar(text,text,int,text,text,boolean,boolean);
create or replace function public.atividade_confirmar(p_token text, p_nome text, p_idade int, p_doc text, p_foto text, p_onibus boolean default false, p_acompanhado boolean default false, p_carona text default '', p_carona_vagas int default 0, p_bat boolean default false, p_ordenanca text default '') returns text
language plpgsql security definer set search_path = public as $$
declare l record; v_id uuid; v_menor boolean; v_ct text; v_esp boolean := false; v_car text := coalesce(p_carona,''); v_vg int := 0; v_bat boolean := false; v_ord text := '';
begin
  select * into l from public.atividade_links where token = p_token;
  if not found or not l.ativo then raise exception 'confirmações encerradas'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 3 then raise exception 'informe o nome completo'; end if;
  if p_idade is null or p_idade < 0 or p_idade > 120 then raise exception 'informe a idade'; end if;
  if char_length(btrim(coalesce(p_doc,''))) < 4 then raise exception 'informe o número do documento'; end if;
  if l.vagas is not null and (select count(*) from public.atividade_confirmacoes where link_id = l.id and not espera) >= l.vagas then v_esp := true; end if;
  if coalesce(p_onibus,false) and not v_esp then
    if l.onibus_vagas is null then raise exception 'sem ônibus'; end if;
    if (select count(*) from public.atividade_confirmacoes where link_id = l.id and onibus) >= l.onibus_vagas then raise exception 'onibus lotado'; end if;
  end if;
  if exists (select 1 from public.atividade_confirmacoes where link_id = l.id and public.atividade_norm(nome) = public.atividade_norm(p_nome)) then raise exception 'ja inscrito'; end if;
  if exists (select 1 from public.atividade_confirmacoes c join public.atividade_conf_sens s on s.conf_id = c.id where c.link_id = l.id and public.atividade_norm(s.documento) = public.atividade_norm(p_doc)) then raise exception 'ja inscrito'; end if;
  if v_car not in ('','preciso','proprio','oferece') then raise exception 'dados inválidos'; end if;
  if not l.carona then v_car := ''; end if;
  if v_car = 'oferece' then
    if p_carona_vagas is null or p_carona_vagas < 1 or p_carona_vagas > 20 then raise exception 'informe os lugares do carro'; end if;
    v_vg := p_carona_vagas;
  end if;
  if l.batisterio and coalesce(p_bat,false) then
    if coalesce(p_ordenanca,'') not in ('Batismo','Iniciatória','Investidura','Selamento') then raise exception 'escolha a ordenança'; end if;
    v_bat := true; v_ord := p_ordenanca;
  end if;
  v_menor := p_idade < 18;
  if v_menor and not coalesce(p_acompanhado,false) and (p_foto is null or p_foto not like 'data:image/%') then raise exception 'envie a foto da autorização'; end if;
  if p_foto is not null and char_length(p_foto) > 2500000 then raise exception 'foto muito grande'; end if;
  if (select count(*) from public.atividade_confirmacoes where link_id = l.id and criado_em > now() - interval '1 hour') > 300 then raise exception 'muitos envios, tente mais tarde'; end if;
  v_ct := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.atividade_confirmacoes(link_id, nome, idade, menor, tem_aut, onibus, acompanhado, cancel_token, espera, carona, carona_vagas, bat, ordenanca)
  values (l.id, left(btrim(p_nome),120), p_idade, v_menor, v_menor and not coalesce(p_acompanhado,false) and p_foto is not null, coalesce(p_onibus,false) and not v_esp, v_menor and coalesce(p_acompanhado,false), v_ct, v_esp, case when v_esp then '' else v_car end, case when v_esp then 0 else v_vg end, v_bat, v_ord) returning id into v_id;
  insert into public.atividade_conf_sens(conf_id, documento, foto_aut)
  values (v_id, left(btrim(p_doc),40), case when v_menor and not coalesce(p_acompanhado,false) then p_foto else null end);
  return case when v_esp then 'E:' || v_ct else v_ct end;
end $$;

revoke all on function public.atividade_info(text) from public;
grant execute on function public.atividade_info(text) to anon, authenticated;
revoke all on function public.atividade_confirmar(text,text,int,text,text,boolean,boolean,text,int,boolean,text) from public;
grant execute on function public.atividade_confirmar(text,text,int,text,text,boolean,boolean,text,int,boolean,text) to anon, authenticated;
