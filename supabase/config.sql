-- FERRAMENTAS DA ALA — nome da ala e da estaca (usados no cabeçalho dos relatórios)
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run.
-- Pode rodar de novo sem problema. Não apaga nada.
create table if not exists public.config_ala (
  chave text primary key check (chave in ('ala','estaca')),
  valor text not null default ''
);
alter table public.config_ala enable row level security;
drop policy if exists cfg_ler on public.config_ala;
create policy cfg_ler on public.config_ala for select to authenticated using (true);
drop policy if exists cfg_inserir on public.config_ala;
create policy cfg_inserir on public.config_ala for insert to authenticated with check (public.meu_papel() = 'bispado');
drop policy if exists cfg_alterar on public.config_ala;
create policy cfg_alterar on public.config_ala for update to authenticated using (public.meu_papel() = 'bispado') with check (public.meu_papel() = 'bispado');
grant select, insert, update on public.config_ala to authenticated;
revoke all on public.config_ala from anon;
