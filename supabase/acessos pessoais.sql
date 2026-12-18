-- Acessos por pessoa: o Bispado marca, para cada pessoa, o que ela abre. Rode uma vez no SQL Editor.
create table if not exists public.acessos_pessoa (
  usuario uuid not null references public.perfis(id) on delete cascade,
  app text not null check (app in ('lembre','reuniao','planejamento','comunicacao','jovens')),
  primary key (usuario, app)
);

-- Quem já usa o sistema continua com o que o perfil dava (menos o Lembre de Mim, que fica só com o Bispado até você marcar)
insert into public.acessos_pessoa (usuario, app)
  select p.id, x.app from public.perfis p join public.permissoes x on x.papel = p.papel
  where p.papel <> 'bispado' and x.app not in ('lembre','comunicacao')
on conflict do nothing;

-- A regra do banco passa a olhar a pessoa, não o perfil
create or replace function public.pode_acessar(p_app text) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when public.meu_papel() = 'bispado' then true
    when public.meu_papel() is null then false
    when p_app = 'comunicacao' then false -- Comunicação é sempre só do Bispado
    else exists (select 1 from public.acessos_pessoa where usuario = auth.uid() and app = p_app)
  end
$$;

alter table public.acessos_pessoa enable row level security;
drop policy if exists ap_ver on public.acessos_pessoa;
create policy ap_ver on public.acessos_pessoa for select to authenticated using (usuario = auth.uid() or public.meu_papel() = 'bispado');
drop policy if exists ap_inserir on public.acessos_pessoa;
create policy ap_inserir on public.acessos_pessoa for insert to authenticated with check (public.meu_papel() = 'bispado');
drop policy if exists ap_apagar on public.acessos_pessoa;
create policy ap_apagar on public.acessos_pessoa for delete to authenticated using (public.meu_papel() = 'bispado');
grant select, insert, delete on public.acessos_pessoa to authenticated;
revoke all on public.acessos_pessoa from anon;
