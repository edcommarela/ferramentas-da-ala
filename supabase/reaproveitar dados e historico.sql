-- Ferramentas da Ala — Histórico de inscritos + reaproveitar dados e fotos de uma inscrição anterior
-- Pode rodar mais de uma vez (não apaga nada).

-- ========== 1) HISTÓRICO DE INSCRITOS (nome, evento e data) ==========
-- Fica guardado mesmo depois que o evento ou a caravana for excluído. Só o Bispado vê.
create table if not exists public.historico_participacao (
  id bigint generated always as identity primary key,
  origem text not null check (origem in ('caravana','atividade','jovens')),
  origem_id text not null,
  nome text not null,
  evento text not null,
  tipo_evento text not null default '',
  data_evento date,
  inscrito_em timestamptz not null default now(),
  unique (origem, origem_id)
);
alter table public.historico_participacao enable row level security;
drop policy if exists hist_ver on public.historico_participacao;
create policy hist_ver on public.historico_participacao for select to authenticated using (public.meu_papel() = 'bispado');
revoke all on public.historico_participacao from anon, authenticated;
grant select on public.historico_participacao to authenticated;

-- Caravanas e atividades da ala (link de confirmação)
create or replace function public.hist_confirmacao() returns trigger
language plpgsql security definer set search_path = public as $$
declare l record;
begin
  select tipo, nome, data into l from public.atividade_links where id = new.link_id;
  if found then
    insert into public.historico_participacao(origem, origem_id, nome, evento, tipo_evento, data_evento, inscrito_em)
    values (case when l.tipo = 'caravana' then 'caravana' else 'atividade' end, new.id::text, new.nome, l.nome, case when l.tipo = 'caravana' then 'Caravana ao Templo' else 'Atividade da ala' end, l.data, new.criado_em)
    on conflict (origem, origem_id) do nothing;
  end if;
  return new;
end $$;
revoke all on function public.hist_confirmacao() from public;
drop trigger if exists hist_confirmacao_t on public.atividade_confirmacoes;
create trigger hist_confirmacao_t after insert on public.atividade_confirmacoes for each row execute function public.hist_confirmacao();

-- Eventos de Crianças e Jovens (inscrição com autorização)
create or replace function public.hist_inscricao() returns trigger
language plpgsql security definer set search_path = public as $$
declare e record;
begin
  select nome, tipo, inicio into e from public.eventos_externos where id = new.evento_id;
  if found then
    insert into public.historico_participacao(origem, origem_id, nome, evento, tipo_evento, data_evento, inscrito_em)
    values ('jovens', new.id::text, new.nome, e.nome, e.tipo, e.inicio, new.enviado_em)
    on conflict (origem, origem_id) do nothing;
  end if;
  return new;
end $$;
revoke all on function public.hist_inscricao() from public;
drop trigger if exists hist_inscricao_t on public.inscricoes;
create trigger hist_inscricao_t after insert on public.inscricoes for each row execute function public.hist_inscricao();

-- Quem já está inscrito hoje entra no histórico agora
insert into public.historico_participacao(origem, origem_id, nome, evento, tipo_evento, data_evento, inscrito_em)
select case when l.tipo = 'caravana' then 'caravana' else 'atividade' end, c.id::text, c.nome, l.nome,
       case when l.tipo = 'caravana' then 'Caravana ao Templo' else 'Atividade da ala' end, l.data, c.criado_em
from public.atividade_confirmacoes c join public.atividade_links l on l.id = c.link_id
on conflict (origem, origem_id) do nothing;
insert into public.historico_participacao(origem, origem_id, nome, evento, tipo_evento, data_evento, inscrito_em)
select 'jovens', i.id::text, i.nome, e.nome, e.tipo, e.inicio, i.enviado_em
from public.inscricoes i join public.eventos_externos e on e.id = i.evento_id
on conflict (origem, origem_id) do nothing;

-- ========== 2) REAPROVEITAR DADOS E FOTOS DE UMA INSCRIÇÃO ANTERIOR ==========
-- O pai informa o CPF e o nascimento do jovem. As fotos NUNCA voltam para a tela: são copiadas dentro do banco.
-- Os dados só valem enquanto o evento antigo não for excluído.
create table if not exists public.inscricao_consultas (em timestamptz not null default now());
alter table public.inscricao_consultas enable row level security;
revoke all on public.inscricao_consultas from anon, authenticated;
create index if not exists inscricao_consultas_em on public.inscricao_consultas(em);

create or replace function public.so_digitos(p text) returns text
language sql immutable as $$ select regexp_replace(coalesce(p, ''), '\D', '', 'g') $$;

-- Passo 1 (p_confirmar = false): só diz se existe, com o nome escondido (M*** S***) e quais fotos já estão guardadas.
-- Passo 2 (p_confirmar = true): devolve os dados em texto para o pai conferir e corrigir. Fotos não voltam nunca.
create or replace function public.inscricao_anterior(p_token text, p_cpf text, p_nasc date, p_confirmar boolean default false) returns json
language plpgsql security definer set search_path = public as $$
declare e record; a record; v_cpf text := public.so_digitos(p_cpf); v_r1 text; v_mask text; d1 boolean := false; d2 boolean := false; t_foto boolean; t_df boolean; t_dv boolean; v_resp1 jsonb; v_resp2 jsonb;
begin
  select * into e from public.eventos_externos where token = p_token and ativo;
  if not found then return json_build_object('ok', false); end if;
  if length(v_cpf) <> 11 or p_nasc is null then return json_build_object('ok', false); end if;
  if (select count(*) from public.inscricao_consultas where em > now() - interval '10 minutes') > 60 then
    return json_build_object('ok', false, 'limite', true);
  end if;
  insert into public.inscricao_consultas default values;
  delete from public.inscricao_consultas where em < now() - interval '1 day';
  select i.id, i.nome, s.dados into a
    from public.inscricoes i join public.inscricoes_sens s on s.inscricao_id = i.id
   where i.nascimento = p_nasc and public.so_digitos(s.dados->'jovem'->>'cpf') = v_cpf
   order by i.enviado_em desc limit 1;
  if not found then return json_build_object('ok', false); end if;
  -- as fotos podem estar em inscrições diferentes (ex.: a foto no evento 1 e o documento no evento 2): vale a mais recente de cada uma
  select exists (select 1 from public.inscricoes_sens s join public.inscricoes i on i.id = s.inscricao_id where i.nascimento = p_nasc and public.so_digitos(s.dados->'jovem'->>'cpf') = v_cpf and s.foto is not null),
         exists (select 1 from public.inscricoes_sens s join public.inscricoes i on i.id = s.inscricao_id where i.nascimento = p_nasc and public.so_digitos(s.dados->'jovem'->>'cpf') = v_cpf and s.doc_frente is not null),
         exists (select 1 from public.inscricoes_sens s join public.inscricoes i on i.id = s.inscricao_id where i.nascimento = p_nasc and public.so_digitos(s.dados->'jovem'->>'cpf') = v_cpf and s.doc_verso is not null)
    into t_foto, t_df, t_dv;
  v_r1 := public.so_digitos(a.dados->'resp1'->>'cpf');
  if v_r1 <> '' then
    select exists (select 1 from public.inscricoes_sens s where s.doc_resp is not null and public.so_digitos(s.dados->'resp1'->>'cpf') = v_r1),
           exists (select 1 from public.inscricoes_sens s where s.doc_resp2 is not null and public.so_digitos(s.dados->'resp1'->>'cpf') = v_r1)
      into d1, d2;
  end if;
  if not coalesce(p_confirmar, false) then
    select string_agg(left(w, 1) || '***', ' ') into v_mask from unnest(string_to_array(btrim(a.nome), ' ')) w where w <> '';
    return json_build_object('ok', true, 'nome', coalesce(v_mask, ''), 'fotos', json_build_object('foto', t_foto, 'doc_frente', t_df, 'doc_verso', t_dv), 'doc_resp', d1, 'doc_resp2', d2);
  end if;
  v_resp1 := coalesce(a.dados->'resp1', '{}'::jsonb);
  v_resp2 := coalesce(a.dados->'resp2', '{}'::jsonb);
  return json_build_object('ok', true, 'nome', a.nome,
    'jovem', (a.dados->'jovem') - 'camiseta' - 'foto' - 'doc_frente' - 'doc_verso',
    'resp1', v_resp1, 'resp2', v_resp2,
    'fotos', json_build_object('foto', t_foto, 'doc_frente', t_df, 'doc_verso', t_dv), 'doc_resp', d1, 'doc_resp2', d2);
end $$;

-- Depois que a inscrição nova foi enviada: copia as fotos que o pai escolheu aproveitar (de dentro do banco, sem passar pela tela).
create or replace function public.inscricao_reaproveitar(p_token text, p_cpf text, p_nasc date, p_resp boolean default false) returns integer
language plpgsql security definer set search_path = public as $$
declare e record; t record; v_cpf text := public.so_digitos(p_cpf); v_r1 text; v_n int := 0; f text; d text; d2 text;
begin
  select * into e from public.eventos_externos where token = p_token and ativo;
  if not found or length(v_cpf) <> 11 or p_nasc is null then return 0; end if;
  -- a inscrição nova (enviada há poucos minutos) deste jovem neste evento
  select i.id, s.dados, s.foto, s.doc_frente, s.doc_verso, s.doc_resp, s.doc_resp2 into t
    from public.inscricoes i join public.inscricoes_sens s on s.inscricao_id = i.id
   where i.evento_id = e.id and i.nascimento = p_nasc and public.so_digitos(s.dados->'jovem'->>'cpf') = v_cpf
     and i.enviado_em > now() - interval '15 minutes'
   order by i.enviado_em desc, i.id desc limit 1;
  if not found then return 0; end if;
  if t.foto is null then
    update public.inscricoes_sens set foto = (select s.foto from public.inscricoes_sens s join public.inscricoes i on i.id = s.inscricao_id
        where s.inscricao_id < t.id and s.foto is not null and i.nascimento = p_nasc and public.so_digitos(s.dados->'jovem'->>'cpf') = v_cpf order by i.enviado_em desc limit 1)
     where inscricao_id = t.id and foto is null;
    if found then v_n := v_n + 1; end if;
  end if;
  if t.doc_frente is null then
    update public.inscricoes_sens set doc_frente = (select s.doc_frente from public.inscricoes_sens s join public.inscricoes i on i.id = s.inscricao_id
        where s.inscricao_id < t.id and s.doc_frente is not null and i.nascimento = p_nasc and public.so_digitos(s.dados->'jovem'->>'cpf') = v_cpf order by i.enviado_em desc limit 1)
     where inscricao_id = t.id and doc_frente is null;
    if found then v_n := v_n + 1; end if;
  end if;
  if t.doc_verso is null then
    update public.inscricoes_sens set doc_verso = (select s.doc_verso from public.inscricoes_sens s join public.inscricoes i on i.id = s.inscricao_id
        where s.inscricao_id < t.id and s.doc_verso is not null and i.nascimento = p_nasc and public.so_digitos(s.dados->'jovem'->>'cpf') = v_cpf order by i.enviado_em desc limit 1)
     where inscricao_id = t.id and doc_verso is null;
    if found then v_n := v_n + 1; end if;
  end if;
  if coalesce(p_resp, false) then
    v_r1 := public.so_digitos(t.dados->'resp1'->>'cpf');
    if v_r1 <> '' then
      if t.doc_resp is null then
        update public.inscricoes_sens set doc_resp = (select s.doc_resp from public.inscricoes_sens s
            where s.inscricao_id < t.id and s.doc_resp is not null and public.so_digitos(s.dados->'resp1'->>'cpf') = v_r1 order by s.inscricao_id desc limit 1)
         where inscricao_id = t.id and doc_resp is null;
        if found then v_n := v_n + 1; end if;
      end if;
      if t.doc_resp2 is null then
        update public.inscricoes_sens set doc_resp2 = (select s.doc_resp2 from public.inscricoes_sens s
            where s.inscricao_id < t.id and s.doc_resp2 is not null and public.so_digitos(s.dados->'resp1'->>'cpf') = v_r1 order by s.inscricao_id desc limit 1)
         where inscricao_id = t.id and doc_resp2 is null;
        if found then v_n := v_n + 1; end if;
      end if;
    end if;
  end if;
  -- os avisos dos líderes ("tem documento") passam a refletir as fotos copiadas
  update public.inscricoes i set tem_doc = true from public.inscricoes_sens s where s.inscricao_id = i.id and i.id = t.id and s.doc_frente is not null;
  update public.inscricoes i set tem_docresp = true from public.inscricoes_sens s where s.inscricao_id = i.id and i.id = t.id and s.doc_resp is not null;
  return v_n;
end $$;

revoke all on function public.inscricao_anterior(text, text, date, boolean) from public;
revoke all on function public.inscricao_reaproveitar(text, text, date, boolean) from public;
grant execute on function public.inscricao_anterior(text, text, date, boolean) to anon, authenticated;
grant execute on function public.inscricao_reaproveitar(text, text, date, boolean) to anon, authenticated;
