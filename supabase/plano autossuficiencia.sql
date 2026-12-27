-- FERRAMENTAS DA ALA — "Plano de Autossuficiência" (dentro do menu Autossuficiência)
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run.
-- Rode DEPOIS de "mentores.sql" (usa meu_papel()). Pode rodar de novo sem problema.
-- Os planos têm dados financeiros. A LISTA de planos fica SÓ para o Bispado (RLS).
-- Cada plano tem um link individual e secreto (token): quem tem o link abre e edita SÓ aquele plano
-- (o membro preenche pelo celular). O link é enviado pelo Bispado, só para a própria pessoa.

create extension if not exists pgcrypto;
create table if not exists public.planos_autossuf (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  nome text not null check (char_length(nome) between 1 and 100),
  dados jsonb not null default '{}'::jsonb
);
create index if not exists planos_autossuf_nome on public.planos_autossuf(lower(nome));
alter table public.planos_autossuf enable row level security;
drop policy if exists plas_ver on public.planos_autossuf;
create policy plas_ver on public.planos_autossuf for select to authenticated using (public.meu_papel() = 'bispado');
drop policy if exists plas_ins on public.planos_autossuf;
create policy plas_ins on public.planos_autossuf for insert to authenticated with check (public.meu_papel() = 'bispado');
drop policy if exists plas_upd on public.planos_autossuf;
create policy plas_upd on public.planos_autossuf for update to authenticated using (public.meu_papel() = 'bispado') with check (public.meu_papel() = 'bispado');
drop policy if exists plas_del on public.planos_autossuf;
create policy plas_del on public.planos_autossuf for delete to authenticated using (public.meu_papel() = 'bispado');
revoke all on public.planos_autossuf from anon;
grant select, insert, update, delete on public.planos_autossuf to authenticated;

-- ===== Link individual para o membro preencher =====
alter table public.planos_autossuf add column if not exists token text not null default translate(encode(gen_random_bytes(18), 'base64'), '+/=', 'abc');
alter table public.planos_autossuf add column if not exists atualizado_por text not null default 'bispado';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'planos_autossuf_atualizado_por_check') then
    alter table public.planos_autossuf add constraint planos_autossuf_atualizado_por_check check (atualizado_por in ('membro','bispado'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'planos_autossuf_dados_tam') then
    alter table public.planos_autossuf add constraint planos_autossuf_dados_tam check (octet_length(dados::text) <= 30000);
  end if;
end $$;
create unique index if not exists planos_autossuf_token on public.planos_autossuf(token);

-- Abrir pelo link individual
create or replace function public.plano_abrir(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare r public.planos_autossuf;
begin
  if char_length(coalesce(p_token,'')) < 16 then return json_build_object('ok', false); end if;
  select * into r from public.planos_autossuf where token = p_token;
  if not found then return json_build_object('ok', false); end if;
  return json_build_object('ok', true, 'nome', r.nome, 'dados', r.dados, 'atualizado_em', r.atualizado_em, 'atualizado_por', r.atualizado_por);
end $$;

-- Salvar pelo link. p_versao = atualizado_em que a pessoa carregou; se mudou, devolve conflito (nada é sobrescrito)
create or replace function public.plano_salvar(p_token text, p_nome text, p_dados jsonb, p_por text, p_versao timestamptz) returns json
language plpgsql security definer set search_path = public as $$
declare r public.planos_autossuf; v_novo timestamptz := clock_timestamp();
begin
  if char_length(coalesce(p_token,'')) < 16 then raise exception 'link inválido'; end if;
  select * into r from public.planos_autossuf where token = p_token for update;
  if not found then raise exception 'link inválido'; end if;
  if p_por not in ('membro','bispado') then raise exception 'origem inválida'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 1 then raise exception 'informe o nome'; end if;
  if p_dados is null or jsonb_typeof(p_dados) <> 'object' or octet_length(p_dados::text) > 30000 then raise exception 'dados inválidos'; end if;
  if p_versao is not null and r.atualizado_em > p_versao + interval '1 millisecond' then
    return json_build_object('ok', false, 'conflito', true, 'atualizado_em', r.atualizado_em, 'atualizado_por', r.atualizado_por);
  end if;
  update public.planos_autossuf set nome = left(btrim(p_nome),100), dados = p_dados, atualizado_em = v_novo, atualizado_por = p_por where id = r.id;
  return json_build_object('ok', true, 'atualizado_em', v_novo);
end $$;

grant execute on function public.plano_abrir(text) to anon, authenticated;
grant execute on function public.plano_salvar(text,text,jsonb,text,timestamptz) to anon, authenticated;
