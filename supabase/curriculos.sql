-- FERRAMENTAS DA ALA — "Desenvolva Seu Currículo" (dentro do menu Autossuficiência)
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run.
-- Rode DEPOIS de "mentores.sql" (usa meu_papel() e config_ala). Pode rodar de novo sem problema.
-- Currículo COLABORATIVO: o membro abre o link da ala, começa o currículo e recebe um link pessoal para
-- continuar quando quiser. O Bispado vê a lista, abre o mesmo currículo e também edita.
-- Cada currículo tem um token secreto (o link pessoal). Só o Bispado lê a lista e apaga.
-- Se duas pessoas editarem ao mesmo tempo, quem salvar depois é avisado e escolhe (nada se perde em silêncio).

create extension if not exists pgcrypto;
create table if not exists public.curriculos (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  atualizado_por text not null default 'membro' check (atualizado_por in ('membro','bispado')),
  token text not null unique default translate(encode(gen_random_bytes(18), 'base64'), '+/=', 'abc'),
  tipo text not null check (tipo in ('iniciante','recolocacao','avancado')),
  nome text not null check (char_length(nome) between 2 and 100),
  ala text not null default '' check (char_length(ala) <= 100),
  tel text not null default '' check (char_length(tel) <= 30),
  email text not null default '' check (char_length(email) <= 120),
  dados jsonb not null default '{}'::jsonb check (octet_length(dados::text) <= 12000)
);
create index if not exists curriculos_atualizado on public.curriculos(atualizado_em desc);
alter table public.curriculos enable row level security;
drop policy if exists cv_ver on public.curriculos;
create policy cv_ver on public.curriculos for select to authenticated using (public.meu_papel() = 'bispado');
drop policy if exists cv_ins on public.curriculos;
create policy cv_ins on public.curriculos for insert to authenticated with check (public.meu_papel() = 'bispado');
drop policy if exists cv_del on public.curriculos;
create policy cv_del on public.curriculos for delete to authenticated using (public.meu_papel() = 'bispado');
revoke all on public.curriculos from anon;
grant select, insert, delete on public.curriculos to authenticated;

-- O membro começa o currículo pelo link da ala e recebe o token do link pessoal
create or replace function public.curriculo_iniciar(p_tipo text, p_nome text, p_tel text, p_email text, p_consent boolean) returns text
language plpgsql security definer set search_path = public as $$
declare v_ala text; v_tok text;
begin
  if coalesce(p_consent, false) is not true then raise exception 'é preciso autorizar'; end if;
  if p_tipo not in ('iniciante','recolocacao','avancado') then raise exception 'tipo inválido'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 2 then raise exception 'informe o nome'; end if;
  if char_length(btrim(coalesce(p_tel,''))) < 8 and btrim(coalesce(p_email,'')) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'informe um telefone ou e-mail'; end if;
  if (select count(*) from public.curriculos where criado_em > now() - interval '1 hour') > 60 then raise exception 'muitos envios, tente mais tarde'; end if;
  select valor into v_ala from public.config_ala where chave = 'ala';
  insert into public.curriculos(tipo, nome, ala, tel, email, dados)
  values (p_tipo, left(btrim(p_nome),100), left(coalesce(v_ala,''),100), left(btrim(coalesce(p_tel,'')),30), left(btrim(coalesce(p_email,'')),120), jsonb_build_object('nome', left(btrim(p_nome),100), 'tel', left(btrim(coalesce(p_tel,'')),30), 'email', left(btrim(coalesce(p_email,'')),120)))
  returning token into v_tok;
  return v_tok;
end $$;

-- Abrir pelo link pessoal (membro ou Bispado)
create or replace function public.curriculo_abrir(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare r public.curriculos;
begin
  select * into r from public.curriculos where token = p_token;
  if not found then return json_build_object('ok', false); end if;
  return json_build_object('ok', true, 'id', r.id, 'tipo', r.tipo, 'nome', r.nome, 'tel', r.tel, 'email', r.email, 'ala', r.ala,
    'dados', r.dados, 'atualizado_em', r.atualizado_em, 'atualizado_por', r.atualizado_por);
end $$;

-- Salvar (membro ou Bispado). p_versao = atualizado_em que a pessoa carregou; se mudou, devolve conflito
create or replace function public.curriculo_salvar(p_token text, p_tipo text, p_nome text, p_tel text, p_email text, p_dados jsonb, p_por text, p_versao timestamptz) returns json
language plpgsql security definer set search_path = public as $$
declare r public.curriculos; v_novo timestamptz := clock_timestamp();
begin
  select * into r from public.curriculos where token = p_token for update;
  if not found then raise exception 'link inválido'; end if;
  if p_tipo not in ('iniciante','recolocacao','avancado') then raise exception 'tipo inválido'; end if;
  if p_por not in ('membro','bispado') then raise exception 'origem inválida'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 2 then raise exception 'informe o nome'; end if;
  if p_dados is null or jsonb_typeof(p_dados) <> 'object' or octet_length(p_dados::text) > 12000 then raise exception 'dados inválidos'; end if;
  if p_versao is not null and r.atualizado_em > p_versao + interval '1 millisecond' then
    return json_build_object('ok', false, 'conflito', true, 'atualizado_em', r.atualizado_em, 'atualizado_por', r.atualizado_por, 'dados', r.dados, 'tipo', r.tipo, 'nome', r.nome, 'tel', r.tel, 'email', r.email);
  end if;
  update public.curriculos set tipo = p_tipo, nome = left(btrim(p_nome),100), tel = left(btrim(coalesce(p_tel,'')),30), email = left(btrim(coalesce(p_email,'')),120),
    dados = p_dados, atualizado_em = v_novo, atualizado_por = p_por where id = r.id;
  return json_build_object('ok', true, 'atualizado_em', v_novo);
end $$;

grant execute on function public.curriculo_iniciar(text,text,text,text,boolean) to anon, authenticated;
grant execute on function public.curriculo_abrir(text) to anon, authenticated;
grant execute on function public.curriculo_salvar(text,text,text,text,text,jsonb,text,timestamptz) to anon, authenticated;

-- Se a tabela já existia (versão sem o tipo Avançado), atualiza a regra do tipo:
alter table public.curriculos drop constraint if exists curriculos_tipo_check;
alter table public.curriculos add constraint curriculos_tipo_check check (tipo in ('iniciante','recolocacao','avancado'));
