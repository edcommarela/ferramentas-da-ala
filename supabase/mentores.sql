-- FERRAMENTAS DA ALA — menu "Banco de Mentores" (conecta mentores e membros que pedem mentoria)
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run.
-- Rode DEPOIS de "acessos pessoais.sql" e de jovens.sql. Pode rodar de novo sem problema.
-- Um único link público: a pessoa escolhe se quer ser Mentor ou pedir um Mentor.
-- Privacidade: o mentor aprovado vê no mural só nome, área e resumo curto (e só de quem autorizou).
-- Detalhes e telefone ficam numa tabela que SÓ o Bispado lê; o contato só é liberado ao mentor
-- depois que o Bispado aprova a candidatura dele. O mentor entra por um link pessoal (sem conta),
-- que o Bispado envia depois de aprovar o cadastro.

-- 1) Libera o novo menu "mentores" (só Bispado) nas tabelas de dados e de permissões
do $$
declare c record;
begin
  for c in select conname, conrelid::regclass::text as t from pg_constraint
           where contype='c' and conrelid in ('public.dados_app'::regclass,'public.permissoes'::regclass,'public.acessos_pessoa'::regclass)
             and pg_get_constraintdef(oid) like '%comunicacao%'
  loop execute format('alter table %s drop constraint %I', c.t, c.conname); end loop;
end $$;
alter table public.dados_app add constraint dados_app_app_check check (app in ('lembre','reuniao','planejamento','comunicacao','jovens','mentores'));
alter table public.permissoes add constraint permissoes_app_check check (app in ('lembre','reuniao','planejamento','comunicacao','jovens','mentores'));
alter table public.acessos_pessoa add constraint acessos_pessoa_app_check check (app in ('lembre','reuniao','planejamento','comunicacao','jovens','mentores'));

-- 2) Mentores (se cadastram pelo link público; o Bispado aprova e envia o link pessoal)
create extension if not exists pgcrypto;
create table if not exists public.mentores (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  token text not null unique default translate(encode(gen_random_bytes(18), 'base64'), '+/=', 'abc'),
  nome text not null check (char_length(nome) between 2 and 100),
  ala text not null default '' check (char_length(ala) <= 100),
  estaca text not null default '' check (char_length(estaca) <= 100),
  areas text[] not null default '{}',
  vagas int not null default 2 check (vagas between 1 and 20),
  tel text not null default '' check (char_length(tel) <= 30),
  email text not null default '' check (char_length(email) <= 120),
  obs text not null default '' check (char_length(obs) <= 500),
  aprovado boolean not null default false
);
alter table public.mentores add column if not exists ala text not null default '';
alter table public.mentores add column if not exists estaca text not null default '';
alter table public.mentores add column if not exists email text not null default '';
alter table public.mentores enable row level security;
drop policy if exists mt_ver on public.mentores;
create policy mt_ver on public.mentores for select to authenticated using (public.meu_papel() = 'bispado');
drop policy if exists mt_adm on public.mentores;
create policy mt_adm on public.mentores for update to authenticated using (public.meu_papel() = 'bispado') with check (public.meu_papel() = 'bispado');
drop policy if exists mt_del on public.mentores;
create policy mt_del on public.mentores for delete to authenticated using (public.meu_papel() = 'bispado');
revoke all on public.mentores from anon;
grant select, update, delete on public.mentores to authenticated;

-- 3) Pedidos de mentoria e dados sensíveis (só Bispado)
create table if not exists public.pedidos_mentoria (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  nome text not null check (char_length(nome) between 2 and 100),
  ala text not null default '' check (char_length(ala) <= 100),
  estaca text not null default '' check (char_length(estaca) <= 100),
  area text not null check (area in ('Emprego','Estudos')),
  resumo text not null default '' check (char_length(resumo) <= 300),
  status text not null default 'aberto' check (status in ('aberto','ativo','concluido','cancelado'))
);
alter table public.pedidos_mentoria add column if not exists ala text not null default '';
alter table public.pedidos_mentoria add column if not exists estaca text not null default '';
create index if not exists pedidos_mentoria_status on public.pedidos_mentoria(status);
alter table public.pedidos_mentoria enable row level security;
drop policy if exists pm_ver on public.pedidos_mentoria;
create policy pm_ver on public.pedidos_mentoria for select to authenticated using (public.meu_papel() = 'bispado');
drop policy if exists pm_adm on public.pedidos_mentoria;
create policy pm_adm on public.pedidos_mentoria for update to authenticated using (public.meu_papel() = 'bispado') with check (public.meu_papel() = 'bispado');
drop policy if exists pm_del on public.pedidos_mentoria;
create policy pm_del on public.pedidos_mentoria for delete to authenticated using (public.meu_papel() = 'bispado');
revoke all on public.pedidos_mentoria from anon;
grant select, update, delete on public.pedidos_mentoria to authenticated;

create table if not exists public.pedidos_sens (
  pedido_id uuid primary key references public.pedidos_mentoria(id) on delete cascade,
  detalhes text not null default '' check (char_length(detalhes) <= 2000),
  tel text not null default '' check (char_length(tel) <= 30),
  email text not null default '' check (char_length(email) <= 120),
  autorizou_em timestamptz not null default now()
);
alter table public.pedidos_sens add column if not exists email text not null default '';
alter table public.pedidos_sens enable row level security;
drop policy if exists ps_ver on public.pedidos_sens;
create policy ps_ver on public.pedidos_sens for select to authenticated using (public.meu_papel() = 'bispado');
revoke all on public.pedidos_sens from anon;
grant select on public.pedidos_sens to authenticated;

-- 4) Candidaturas (o mentor escolhe quem quer ajudar) e conexões (depois que o Bispado aprova)
create table if not exists public.candidaturas (
  id bigint generated always as identity primary key,
  pedido_id uuid not null references public.pedidos_mentoria(id) on delete cascade,
  mentor_id uuid not null references public.mentores(id) on delete cascade,
  criado_em timestamptz not null default now(),
  status text not null default 'pendente' check (status in ('pendente','aprovada','recusada')),
  unique (pedido_id, mentor_id)
);
alter table public.candidaturas enable row level security;
drop policy if exists cd_ver on public.candidaturas;
create policy cd_ver on public.candidaturas for select to authenticated using (public.meu_papel() = 'bispado');
drop policy if exists cd_del on public.candidaturas;
create policy cd_del on public.candidaturas for delete to authenticated using (public.meu_papel() = 'bispado');
revoke all on public.candidaturas from anon;
grant select, delete on public.candidaturas to authenticated;

create table if not exists public.conexoes (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.pedidos_mentoria(id) on delete cascade,
  mentor_id uuid not null references public.mentores(id) on delete cascade,
  inicio date not null default current_date,
  ultimo_contato date,
  status text not null default 'ativa' check (status in ('ativa','concluida')),
  unique (pedido_id, mentor_id)
);
alter table public.conexoes add column if not exists fim_pedido_em timestamptz;
alter table public.conexoes add column if not exists fim_previsto date;
alter table public.conexoes enable row level security;
drop policy if exists cx_ver on public.conexoes;
create policy cx_ver on public.conexoes for select to authenticated using (public.meu_papel() = 'bispado');
drop policy if exists cx_adm on public.conexoes;
create policy cx_adm on public.conexoes for update to authenticated using (public.meu_papel() = 'bispado') with check (public.meu_papel() = 'bispado');
drop policy if exists cx_del on public.conexoes;
create policy cx_del on public.conexoes for delete to authenticated using (public.meu_papel() = 'bispado');
revoke all on public.conexoes from anon;
grant select, update, delete on public.conexoes to authenticated;

-- 5) Bispado aprova uma candidatura: cria a conexão, fecha o pedido e recusa as outras
create or replace function public.bispado_aprovar(p_candidatura bigint) returns uuid
language plpgsql security definer set search_path = public as $$
declare c record; v_id uuid;
begin
  if public.meu_papel() <> 'bispado' then raise exception 'só o Bispado'; end if;
  select * into c from public.candidaturas where id = p_candidatura and status = 'pendente';
  if not found then raise exception 'candidatura não encontrada'; end if;
  insert into public.conexoes(pedido_id, mentor_id) values (c.pedido_id, c.mentor_id)
    on conflict (pedido_id, mentor_id) do update set status = 'ativa' returning id into v_id;
  update public.candidaturas set status = 'aprovada' where id = c.id;
  update public.candidaturas set status = 'recusada' where pedido_id = c.pedido_id and id <> c.id and status = 'pendente';
  update public.pedidos_mentoria set status = 'ativo' where id = c.pedido_id;
  return v_id;
end $$;

-- 6) Funções públicas — link único: a pessoa escolhe ser Mentor ou pedir Mentoria
create or replace function public.mentoria_info() returns json
language plpgsql stable security definer set search_path = public as $$
declare v_ala text;
begin
  select valor into v_ala from public.config_ala where chave = 'ala';
  return json_build_object('ok', true, 'ala', coalesce(v_ala, ''));
end $$;

create or replace function public.mentoria_pedir(p_nome text, p_ala text, p_estaca text, p_area text, p_resumo text, p_detalhes text, p_tel text, p_email text, p_consent boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if coalesce(p_consent, false) is not true then raise exception 'é preciso autorizar'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 2 or char_length(btrim(coalesce(p_resumo,''))) < 5 then raise exception 'dados incompletos'; end if;
  if char_length(btrim(coalesce(p_tel,''))) < 8 then raise exception 'informe um telefone'; end if;
  if char_length(btrim(coalesce(p_ala,''))) < 2 or char_length(btrim(coalesce(p_estaca,''))) < 2 then raise exception 'informe a ala e a estaca'; end if;
  if btrim(coalesce(p_email,'')) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'informe um e-mail válido'; end if;
  if p_area not in ('Emprego','Estudos') then raise exception 'área inválida'; end if;
  if (select count(*) from public.pedidos_mentoria where criado_em > now() - interval '1 hour') > 60 then raise exception 'muitos envios, tente mais tarde'; end if;
  insert into public.pedidos_mentoria(nome, ala, estaca, area, resumo) values (left(btrim(p_nome),100), left(btrim(p_ala),100), left(btrim(p_estaca),100), p_area, left(btrim(p_resumo),300)) returning id into v_id;
  insert into public.pedidos_sens(pedido_id, detalhes, tel, email) values (v_id, left(coalesce(p_detalhes,''),2000), left(btrim(p_tel),30), left(btrim(p_email),120));
end $$;

create or replace function public.mentor_inscrever(p_nome text, p_ala text, p_estaca text, p_areas text[], p_vagas int, p_tel text, p_email text, p_obs text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if char_length(btrim(coalesce(p_nome,''))) < 2 then raise exception 'informe o nome'; end if;
  if char_length(btrim(coalesce(p_tel,''))) < 8 then raise exception 'informe um telefone'; end if;
  if char_length(btrim(coalesce(p_ala,''))) < 2 or char_length(btrim(coalesce(p_estaca,''))) < 2 then raise exception 'informe a ala e a estaca'; end if;
  if btrim(coalesce(p_email,'')) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'informe um e-mail válido'; end if;
  if p_areas is null or array_length(p_areas,1) is null or not (p_areas <@ array['Emprego','Estudos']) then raise exception 'escolha ao menos uma área'; end if;
  if (select count(*) from public.mentores where criado_em > now() - interval '1 hour') > 30 then raise exception 'muitos envios, tente mais tarde'; end if;
  insert into public.mentores(nome, ala, estaca, areas, vagas, tel, email, obs)
  values (left(btrim(p_nome),100), left(btrim(p_ala),100), left(btrim(p_estaca),100), p_areas, greatest(1,least(20,coalesce(p_vagas,2))), left(btrim(p_tel),30), left(btrim(p_email),120), left(coalesce(p_obs,''),500));
end $$;

-- 7) Área do mentor (link pessoal com token; só funciona depois de aprovado)
create or replace function public.mentor_acesso(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare m record;
begin
  select * into m from public.mentores where token = p_token;
  if not found then return json_build_object('ok', false); end if;
  return json_build_object('ok', true, 'aprovado', m.aprovado, 'nome', m.nome, 'ala', m.ala, 'estaca', m.estaca, 'areas', m.areas, 'vagas', m.vagas);
end $$;

create or replace function public.mentor_mural(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare m record;
begin
  select * into m from public.mentores where token = p_token and aprovado;
  if not found then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id', p.id, 'nome', p.nome, 'ala', p.ala, 'estaca', p.estaca, 'area', p.area, 'resumo', p.resumo, 'criado_em', p.criado_em,
            'candidatou', exists (select 1 from public.candidaturas c where c.pedido_id = p.id and c.mentor_id = m.id)) order by p.criado_em desc)
          from public.pedidos_mentoria p where p.status = 'aberto'), '[]'::json);
end $$;

create or replace function public.mentor_candidatar(p_token text, p_pedido uuid) returns void
language plpgsql security definer set search_path = public as $$
declare m record; n int;
begin
  select * into m from public.mentores where token = p_token and aprovado;
  if not found then raise exception 'mentor não aprovado'; end if;
  if not exists (select 1 from public.pedidos_mentoria where id = p_pedido and status = 'aberto') then raise exception 'pedido não está mais aberto'; end if;
  select count(*) into n from public.conexoes where mentor_id = m.id and status = 'ativa';
  if n >= m.vagas then raise exception 'você já está com todas as vagas ocupadas'; end if;
  insert into public.candidaturas(pedido_id, mentor_id) values (p_pedido, m.id) on conflict do nothing;
end $$;

create or replace function public.mentor_retirar(p_token text, p_pedido uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.candidaturas c using public.mentores m
   where m.token = p_token and c.mentor_id = m.id and c.pedido_id = p_pedido and c.status = 'pendente';
end $$;

create or replace function public.mentor_conexoes(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare m record;
begin
  select * into m from public.mentores where token = p_token and aprovado;
  if not found then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id', x.id, 'nome', p.nome, 'ala', p.ala, 'estaca', p.estaca, 'area', p.area, 'resumo', p.resumo, 'inicio', x.inicio, 'ultimo_contato', x.ultimo_contato, 'fim_pedido', x.fim_pedido_em is not null, 'fim_previsto', x.fim_previsto) order by x.inicio desc)
          from public.conexoes x join public.pedidos_mentoria p on p.id = x.pedido_id where x.mentor_id = m.id and x.status = 'ativa'), '[]'::json);
end $$;

create or replace function public.mentor_contato(p_token text, p_conexao uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare r record;
begin
  select p.nome, s.tel, s.email into r from public.conexoes x
    join public.mentores m on m.id = x.mentor_id and m.token = p_token and m.aprovado
    join public.pedidos_mentoria p on p.id = x.pedido_id
    left join public.pedidos_sens s on s.pedido_id = p.id
    where x.id = p_conexao and x.status = 'ativa';
  if not found then return json_build_object('ok', false); end if;
  return json_build_object('ok', true, 'nome', r.nome, 'tel', coalesce(r.tel, ''), 'email', coalesce(r.email, ''));
end $$;

create or replace function public.mentor_registrar_contato(p_token text, p_conexao uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.conexoes x set ultimo_contato = current_date
   where x.id = p_conexao and x.status = 'ativa'
     and x.mentor_id in (select id from public.mentores where token = p_token and aprovado);
end $$;

create or replace function public.mentor_pedir_fim(p_token text, p_conexao uuid, p_pedir boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.conexoes x set fim_pedido_em = case when p_pedir then now() else null end
   where x.id = p_conexao and x.status = 'ativa'
     and x.mentor_id in (select id from public.mentores where token = p_token and aprovado);
end $$;

create or replace function public.mentor_definir_periodo(p_token text, p_conexao uuid, p_fim date) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.conexoes x set fim_previsto = p_fim
   where x.id = p_conexao and x.status = 'ativa'
     and x.mentor_id in (select id from public.mentores where token = p_token and aprovado);
end $$;

revoke all on function public.bispado_aprovar(bigint) from public;
revoke all on function public.mentoria_info() from public;
revoke all on function public.mentoria_pedir(text,text,text,text,text,text,text,text,boolean) from public;
revoke all on function public.mentor_inscrever(text,text,text,text[],int,text,text,text) from public;
revoke all on function public.mentor_acesso(text) from public;
revoke all on function public.mentor_mural(text) from public;
revoke all on function public.mentor_candidatar(text,uuid) from public;
revoke all on function public.mentor_retirar(text,uuid) from public;
revoke all on function public.mentor_conexoes(text) from public;
revoke all on function public.mentor_contato(text,uuid) from public;
revoke all on function public.mentor_registrar_contato(text,uuid) from public;
revoke all on function public.mentor_pedir_fim(text,uuid,boolean) from public;
revoke all on function public.mentor_definir_periodo(text,uuid,date) from public;
grant execute on function public.bispado_aprovar(bigint) to authenticated;
grant execute on function public.mentoria_info() to anon, authenticated;
grant execute on function public.mentoria_pedir(text,text,text,text,text,text,text,text,boolean) to anon, authenticated;
grant execute on function public.mentor_inscrever(text,text,text,text[],int,text,text,text) to anon, authenticated;
grant execute on function public.mentor_acesso(text) to anon, authenticated;
grant execute on function public.mentor_mural(text) to anon, authenticated;
grant execute on function public.mentor_candidatar(text,uuid) to anon, authenticated;
grant execute on function public.mentor_retirar(text,uuid) to anon, authenticated;
grant execute on function public.mentor_conexoes(text) to anon, authenticated;
grant execute on function public.mentor_contato(text,uuid) to anon, authenticated;
grant execute on function public.mentor_registrar_contato(text,uuid) to anon, authenticated;
grant execute on function public.mentor_pedir_fim(text,uuid,boolean) to anon, authenticated;
grant execute on function public.mentor_definir_periodo(text,uuid,date) to anon, authenticated;
