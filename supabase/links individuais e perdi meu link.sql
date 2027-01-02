-- FERRAMENTAS DA ALA — link individual e "Perdi meu link" para: Currículo, Plano de Autossuficiência e Planejamento Financeiro
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run.
-- Rode DEPOIS de "curriculos.sql", "plano autossuficiencia.sql", "acessos pessoais.sql" e "acessos autossuficiencia.sql"
-- (usa pode_acessar() e config_ala). Pode rodar de novo sem problema.
-- O que faz:
-- 1) "Perdi meu link": a pessoa informa o nome (e telefone) e o app AVISA os líderes. O link nunca aparece na tela dela:
--    quem tem acesso ao Viver Previdente vê o pedido na lista e reenvia o link pelo WhatsApp. A resposta é sempre a mesma,
--    então ninguém descobre se alguém está cadastrado só testando nomes.
-- 2) Planejamento Financeiro individual: o líder cria o planejamento da pessoa, o app gera um link individual (token secreto),
--    e o líder acompanha e ajuda. Mesmo modelo do plano de autossuficiência.

create extension if not exists pgcrypto;

-- ===== Currículo e Plano: pedido de reenvio =====
alter table public.curriculos add column if not exists reenvio_em timestamptz;
alter table public.curriculos add column if not exists reenvio_contato text not null default '';
alter table public.planos_autossuf add column if not exists reenvio_em timestamptz;
alter table public.planos_autossuf add column if not exists reenvio_contato text not null default '';

create or replace function public.curriculo_pedir_link(p_nome text, p_tel text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_n text; v_t text; v_de text := 'áàâãäéèêëíìîïóòôõöúùûüç'; v_para text := 'aaaaaeeeeiiiiooooouuuuc';
begin
  v_n := lower(translate(btrim(coalesce(p_nome,'')), upper(v_de) || v_de, upper(v_para) || v_para));
  v_t := right(regexp_replace(coalesce(p_tel,''), '\D', '', 'g'), 8);
  if char_length(v_n) < 3 and char_length(v_t) < 8 then return true; end if;
  if (select count(*) from public.curriculos where reenvio_em > now() - interval '1 hour') > 30 then return true; end if;
  update public.curriculos e set reenvio_em = now(), reenvio_contato = left(btrim(coalesce(p_tel,'')),30)
   where (char_length(v_n) >= 3 and lower(translate(e.nome, upper(v_de) || v_de, upper(v_para) || v_para)) = v_n)
      or (char_length(v_t) = 8 and right(regexp_replace(e.tel, '\D', '', 'g'), 8) = v_t);
  return true;
end $$;

create or replace function public.plano_pedir_link(p_nome text, p_tel text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_n text; v_de text := 'áàâãäéèêëíìîïóòôõöúùûüç'; v_para text := 'aaaaaeeeeiiiiooooouuuuc';
begin
  v_n := lower(translate(btrim(coalesce(p_nome,'')), upper(v_de) || v_de, upper(v_para) || v_para));
  if char_length(v_n) < 3 then return true; end if;
  if (select count(*) from public.planos_autossuf where reenvio_em > now() - interval '1 hour') > 30 then return true; end if;
  update public.planos_autossuf e set reenvio_em = now(), reenvio_contato = left(btrim(coalesce(p_tel,'')),30)
   where lower(translate(e.nome, upper(v_de) || v_de, upper(v_para) || v_para)) = v_n;
  return true;
end $$;

create or replace function public.curriculo_link_enviado(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.pode_acessar('mentores') then raise exception 'sem permissão'; end if;
  update public.curriculos set reenvio_em = null, reenvio_contato = '' where id = p_id;
end $$;

create or replace function public.plano_link_enviado(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.pode_acessar('mentores') then raise exception 'sem permissão'; end if;
  update public.planos_autossuf set reenvio_em = null, reenvio_contato = '' where id = p_id;
end $$;

grant execute on function public.curriculo_pedir_link(text,text) to anon, authenticated;
grant execute on function public.plano_pedir_link(text,text) to anon, authenticated;
grant execute on function public.curriculo_link_enviado(uuid) to authenticated;
grant execute on function public.plano_link_enviado(uuid) to authenticated;

-- ===== Planejamento Financeiro individual =====
create table if not exists public.financas_membros (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  atualizado_por text not null default 'membro' check (atualizado_por in ('membro','bispado')),
  token text not null unique default translate(encode(gen_random_bytes(18), 'base64'), '+/=', 'abc'),
  nome text not null check (char_length(nome) between 2 and 100),
  ala text not null default '' check (char_length(ala) <= 100),
  tel text not null default '' check (char_length(tel) <= 30),
  resumo jsonb not null default '{}'::jsonb check (octet_length(resumo::text) <= 3000),
  dados jsonb not null default '{}'::jsonb check (octet_length(dados::text) <= 60000),
  reenvio_em timestamptz,
  reenvio_contato text not null default '' check (char_length(reenvio_contato) <= 30)
);
create index if not exists financas_membros_atualizado on public.financas_membros(atualizado_em desc);
alter table public.financas_membros enable row level security;
drop policy if exists fm_ver on public.financas_membros;
create policy fm_ver on public.financas_membros for select to authenticated using (public.pode_acessar('mentores'));
drop policy if exists fm_del on public.financas_membros;
create policy fm_del on public.financas_membros for delete to authenticated using (public.pode_acessar('mentores'));
revoke all on public.financas_membros from anon;
grant select, delete on public.financas_membros to authenticated;

create or replace function public.financa_criar(p_nome text, p_tel text) returns text
language plpgsql security definer set search_path = public as $$
declare v_ala text; v_tok text;
begin
  if not public.pode_acessar('mentores') then raise exception 'sem permissão'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 2 then raise exception 'informe o nome'; end if;
  select valor into v_ala from public.config_ala where chave = 'ala';
  insert into public.financas_membros(nome, ala, tel) values (left(btrim(p_nome),100), left(coalesce(v_ala,''),100), left(btrim(coalesce(p_tel,'')),30))
  returning token into v_tok;
  return v_tok;
end $$;

create or replace function public.financa_abrir(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare r public.financas_membros;
begin
  select * into r from public.financas_membros where token = p_token;
  if not found then return json_build_object('ok', false); end if;
  return json_build_object('ok', true, 'id', r.id, 'nome', r.nome, 'tel', r.tel, 'ala', r.ala, 'dados', r.dados,
    'atualizado_em', r.atualizado_em, 'atualizado_por', r.atualizado_por);
end $$;

create or replace function public.financa_salvar(p_token text, p_dados jsonb, p_resumo jsonb, p_por text, p_versao timestamptz) returns json
language plpgsql security definer set search_path = public as $$
declare r public.financas_membros; v_novo timestamptz := clock_timestamp();
begin
  select * into r from public.financas_membros where token = p_token for update;
  if not found then raise exception 'link inválido'; end if;
  if p_por not in ('membro','bispado') then raise exception 'origem inválida'; end if;
  if p_dados is null or jsonb_typeof(p_dados) <> 'object' or octet_length(p_dados::text) > 60000 then raise exception 'dados inválidos'; end if;
  if p_resumo is null or jsonb_typeof(p_resumo) <> 'object' or octet_length(p_resumo::text) > 3000 then raise exception 'resumo inválido'; end if;
  if p_versao is not null and r.atualizado_em > p_versao + interval '1 millisecond' then
    return json_build_object('ok', false, 'conflito', true, 'atualizado_em', r.atualizado_em, 'atualizado_por', r.atualizado_por, 'dados', r.dados);
  end if;
  update public.financas_membros set dados = p_dados, resumo = p_resumo, atualizado_em = v_novo, atualizado_por = p_por where id = r.id;
  return json_build_object('ok', true, 'atualizado_em', v_novo);
end $$;

create or replace function public.financa_pedir_link(p_nome text, p_tel text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_n text; v_t text; v_de text := 'áàâãäéèêëíìîïóòôõöúùûüç'; v_para text := 'aaaaaeeeeiiiiooooouuuuc';
begin
  v_n := lower(translate(btrim(coalesce(p_nome,'')), upper(v_de) || v_de, upper(v_para) || v_para));
  v_t := right(regexp_replace(coalesce(p_tel,''), '\D', '', 'g'), 8);
  if char_length(v_n) < 3 and char_length(v_t) < 8 then return true; end if;
  if (select count(*) from public.financas_membros where reenvio_em > now() - interval '1 hour') > 30 then return true; end if;
  update public.financas_membros e set reenvio_em = now(), reenvio_contato = left(btrim(coalesce(p_tel,'')),30)
   where (char_length(v_n) >= 3 and lower(translate(e.nome, upper(v_de) || v_de, upper(v_para) || v_para)) = v_n)
      or (char_length(v_t) = 8 and right(regexp_replace(e.tel, '\D', '', 'g'), 8) = v_t);
  return true;
end $$;

create or replace function public.financa_link_enviado(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.pode_acessar('mentores') then raise exception 'sem permissão'; end if;
  update public.financas_membros set reenvio_em = null, reenvio_contato = '' where id = p_id;
end $$;

grant execute on function public.financa_criar(text,text) to authenticated;
grant execute on function public.financa_abrir(text) to anon, authenticated;
grant execute on function public.financa_salvar(text,jsonb,jsonb,text,timestamptz) to anon, authenticated;
grant execute on function public.financa_pedir_link(text,text) to anon, authenticated;
grant execute on function public.financa_link_enviado(uuid) to authenticated;
