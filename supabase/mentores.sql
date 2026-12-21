-- FERRAMENTAS DA ALA — menu "Mentores" (conecta mentores e membros que pedem mentoria)
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run.
-- Rode DEPOIS de "acessos pessoais.sql" e de jovens.sql. Pode rodar de novo sem problema.
-- Privacidade: o mentor aprovado vê no mural só nome, área e resumo curto (e só de quem autorizou).
-- Detalhes e telefone ficam numa tabela que SÓ o Bispado lê; o contato só é liberado ao mentor
-- depois que o Bispado aprova a candidatura dele.

-- 1) Libera o novo menu "mentores" nas tabelas de dados e de permissões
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

-- 2) Mentores (cada mentor tem uma conta; o Bispado aprova)
create table if not exists public.mentores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now(),
  nome text not null check (char_length(nome) between 2 and 100),
  areas text[] not null default '{}',
  vagas int not null default 2 check (vagas between 1 and 20),
  tel text not null default '' check (char_length(tel) <= 30),
  obs text not null default '' check (char_length(obs) <= 500),
  aprovado boolean not null default false
);
alter table public.mentores enable row level security;
drop policy if exists mt_ver on public.mentores;
create policy mt_ver on public.mentores for select to authenticated using (user_id = auth.uid() or public.meu_papel() = 'bispado');
drop policy if exists mt_adm on public.mentores;
create policy mt_adm on public.mentores for update to authenticated using (public.meu_papel() = 'bispado') with check (public.meu_papel() = 'bispado');
drop policy if exists mt_del on public.mentores;
create policy mt_del on public.mentores for delete to authenticated using (public.meu_papel() = 'bispado');
revoke all on public.mentores from anon;
grant select, update, delete on public.mentores to authenticated;

-- O mentor salva o próprio perfil por aqui (não consegue se aprovar)
create or replace function public.mentor_salvar_perfil(p_nome text, p_areas text[], p_vagas int, p_tel text, p_obs text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.pode_acessar('mentores') then raise exception 'sem acesso'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 2 then raise exception 'informe o nome'; end if;
  insert into public.mentores(user_id, nome, areas, vagas, tel, obs)
  values (auth.uid(), left(btrim(p_nome),100), coalesce(p_areas,'{}'), greatest(1,least(20,coalesce(p_vagas,2))), left(coalesce(p_tel,''),30), left(coalesce(p_obs,''),500))
  on conflict (user_id) do update set nome = excluded.nome, areas = excluded.areas, vagas = excluded.vagas, tel = excluded.tel, obs = excluded.obs;
end $$;

-- 3) Pedidos de mentoria (parte que o mentor aprovado pode ver) e dados sensíveis (só Bispado)
create table if not exists public.pedidos_mentoria (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  nome text not null check (char_length(nome) between 2 and 100),
  area text not null check (area in ('Emprego','Estudos')),
  resumo text not null default '' check (char_length(resumo) <= 300),
  status text not null default 'aberto' check (status in ('aberto','ativo','concluido','cancelado'))
);
create index if not exists pedidos_mentoria_status on public.pedidos_mentoria(status);
alter table public.pedidos_mentoria enable row level security;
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
  autorizou_em timestamptz not null default now()
);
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
create policy cd_ver on public.candidaturas for select to authenticated using (
  public.meu_papel() = 'bispado' or mentor_id in (select id from public.mentores where user_id = auth.uid()));
drop policy if exists cd_del on public.candidaturas;
create policy cd_del on public.candidaturas for delete to authenticated using (
  public.meu_papel() = 'bispado' or (status = 'pendente' and mentor_id in (select id from public.mentores where user_id = auth.uid())));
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
alter table public.conexoes enable row level security;
drop policy if exists cx_ver on public.conexoes;
create policy cx_ver on public.conexoes for select to authenticated using (
  public.meu_papel() = 'bispado' or mentor_id in (select id from public.mentores where user_id = auth.uid()));
drop policy if exists cx_adm on public.conexoes;
create policy cx_adm on public.conexoes for update to authenticated using (public.meu_papel() = 'bispado') with check (public.meu_papel() = 'bispado');
drop policy if exists cx_del on public.conexoes;
create policy cx_del on public.conexoes for delete to authenticated using (public.meu_papel() = 'bispado');
revoke all on public.conexoes from anon;
grant select, update, delete on public.conexoes to authenticated;

-- Quem vê os pedidos (criada aqui porque depende de conexoes)
drop policy if exists pm_ver on public.pedidos_mentoria;
create policy pm_ver on public.pedidos_mentoria for select to authenticated using (
  public.meu_papel() = 'bispado'
  or (status = 'aberto' and exists (select 1 from public.mentores m where m.user_id = auth.uid() and m.aprovado))
  or id in (select x.pedido_id from public.conexoes x join public.mentores m on m.id = x.mentor_id where m.user_id = auth.uid()));
-- Mentor se candidata a um pedido aberto
create or replace function public.mentor_candidatar(p_pedido uuid) returns void
language plpgsql security definer set search_path = public as $$
declare m record; n int;
begin
  select * into m from public.mentores where user_id = auth.uid() and aprovado;
  if not found then raise exception 'mentor não aprovado'; end if;
  if not exists (select 1 from public.pedidos_mentoria where id = p_pedido and status = 'aberto') then raise exception 'pedido não está mais aberto'; end if;
  select count(*) into n from public.conexoes where mentor_id = m.id and status = 'ativa';
  if n >= m.vagas then raise exception 'você já está com todas as vagas ocupadas'; end if;
  insert into public.candidaturas(pedido_id, mentor_id) values (p_pedido, m.id) on conflict do nothing;
end $$;

-- Bispado aprova uma candidatura: cria a conexão, fecha o pedido e recusa as outras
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

-- Contato liberado ao mentor SÓ depois da aprovação
create or replace function public.mentor_contato(p_conexao uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare r record;
begin
  select p.nome, s.tel into r from public.conexoes x
    join public.mentores m on m.id = x.mentor_id and m.user_id = auth.uid()
    join public.pedidos_mentoria p on p.id = x.pedido_id
    left join public.pedidos_sens s on s.pedido_id = p.id
    where x.id = p_conexao and x.status = 'ativa';
  if not found then return json_build_object('ok', false); end if;
  return json_build_object('ok', true, 'nome', r.nome, 'tel', coalesce(r.tel, ''));
end $$;

-- Mentor registra que falou com o mentorado hoje
create or replace function public.mentor_registrar_contato(p_conexao uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.conexoes x set ultimo_contato = current_date
   where x.id = p_conexao and x.status = 'ativa'
     and x.mentor_id in (select id from public.mentores where user_id = auth.uid());
end $$;

-- 5) Formulário público (o membro pede mentoria; precisa autorizar que nome e resumo apareçam aos mentores)
create or replace function public.mentoria_info() returns json
language plpgsql stable security definer set search_path = public as $$
declare v_ala text;
begin
  select valor into v_ala from public.config_ala where chave = 'ala';
  return json_build_object('ok', true, 'ala', coalesce(v_ala, ''));
end $$;

create or replace function public.mentoria_pedir(p_nome text, p_area text, p_resumo text, p_detalhes text, p_tel text, p_consent boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if coalesce(p_consent, false) is not true then raise exception 'é preciso autorizar'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 2 or char_length(btrim(coalesce(p_resumo,''))) < 5 then raise exception 'dados incompletos'; end if;
  if char_length(btrim(coalesce(p_tel,''))) < 8 then raise exception 'informe um telefone'; end if;
  if p_area not in ('Emprego','Estudos') then raise exception 'área inválida'; end if;
  if (select count(*) from public.pedidos_mentoria where criado_em > now() - interval '1 hour') > 60 then raise exception 'muitos envios, tente mais tarde'; end if;
  insert into public.pedidos_mentoria(nome, area, resumo) values (left(btrim(p_nome),100), p_area, left(btrim(p_resumo),300)) returning id into v_id;
  insert into public.pedidos_sens(pedido_id, detalhes, tel) values (v_id, left(coalesce(p_detalhes,''),2000), left(btrim(p_tel),30));
end $$;

revoke all on function public.mentor_salvar_perfil(text,text[],int,text,text) from public;
revoke all on function public.mentor_candidatar(uuid) from public;
revoke all on function public.bispado_aprovar(bigint) from public;
revoke all on function public.mentor_contato(uuid) from public;
revoke all on function public.mentor_registrar_contato(uuid) from public;
revoke all on function public.mentoria_info() from public;
revoke all on function public.mentoria_pedir(text,text,text,text,text,boolean) from public;
grant execute on function public.mentor_salvar_perfil(text,text[],int,text,text) to authenticated;
grant execute on function public.mentor_candidatar(uuid) to authenticated;
grant execute on function public.bispado_aprovar(bigint) to authenticated;
grant execute on function public.mentor_contato(uuid) to authenticated;
grant execute on function public.mentor_registrar_contato(uuid) to authenticated;
grant execute on function public.mentoria_info() to anon, authenticated;
grant execute on function public.mentoria_pedir(text,text,text,text,text,boolean) to anon, authenticated;
