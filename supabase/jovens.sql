-- FERRAMENTAS DA ALA — menu "Crianças e Jovens" e formulário público de metas
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run.
-- Pode rodar de novo sem problema. Não apaga dados.

-- 1) Libera o novo menu "jovens" nas tabelas de dados e de permissões
do $$
declare c record;
begin
  for c in select conname, conrelid::regclass::text as t from pg_constraint
           where contype='c' and conrelid in ('public.dados_app'::regclass,'public.permissoes'::regclass)
             and pg_get_constraintdef(oid) like '%comunicacao%'
  loop execute format('alter table %s drop constraint %I', c.t, c.conname); end loop;
end $$;
alter table public.dados_app add constraint dados_app_app_check check (app in ('lembre','reuniao','planejamento','comunicacao','jovens','mentores'));
alter table public.permissoes add constraint permissoes_app_check check (app in ('lembre','reuniao','planejamento','comunicacao','jovens','mentores'));
insert into public.permissoes (papel, app) select id, 'jovens' from public.papeis where id in ('secretario','presidente') on conflict do nothing;

-- Perfil novo "Jovens Líderes": abre só Crianças e Jovens (o Bispado pode ajustar em Acessos)
insert into public.papeis (id, nome, ordem, fixo)
  select 'jovens_lideres', 'Jovens Líderes', coalesce(max(ordem),0)+1, false from public.papeis
  on conflict (id) do nothing;
insert into public.permissoes (papel, app) values ('jovens_lideres','jovens') on conflict do nothing;

-- 2) Link do formulário de metas (um link ativo por vez)
create table if not exists public.metas_link (
  id int primary key default 1 check (id = 1),
  token text not null check (char_length(token) >= 16),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
alter table public.metas_link enable row level security;
drop policy if exists ml_ver on public.metas_link;
create policy ml_ver on public.metas_link for select to authenticated using (public.pode_acessar('jovens'));
drop policy if exists ml_ins on public.metas_link;
create policy ml_ins on public.metas_link for insert to authenticated with check (public.pode_acessar('jovens'));
drop policy if exists ml_upd on public.metas_link;
create policy ml_upd on public.metas_link for update to authenticated using (public.pode_acessar('jovens')) with check (public.pode_acessar('jovens'));
revoke all on public.metas_link from anon;
grant select, insert, update on public.metas_link to authenticated;

-- 3) Metas enviadas (só se grava pela função abaixo; só a liderança lê)
create table if not exists public.metas (
  id bigint generated always as identity primary key,
  enviado_em timestamptz not null default now(),
  organizacao text not null check (organizacao in ('Moças','Rapazes')),
  nome text not null check (char_length(nome) between 2 and 80),
  mes text not null check (mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  acreditar text not null default '' check (char_length(acreditar) <= 400),
  pertencer text not null default '' check (char_length(pertencer) <= 400),
  tornar_se text not null default '' check (char_length(tornar_se) <= 400)
);
alter table public.metas enable row level security;
drop policy if exists metas_ver on public.metas;
create policy metas_ver on public.metas for select to authenticated using (public.pode_acessar('jovens'));
drop policy if exists metas_del on public.metas;
create policy metas_del on public.metas for delete to authenticated using (public.pode_acessar('jovens'));
drop policy if exists metas_upd on public.metas;
create policy metas_upd on public.metas for update to authenticated using (public.pode_acessar('jovens')) with check (public.pode_acessar('jovens'));
revoke all on public.metas from anon;
grant select, update, delete on public.metas to authenticated;

-- 4) Funções públicas (o formulário usa estas; o link precisa estar ativo)
create or replace function public.metas_info(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare v_ok boolean; v_ala text;
begin
  select exists(select 1 from public.metas_link where id=1 and ativo and token=p_token) into v_ok;
  if not v_ok then return json_build_object('ok', false); end if;
  select valor into v_ala from public.config_ala where chave='ala';
  return json_build_object('ok', true, 'ala', coalesce(v_ala,''));
end $$;

create or replace function public.metas_enviar(p_token text, p_org text, p_nome text, p_mes text, p_a text, p_b text, p_c text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not exists(select 1 from public.metas_link where id=1 and ativo and token=p_token) then raise exception 'link inválido'; end if;
  if (select count(*) from public.metas where enviado_em > now() - interval '1 hour') > 300 then raise exception 'muitos envios, tente mais tarde'; end if;
  insert into public.metas(organizacao,nome,mes,convite,como,relato)
  values (p_org, btrim(p_nome), p_mes, left(coalesce(p_a,''),400), left(coalesce(p_b,''),400), left(coalesce(p_c,''),600));
  return true;
end $$;

revoke all on function public.metas_info(text) from public;
revoke all on function public.metas_enviar(text,text,text,text,text,text,text) from public;
grant execute on function public.metas_info(text) to anon, authenticated;
grant execute on function public.metas_enviar(text,text,text,text,text,text,text) to anon, authenticated;

-- 4) Novo programa (jan/2027): um convite (jovens) ou uma meta (Primária) por mês
alter table public.metas add column if not exists convite text not null default '' check (char_length(convite) <= 400);
alter table public.metas add column if not exists como text not null default '' check (char_length(como) <= 400);
alter table public.metas add column if not exists relato text not null default '' check (char_length(relato) <= 600);
alter table public.metas drop constraint if exists metas_organizacao_check;
alter table public.metas add constraint metas_organizacao_check check (organizacao in ('Moças','Rapazes','Primária'));
