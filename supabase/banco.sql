-- FERRAMENTAS DA ALA — banco de dados (Supabase / Postgres)
-- Cole tudo no SQL Editor do Supabase e clique em RUN. Pode rodar de novo sem estragar nada.

-- 1) Perfis: quem é quem e o que pode ver
create table if not exists public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  nome text not null default '',
  papel text not null default 'lider' check (papel in ('bispado','secretario','presidente','lider')),
  ativo boolean not null default false,
  criado_em timestamptz not null default now()
);

-- 2) Dados de cada ferramenta (uma linha por ferramenta, guardada como JSON)
create table if not exists public.dados_app (
  app text primary key check (app in ('lembre','reuniao','planejamento','comunicacao')),
  dados jsonb not null default '{}'::jsonb,
  versao bigint not null default 1,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid references auth.users(id)
);

-- 3) Registro de atividades
create table if not exists public.auditoria (
  id bigint generated always as identity primary key,
  quando timestamptz not null default now(),
  usuario uuid references auth.users(id) on delete set null,
  app text,
  acao text not null
);

-- Funções auxiliares (security definer evita laço nas regras de segurança)
create or replace function public.meu_papel() returns text
language sql stable security definer set search_path = public as $$
  select papel from public.perfis where id = auth.uid() and ativo = true
$$;

create or replace function public.pode_acessar(p_app text) returns boolean
language sql stable security definer set search_path = public as $$
  select case public.meu_papel()
    when 'bispado' then true
    when 'secretario' then p_app in ('lembre','planejamento')
    when 'presidente' then p_app in ('lembre','planejamento')
    when 'lider' then p_app in ('planejamento')
    else false end
$$;

-- Novo usuário convidado: nasce INATIVO, o bispado libera depois
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (id, email, nome) values (new.id, new.email, coalesce(split_part(new.email,'@',1),''))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users for each row execute function public.novo_usuario();

-- Ao salvar dados: carimba quem/quando e registra na auditoria (não dá para falsificar)
create or replace function public.ao_salvar_dados() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := auth.uid();
  insert into public.auditoria (usuario, app, acao) values (auth.uid(), new.app, 'salvou');
  return new;
end $$;
drop trigger if exists antes_de_salvar on public.dados_app;
create trigger antes_de_salvar before insert or update on public.dados_app for each row execute function public.ao_salvar_dados();

-- Segurança por linha: SEM ISSO ninguém está protegido
alter table public.perfis enable row level security;
alter table public.dados_app enable row level security;
alter table public.auditoria enable row level security;

drop policy if exists perfis_ver on public.perfis;
create policy perfis_ver on public.perfis for select to authenticated
  using (id = auth.uid() or public.meu_papel() = 'bispado');
drop policy if exists perfis_alterar on public.perfis;
create policy perfis_alterar on public.perfis for update to authenticated
  using (public.meu_papel() = 'bispado') with check (public.meu_papel() = 'bispado');

drop policy if exists dados_ver on public.dados_app;
create policy dados_ver on public.dados_app for select to authenticated using (public.pode_acessar(app));
drop policy if exists dados_inserir on public.dados_app;
create policy dados_inserir on public.dados_app for insert to authenticated with check (public.pode_acessar(app));
drop policy if exists dados_atualizar on public.dados_app;
create policy dados_atualizar on public.dados_app for update to authenticated
  using (public.pode_acessar(app)) with check (public.pode_acessar(app));

drop policy if exists audit_ver on public.auditoria;
create policy audit_ver on public.auditoria for select to authenticated using (public.meu_papel() = 'bispado');
drop policy if exists audit_inserir on public.auditoria;
create policy audit_inserir on public.auditoria for insert to authenticated
  with check (usuario = auth.uid() and acao = 'abriu' and (app is null or public.pode_acessar(app)));

grant usage on schema public to authenticated;
grant select, update on public.perfis to authenticated;
grant select, insert, update on public.dados_app to authenticated;
grant select, insert on public.auditoria to authenticated;
revoke all on all tables in schema public from anon;

-- 4) SOMENTE UMA VEZ, DEPOIS de criar o seu usuário em Authentication > Users:
--    troque o e-mail e rode estas duas linhas para virar o primeiro bispado.
-- update public.perfis set papel = 'bispado', ativo = true, nome = 'Seu Nome' where email = 'seu-email@exemplo.com';
