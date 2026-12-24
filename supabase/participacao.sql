-- FERRAMENTAS DA ALA — confirmação de participação em atividades e caravanas (link público)
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run. Pode rodar de novo sem problema.
-- Rode DEPOIS de "acessos pessoais.sql". O membro abre o link, digita nome completo, idade e número
-- do documento; se tiver menos de 18 anos, envia também a foto da autorização assinada pelos pais.
-- Quem tem acesso a Planejamento (Atividades da Ala e Caravanas ao Templo) vê nome, idade e se a autorização chegou. Documento e foto: só o Bispado.

create table if not exists public.atividade_links (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  token text not null unique,
  nome text not null check (char_length(nome) between 2 and 150),
  data date,
  hora text not null default '' check (char_length(hora) <= 20),
  local text not null default '' check (char_length(local) <= 200),
  org text not null default '' check (char_length(org) <= 100),
  ativo boolean not null default true
);
alter table public.atividade_links add column if not exists tipo text not null default 'atividade';
alter table public.atividade_links add column if not exists retorno text not null default '';
alter table public.atividade_links add column if not exists valor text not null default '';
alter table public.atividade_links add column if not exists detalhes text not null default '';
alter table public.atividade_links add column if not exists cartaz text check (cartaz is null or char_length(cartaz) <= 2500000);
alter table public.atividade_links add column if not exists onibus_vagas int check (onibus_vagas is null or onibus_vagas between 1 and 500);
alter table public.atividade_links add column if not exists vagas int check (vagas is null or vagas between 1 and 1000);
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'atividade_links_tipo_chk') then
    alter table public.atividade_links add constraint atividade_links_tipo_chk check (tipo in ('atividade','caravana'));
  end if;
end $$;
alter table public.atividade_links enable row level security;
drop policy if exists al_all on public.atividade_links;
create policy al_all on public.atividade_links for all to authenticated
  using (public.pode_acessar('planejamento')) with check (public.pode_acessar('planejamento'));
revoke all on public.atividade_links from anon;
grant select, insert, update, delete on public.atividade_links to authenticated;

create table if not exists public.atividade_confirmacoes (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.atividade_links(id) on delete cascade,
  criado_em timestamptz not null default now(),
  nome text not null check (char_length(nome) between 3 and 120),
  idade int not null check (idade between 0 and 120),
  menor boolean not null default false,
  tem_aut boolean not null default false
);
alter table public.atividade_confirmacoes add column if not exists onibus boolean not null default false;
alter table public.atividade_confirmacoes add column if not exists acompanhado boolean not null default false;
alter table public.atividade_confirmacoes add column if not exists cancel_token text;
alter table public.atividade_confirmacoes add column if not exists pago boolean not null default false;
alter table public.atividade_confirmacoes add column if not exists espera boolean not null default false;
create index if not exists atividade_conf_link on public.atividade_confirmacoes(link_id);
alter table public.atividade_confirmacoes enable row level security;
drop policy if exists ac_ver on public.atividade_confirmacoes;
create policy ac_ver on public.atividade_confirmacoes for select to authenticated using (public.pode_acessar('planejamento'));
drop policy if exists ac_del on public.atividade_confirmacoes;
create policy ac_del on public.atividade_confirmacoes for delete to authenticated using (public.pode_acessar('planejamento'));
drop policy if exists ac_upd on public.atividade_confirmacoes;
create policy ac_upd on public.atividade_confirmacoes for update to authenticated using (public.pode_acessar('planejamento')) with check (public.pode_acessar('planejamento'));
revoke all on public.atividade_confirmacoes from anon;
grant select, delete on public.atividade_confirmacoes to authenticated;
grant update (pago) on public.atividade_confirmacoes to authenticated;

create table if not exists public.atividade_conf_sens (
  conf_id uuid primary key references public.atividade_confirmacoes(id) on delete cascade,
  documento text not null default '' check (char_length(documento) <= 40),
  foto_aut text check (foto_aut is null or char_length(foto_aut) <= 2500000)
);
alter table public.atividade_conf_sens enable row level security;
drop policy if exists acs_ver on public.atividade_conf_sens;
create policy acs_ver on public.atividade_conf_sens for select to authenticated using (public.meu_papel() = 'bispado');
revoke all on public.atividade_conf_sens from anon;
grant select on public.atividade_conf_sens to authenticated;

create or replace function public.atividade_info(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare l record; v_ala text; v_tot int; v_bus int; v_esp int;
begin
  select * into l from public.atividade_links where token = p_token;
  if not found then return json_build_object('ok', false); end if;
  select valor into v_ala from public.config_ala where chave = 'ala';
  select count(*) filter (where not espera), count(*) filter (where onibus and not espera), count(*) filter (where espera) into v_tot, v_bus, v_esp from public.atividade_confirmacoes where link_id = l.id;
  return json_build_object('ok', true, 'ativo', l.ativo, 'nome', l.nome, 'data', l.data, 'hora', l.hora, 'local', l.local, 'org', l.org, 'tipo', l.tipo, 'retorno', l.retorno, 'valor', l.valor, 'detalhes', l.detalhes, 'cartaz', l.cartaz, 'vagas', l.vagas, 'total', v_tot, 'onibus_vagas', l.onibus_vagas, 'onibus_usados', v_bus, 'espera', v_esp, 'ala', coalesce(v_ala, ''));
end $$;

-- Lista pública só com os NOMES de quem já confirmou (sem idade, documento ou foto)
create or replace function public.atividade_lista(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare l record;
begin
  select * into l from public.atividade_links where token = p_token;
  if not found then return '[]'::json; end if;
  return coalesce((select json_agg(x.nome order by x.criado_em) from public.atividade_confirmacoes x where x.link_id = l.id and not x.espera), '[]'::json);
end $$;

create or replace function public.atividade_norm(p text) returns text language sql immutable as $$
  select lower(regexp_replace(btrim(coalesce(p,'')), '[^[:alnum:]]+', '', 'g'))
$$;

drop function if exists public.atividade_confirmar(text,text,int,text,text);
drop function if exists public.atividade_confirmar(text,text,int,text,text,boolean);
drop function if exists public.atividade_confirmar(text,text,int,text,text,boolean,boolean);
create or replace function public.atividade_confirmar(p_token text, p_nome text, p_idade int, p_doc text, p_foto text, p_onibus boolean default false, p_acompanhado boolean default false) returns text
language plpgsql security definer set search_path = public as $$
declare l record; v_id uuid; v_menor boolean; v_ct text; v_esp boolean := false;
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
  v_menor := p_idade < 18;
  if v_menor and not coalesce(p_acompanhado,false) and (p_foto is null or p_foto not like 'data:image/%') then raise exception 'envie a foto da autorização'; end if;
  if p_foto is not null and char_length(p_foto) > 2500000 then raise exception 'foto muito grande'; end if;
  if (select count(*) from public.atividade_confirmacoes where link_id = l.id and criado_em > now() - interval '1 hour') > 300 then raise exception 'muitos envios, tente mais tarde'; end if;
  v_ct := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.atividade_confirmacoes(link_id, nome, idade, menor, tem_aut, onibus, acompanhado, cancel_token, espera)
  values (l.id, left(btrim(p_nome),120), p_idade, v_menor, v_menor and not coalesce(p_acompanhado,false) and p_foto is not null, coalesce(p_onibus,false) and not v_esp, v_menor and coalesce(p_acompanhado,false), v_ct, v_esp) returning id into v_id;
  insert into public.atividade_conf_sens(conf_id, documento, foto_aut)
  values (v_id, left(btrim(p_doc),40), case when v_menor and not coalesce(p_acompanhado,false) then p_foto else null end);
  return case when v_esp then 'E:' || v_ct else v_ct end;
end $$;

-- Inclusão pela liderança (mesmas regras de nome, documento, vagas e ônibus; não exige foto do menor)
create or replace function public.atividade_adicionar(p_link uuid, p_nome text, p_idade int, p_doc text, p_onibus boolean default false, p_acompanhado boolean default false, p_foto text default null) returns void
language plpgsql security definer set search_path = public as $$
declare l record; v_id uuid; v_menor boolean;
begin
  if not public.pode_acessar('planejamento') then raise exception 'sem permissão'; end if;
  select * into l from public.atividade_links where id = p_link;
  if not found then raise exception 'não encontrado'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 3 then raise exception 'informe o nome completo'; end if;
  if p_idade is null or p_idade < 0 or p_idade > 120 then raise exception 'informe a idade'; end if;
  if char_length(btrim(coalesce(p_doc,''))) < 4 then raise exception 'informe o número do documento'; end if;
  if p_foto is not null and (p_foto not like 'data:image/%' or char_length(p_foto) > 2500000) then raise exception 'foto inválida'; end if;
  if l.vagas is not null and (select count(*) from public.atividade_confirmacoes where link_id = l.id and not espera) >= l.vagas then raise exception 'lotado'; end if;
  if coalesce(p_onibus,false) then
    if l.onibus_vagas is null then raise exception 'sem ônibus'; end if;
    if (select count(*) from public.atividade_confirmacoes where link_id = l.id and onibus) >= l.onibus_vagas then raise exception 'onibus lotado'; end if;
  end if;
  if exists (select 1 from public.atividade_confirmacoes where link_id = l.id and public.atividade_norm(nome) = public.atividade_norm(p_nome)) then raise exception 'ja inscrito'; end if;
  if exists (select 1 from public.atividade_confirmacoes c join public.atividade_conf_sens s on s.conf_id = c.id where c.link_id = l.id and public.atividade_norm(s.documento) = public.atividade_norm(p_doc)) then raise exception 'ja inscrito'; end if;
  v_menor := p_idade < 18;
  insert into public.atividade_confirmacoes(link_id, nome, idade, menor, tem_aut, onibus, acompanhado)
  values (l.id, left(btrim(p_nome),120), p_idade, v_menor, v_menor and not coalesce(p_acompanhado,false) and p_foto is not null, coalesce(p_onibus,false), v_menor and coalesce(p_acompanhado,false)) returning id into v_id;
  insert into public.atividade_conf_sens(conf_id, documento, foto_aut)
  values (v_id, left(btrim(p_doc),40), case when v_menor and not coalesce(p_acompanhado,false) then p_foto else null end);
end $$;
revoke all on function public.atividade_adicionar(uuid,text,int,text,boolean,boolean,text) from public;
grant execute on function public.atividade_adicionar(uuid,text,int,text,boolean,boolean,text) to authenticated;

-- A própria pessoa cancela a sua confirmação (o código fica só no aparelho em que ela confirmou)
create or replace function public.atividade_cancelar(p_token text, p_cancel text) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_cancel is null or char_length(p_cancel) < 20 then return false; end if;
  delete from public.atividade_confirmacoes c using public.atividade_links l
   where c.link_id = l.id and l.token = p_token and c.cancel_token = p_cancel;
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke all on function public.atividade_cancelar(text,text) from public;
grant execute on function public.atividade_cancelar(text,text) to anon, authenticated;

-- Edição pela liderança (nome, idade, ônibus, acompanhado; documento só pelo Bispado)
create or replace function public.atividade_editar(p_id uuid, p_nome text, p_idade int, p_onibus boolean, p_acompanhado boolean, p_doc text default null) returns void
language plpgsql security definer set search_path = public as $$
declare c record; l record; v_menor boolean; v_doc text;
begin
  if not public.pode_acessar('planejamento') then raise exception 'sem permissão'; end if;
  select * into c from public.atividade_confirmacoes where id = p_id;
  if not found then raise exception 'não encontrado'; end if;
  select * into l from public.atividade_links where id = c.link_id;
  if char_length(btrim(coalesce(p_nome,''))) < 3 then raise exception 'informe o nome completo'; end if;
  if p_idade is null or p_idade < 0 or p_idade > 120 then raise exception 'informe a idade'; end if;
  if exists (select 1 from public.atividade_confirmacoes x where x.link_id = c.link_id and x.id <> c.id and public.atividade_norm(x.nome) = public.atividade_norm(p_nome)) then raise exception 'ja inscrito'; end if;
  if p_doc is not null and public.meu_papel() = 'bispado' then
    if char_length(btrim(p_doc)) < 4 then raise exception 'informe o número do documento'; end if;
    if exists (select 1 from public.atividade_confirmacoes x join public.atividade_conf_sens s on s.conf_id = x.id where x.link_id = c.link_id and x.id <> c.id and public.atividade_norm(s.documento) = public.atividade_norm(p_doc)) then raise exception 'ja inscrito'; end if;
  end if;
  if coalesce(p_onibus,false) and not c.onibus then
    if l.onibus_vagas is null then raise exception 'sem ônibus'; end if;
    if (select count(*) from public.atividade_confirmacoes where link_id = c.link_id and onibus) >= l.onibus_vagas then raise exception 'onibus lotado'; end if;
  end if;
  v_menor := p_idade < 18;
  update public.atividade_confirmacoes set nome = left(btrim(p_nome),120), idade = p_idade, menor = v_menor,
    onibus = coalesce(p_onibus,false), acompanhado = v_menor and coalesce(p_acompanhado,false),
    tem_aut = v_menor and not coalesce(p_acompanhado,false) and exists (select 1 from public.atividade_conf_sens s where s.conf_id = c.id and s.foto_aut is not null)
  where id = c.id;
  if p_doc is not null and public.meu_papel() = 'bispado' then
    update public.atividade_conf_sens set documento = left(btrim(p_doc),40) where conf_id = c.id;
  end if;
end $$;
revoke all on function public.atividade_editar(uuid,text,int,boolean,boolean,text) from public;
grant execute on function public.atividade_editar(uuid,text,int,boolean,boolean,text) to authenticated;

revoke all on function public.atividade_info(text) from public;
revoke all on function public.atividade_confirmar(text,text,int,text,text,boolean,boolean) from public;
grant execute on function public.atividade_info(text) to anon, authenticated;
revoke all on function public.atividade_lista(text) from public;
grant execute on function public.atividade_lista(text) to anon, authenticated;
grant execute on function public.atividade_confirmar(text,text,int,text,text,boolean,boolean) to anon, authenticated;

-- 5) A própria pessoa corrige os dados de quem inscreveu (usa o código guardado no aparelho)
create or replace function public.atividade_meu(p_token text, p_cancel text) returns json
language plpgsql stable security definer set search_path = public as $$
declare r record;
begin
  if p_cancel is null or char_length(p_cancel) < 20 then return json_build_object('ok', false); end if;
  select c.nome, c.idade, c.onibus, c.acompanhado, s.documento, (s.foto_aut is not null) as tem_foto into r
    from public.atividade_confirmacoes c join public.atividade_links l on l.id = c.link_id
    left join public.atividade_conf_sens s on s.conf_id = c.id
   where l.token = p_token and c.cancel_token = p_cancel;
  if not found then return json_build_object('ok', false); end if;
  return json_build_object('ok', true, 'nome', r.nome, 'idade', r.idade, 'onibus', r.onibus, 'acompanhado', r.acompanhado, 'doc', coalesce(r.documento, ''), 'tem_foto', coalesce(r.tem_foto, false));
end $$;
revoke all on function public.atividade_meu(text,text) from public;
grant execute on function public.atividade_meu(text,text) to anon, authenticated;

create or replace function public.atividade_editar_meu(p_token text, p_cancel text, p_nome text, p_idade int, p_doc text, p_onibus boolean, p_acompanhado boolean, p_foto text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare c record; l record; v_menor boolean; v_foto boolean;
begin
  if p_cancel is null or char_length(p_cancel) < 20 then return false; end if;
  select cc.* into c from public.atividade_confirmacoes cc join public.atividade_links ll on ll.id = cc.link_id where ll.token = p_token and cc.cancel_token = p_cancel;
  if not found then return false; end if;
  select * into l from public.atividade_links where id = c.link_id;
  if not l.ativo then raise exception 'confirmações encerradas'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 3 then raise exception 'informe o nome completo'; end if;
  if p_idade is null or p_idade < 0 or p_idade > 120 then raise exception 'informe a idade'; end if;
  if char_length(btrim(coalesce(p_doc,''))) < 4 then raise exception 'informe o número do documento'; end if;
  if exists (select 1 from public.atividade_confirmacoes x where x.link_id = c.link_id and x.id <> c.id and public.atividade_norm(x.nome) = public.atividade_norm(p_nome)) then raise exception 'ja inscrito'; end if;
  if exists (select 1 from public.atividade_confirmacoes x join public.atividade_conf_sens s on s.conf_id = x.id where x.link_id = c.link_id and x.id <> c.id and public.atividade_norm(s.documento) = public.atividade_norm(p_doc)) then raise exception 'ja inscrito'; end if;
  if coalesce(p_onibus,false) and not c.onibus then
    if l.onibus_vagas is null then raise exception 'sem ônibus'; end if;
    if (select count(*) from public.atividade_confirmacoes where link_id = c.link_id and onibus) >= l.onibus_vagas then raise exception 'onibus lotado'; end if;
  end if;
  if p_foto is not null and (p_foto not like 'data:image/%' or char_length(p_foto) > 2500000) then raise exception 'foto inválida'; end if;
  v_menor := p_idade < 18;
  v_foto := p_foto is not null or exists (select 1 from public.atividade_conf_sens s where s.conf_id = c.id and s.foto_aut is not null);
  if v_menor and not coalesce(p_acompanhado,false) and not v_foto then raise exception 'envie a foto da autorização'; end if;
  update public.atividade_confirmacoes set nome = left(btrim(p_nome),120), idade = p_idade, menor = v_menor, onibus = coalesce(p_onibus,false),
    acompanhado = v_menor and coalesce(p_acompanhado,false), tem_aut = v_menor and not coalesce(p_acompanhado,false) and v_foto
   where id = c.id;
  update public.atividade_conf_sens set documento = left(btrim(p_doc),40),
    foto_aut = case when v_menor and not coalesce(p_acompanhado,false) then coalesce(p_foto, foto_aut) else null end
   where conf_id = c.id;
  return true;
end $$;
revoke all on function public.atividade_editar_meu(text,text,text,int,text,boolean,boolean,text) from public;
grant execute on function public.atividade_editar_meu(text,text,text,int,text,boolean,boolean,text) to anon, authenticated;

-- Lista de espera: a liderança chama uma pessoa para os confirmados (só se houver vaga)
create or replace function public.atividade_chamar(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c record; l record;
begin
  if not public.pode_acessar('planejamento') then raise exception 'sem permissão'; end if;
  select * into c from public.atividade_confirmacoes where id = p_id;
  if not found then raise exception 'não encontrado'; end if;
  select * into l from public.atividade_links where id = c.link_id;
  if l.vagas is not null and (select count(*) from public.atividade_confirmacoes where link_id = c.link_id and not espera) >= l.vagas then raise exception 'lotado'; end if;
  update public.atividade_confirmacoes set espera = false where id = p_id;
end $$;
revoke all on function public.atividade_chamar(uuid) from public;
grant execute on function public.atividade_chamar(uuid) to authenticated;
