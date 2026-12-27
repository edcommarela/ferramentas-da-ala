-- FERRAMENTAS DA ALA — "Plano de Autossuficiência" (dentro do menu Autossuficiência)
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run.
-- Rode DEPOIS de "mentores.sql" (usa meu_papel()). Pode rodar de novo sem problema.
-- Os planos têm dados financeiros: ficam SÓ para o Bispado (ninguém mais lê, nem pelo link).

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
