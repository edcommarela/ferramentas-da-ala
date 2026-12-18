-- Comunicação é sempre só do Bispado. Rode uma vez no SQL Editor, DEPOIS de "acessos pessoais.sql".
delete from public.acessos_pessoa where app = 'comunicacao';

create or replace function public.pode_acessar(p_app text) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when public.meu_papel() = 'bispado' then true
    when public.meu_papel() is null then false
    when p_app = 'comunicacao' then false
    else exists (select 1 from public.acessos_pessoa where usuario = auth.uid() and app = p_app)
  end
$$;
