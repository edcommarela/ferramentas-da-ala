-- FERRAMENTAS DA ALA — perfis e permissões editáveis pelo Bispado
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run.
-- Pode rodar de novo sem problema. Não apaga usuários nem dados das ferramentas.

-- 1) Lista de perfis (o Bispado e o Líder não podem ser apagados)
create table if not exists public.papeis (
  id    text primary key check (id ~ '^[a-z0-9_]{2,40}$'),
  nome  text not null check (char_length(nome) between 2 and 60),
  ordem int  not null default 100,
  fixo  boolean not null default false
);
insert into public.papeis (id, nome, ordem, fixo) values
  ('bispado','Bispado',1,true),
  ('secretario','Secretário',2,false),
  ('presidente','Presidente',3,false),
  ('lider','Líder',4,true)
on conflict (id) do nothing;

-- 2) O que cada perfil pode abrir (o Bispado sempre abre tudo, sem linha aqui)
create table if not exists public.permissoes (
  papel text not null references public.papeis(id) on delete cascade on update cascade,
  app   text not null check (app in ('lembre','reuniao','planejamento','comunicacao')),
  primary key (papel, app)
);
insert into public.permissoes (papel, app) values
  ('secretario','lembre'),('secretario','planejamento'),
  ('presidente','lembre'),('presidente','planejamento'),
  ('lider','planejamento')
on conflict do nothing;

-- 3) Perfis das pessoas passam a apontar para a lista acima
alter table public.perfis drop constraint if exists perfis_papel_check;
alter table public.perfis drop constraint if exists perfis_papel_fk;
alter table public.perfis add constraint perfis_papel_fk
  foreign key (papel) references public.papeis(id) on update cascade;

-- 4) A regra do banco passa a ler a tabela de permissões
create or replace function public.pode_acessar(p_app text) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when public.meu_papel() = 'bispado' then true
    else exists (select 1 from public.permissoes where papel = public.meu_papel() and app = p_app)
  end
$$;

-- 5) Segurança: todos logados leem; só o Bispado altera
alter table public.papeis enable row level security;
alter table public.permissoes enable row level security;
drop policy if exists papeis_ler on public.papeis;
create policy papeis_ler on public.papeis for select to authenticated using (true);
drop policy if exists papeis_inserir on public.papeis;
create policy papeis_inserir on public.papeis for insert to authenticated
  with check (public.meu_papel() = 'bispado' and fixo = false);
drop policy if exists papeis_atualizar on public.papeis;
create policy papeis_atualizar on public.papeis for update to authenticated
  using (public.meu_papel() = 'bispado') with check (public.meu_papel() = 'bispado');
drop policy if exists papeis_apagar on public.papeis;
create policy papeis_apagar on public.papeis for delete to authenticated
  using (public.meu_papel() = 'bispado' and fixo = false);

drop policy if exists perm_ler on public.permissoes;
create policy perm_ler on public.permissoes for select to authenticated using (true);
drop policy if exists perm_inserir on public.permissoes;
create policy perm_inserir on public.permissoes for insert to authenticated
  with check (public.meu_papel() = 'bispado' and papel <> 'bispado');
drop policy if exists perm_apagar on public.permissoes;
create policy perm_apagar on public.permissoes for delete to authenticated
  using (public.meu_papel() = 'bispado');

grant select on public.papeis, public.permissoes to authenticated;
grant insert, update, delete on public.papeis to authenticated;
grant insert, delete on public.permissoes to authenticated;
revoke all on public.papeis, public.permissoes from anon;
