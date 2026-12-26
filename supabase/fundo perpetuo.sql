-- FERRAMENTAS DA ALA — "Fundo Perpétuo" (dentro do menu Autossuficiência)
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run.
-- Rode DEPOIS de "mentores.sql" (usa meu_papel() e config_ala). Pode rodar de novo sem problema.
-- O membro abre o link, escreve o nome completo e baixa as duas cartas. Se quiser, o nome entra na lista de solicitantes.
-- A lista, o nome do facilitador e o controle de "documentação encaminhada" são SÓ do Bispado.

create extension if not exists pgcrypto;
create table if not exists public.fpe_solicitantes (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  nome text not null check (char_length(nome) between 5 and 100),
  tel text not null default '' check (char_length(tel) <= 30),
  origem text not null default 'link' check (origem in ('link','lista')),
  docs_gerados_em timestamptz,
  encaminhado boolean not null default false,
  encaminhado_em date,
  obs text not null default '' check (char_length(obs) <= 300)
);
create index if not exists fpe_solic_nome on public.fpe_solicitantes(lower(nome));
alter table public.fpe_solicitantes enable row level security;
drop policy if exists fpe_ver on public.fpe_solicitantes;
create policy fpe_ver on public.fpe_solicitantes for select to authenticated using (public.meu_papel() = 'bispado');
drop policy if exists fpe_ins on public.fpe_solicitantes;
create policy fpe_ins on public.fpe_solicitantes for insert to authenticated with check (public.meu_papel() = 'bispado');
drop policy if exists fpe_upd on public.fpe_solicitantes;
create policy fpe_upd on public.fpe_solicitantes for update to authenticated using (public.meu_papel() = 'bispado') with check (public.meu_papel() = 'bispado');
drop policy if exists fpe_del on public.fpe_solicitantes;
create policy fpe_del on public.fpe_solicitantes for delete to authenticated using (public.meu_papel() = 'bispado');
revoke all on public.fpe_solicitantes from anon;
grant select, insert, update, delete on public.fpe_solicitantes to authenticated;

create table if not exists public.fpe_config (
  chave text primary key check (chave in ('facilitador')),
  valor text not null default '' check (char_length(valor) <= 100)
);
alter table public.fpe_config enable row level security;
drop policy if exists fpec_ver on public.fpe_config;
create policy fpec_ver on public.fpe_config for select to authenticated using (public.meu_papel() = 'bispado');
drop policy if exists fpec_ins on public.fpe_config;
create policy fpec_ins on public.fpe_config for insert to authenticated with check (public.meu_papel() = 'bispado');
drop policy if exists fpec_upd on public.fpe_config;
create policy fpec_upd on public.fpe_config for update to authenticated using (public.meu_papel() = 'bispado') with check (public.meu_papel() = 'bispado');
revoke all on public.fpe_config from anon;
grant select, insert, update on public.fpe_config to authenticated;
insert into public.fpe_config(chave, valor) values ('facilitador', 'Ezequiel Daniele Commarela') on conflict (chave) do nothing;

-- Dados para a página pública (nome da ala e do facilitador que sai nas cartas)
create or replace function public.fpe_info() returns json
language plpgsql stable security definer set search_path = public as $$
declare v_ala text; v_fac text;
begin
  select valor into v_ala from public.config_ala where chave = 'ala';
  select valor into v_fac from public.fpe_config where chave = 'facilitador';
  return json_build_object('ok', true, 'ala', coalesce(v_ala,''), 'facilitador', coalesce(v_fac,''));
end $$;

-- O membro gera as cartas e (se quiser) entra na lista
create or replace function public.fpe_enviar(p_nome text, p_tel text, p_consent boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_nome text := regexp_replace(btrim(coalesce(p_nome,'')), '\s+', ' ', 'g'); v_id uuid;
begin
  if coalesce(p_consent, false) is not true then raise exception 'é preciso autorizar'; end if;
  if char_length(v_nome) < 5 or position(' ' in v_nome) = 0 then raise exception 'informe o nome completo'; end if;
  if (select count(*) from public.fpe_solicitantes where criado_em > now() - interval '1 hour') > 60 then raise exception 'muitos envios, tente mais tarde'; end if;
  select id into v_id from public.fpe_solicitantes where lower(nome) = lower(v_nome) limit 1;
  if v_id is null then
    insert into public.fpe_solicitantes(nome, tel, origem, docs_gerados_em) values (left(v_nome,100), left(btrim(coalesce(p_tel,'')),30), 'link', now());
  else
    update public.fpe_solicitantes set docs_gerados_em = now(), tel = case when btrim(coalesce(p_tel,'')) <> '' then left(btrim(p_tel),30) else tel end where id = v_id;
  end if;
end $$;

grant execute on function public.fpe_info() to anon, authenticated;
grant execute on function public.fpe_enviar(text,text,boolean) to anon, authenticated;
