-- FERRAMENTAS DA ALA — organizações liberadas por pessoa (Lembre de Mim)
-- Rodar uma vez no SQL Editor do Supabase. Não apaga nem altera dados existentes.
alter table public.perfis add column if not exists organizacoes text[] not null default '{}';
