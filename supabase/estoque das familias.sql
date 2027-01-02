-- FERRAMENTAS DA ALA — "Estoque da Família" (Viver Previdente): estoque de cada família, visível aos líderes
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run.
-- Rode DEPOIS de "mentores.sql", "acessos pessoais.sql" e "acessos autossuficiencia.sql" (usa meu_papel(), pode_acessar() e config_ala).
-- Pode rodar de novo sem problema.
-- Como funciona (mesmo modelo do plano de autossuficiência): o líder cria o estoque da família no Ferramentas da Ala
-- e o app gera um LINK INDIVIDUAL (com um token secreto) para enviar à família. Só quem tem o link abre e edita aquele estoque.
-- Quem tem acesso ao Viver Previdente (Bispado e quem ele liberar) vê a lista de todas as famílias e pode abrir e ajudar.
-- Uma família NÃO vê o estoque de outra.
-- Se duas pessoas editarem ao mesmo tempo, quem salvar depois é avisado e escolhe (nada se perde em silêncio).

create extension if not exists pgcrypto;
create table if not exists public.estoques (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  atualizado_por text not null default 'familia' check (atualizado_por in ('familia','bispado')),
  token text not null unique default translate(encode(gen_random_bytes(18), 'base64'), '+/=', 'abc'),
  nome text not null check (char_length(nome) between 2 and 100),
  ala text not null default '' check (char_length(ala) <= 100),
  tel text not null default '' check (char_length(tel) <= 30),
  resumo jsonb not null default '{}'::jsonb check (octet_length(resumo::text) <= 3000),
  dados jsonb not null default '{}'::jsonb check (octet_length(dados::text) <= 250000)
);
alter table public.estoques add column if not exists reenvio_em timestamptz;
alter table public.estoques add column if not exists reenvio_contato text not null default '' check (char_length(reenvio_contato) <= 30);
create index if not exists estoques_atualizado on public.estoques(atualizado_em desc);
alter table public.estoques enable row level security;
drop policy if exists est_ver on public.estoques;
create policy est_ver on public.estoques for select to authenticated using (public.pode_acessar('mentores'));
drop policy if exists est_del on public.estoques;
create policy est_del on public.estoques for delete to authenticated using (public.pode_acessar('mentores'));
revoke all on public.estoques from anon;
grant select, delete on public.estoques to authenticated;

-- O líder (quem tem acesso ao Viver Previdente) cria o estoque da família e recebe o token do link individual
create or replace function public.estoque_criar(p_nome text, p_tel text) returns text
language plpgsql security definer set search_path = public as $$
declare v_ala text; v_tok text;
begin
  if not public.pode_acessar('mentores') then raise exception 'sem permissão'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 2 then raise exception 'informe o nome da família'; end if;
  select valor into v_ala from public.config_ala where chave = 'ala';
  insert into public.estoques(nome, ala, tel) values (left(btrim(p_nome),100), left(coalesce(v_ala,''),100), left(btrim(coalesce(p_tel,'')),30))
  returning token into v_tok;
  return v_tok;
end $$;

-- Abrir pelo link pessoal (família ou líder)
create or replace function public.estoque_abrir(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare r public.estoques;
begin
  select * into r from public.estoques where token = p_token;
  if not found then return json_build_object('ok', false); end if;
  return json_build_object('ok', true, 'id', r.id, 'nome', r.nome, 'tel', r.tel, 'ala', r.ala, 'dados', r.dados,
    'atualizado_em', r.atualizado_em, 'atualizado_por', r.atualizado_por);
end $$;

-- Salvar (família ou líder). p_versao = atualizado_em que a pessoa carregou; se mudou, devolve conflito
create or replace function public.estoque_salvar(p_token text, p_dados jsonb, p_resumo jsonb, p_por text, p_versao timestamptz) returns json
language plpgsql security definer set search_path = public as $$
declare r public.estoques; v_novo timestamptz := clock_timestamp();
begin
  select * into r from public.estoques where token = p_token for update;
  if not found then raise exception 'link inválido'; end if;
  if p_por not in ('familia','bispado') then raise exception 'origem inválida'; end if;
  if p_dados is null or jsonb_typeof(p_dados) <> 'object' or octet_length(p_dados::text) > 250000 then raise exception 'dados inválidos'; end if;
  if p_resumo is null or jsonb_typeof(p_resumo) <> 'object' or octet_length(p_resumo::text) > 3000 then raise exception 'resumo inválido'; end if;
  if p_versao is not null and r.atualizado_em > p_versao + interval '1 millisecond' then
    return json_build_object('ok', false, 'conflito', true, 'atualizado_em', r.atualizado_em, 'atualizado_por', r.atualizado_por, 'dados', r.dados);
  end if;
  update public.estoques set dados = p_dados, resumo = p_resumo, atualizado_em = v_novo, atualizado_por = p_por where id = r.id;
  return json_build_object('ok', true, 'atualizado_em', v_novo);
end $$;

grant execute on function public.estoque_criar(text,text) to authenticated;
grant execute on function public.estoque_abrir(text) to anon, authenticated;
grant execute on function public.estoque_salvar(text,jsonb,jsonb,text,timestamptz) to anon, authenticated;

-- "Perdi meu link": a família informa o nome (e telefone) e o app AVISA os líderes. O link nunca é mostrado na tela da família:
-- quem tem acesso ao Viver Previdente vê o pedido na lista e reenvia o link pelo WhatsApp. A resposta é sempre a mesma,
-- então ninguém descobre se uma família está cadastrada só testando nomes.
create or replace function public.estoque_pedir_link(p_nome text, p_tel text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_n text; v_t text; v_de text := 'áàâãäéèêëíìîïóòôõöúùûüç'; v_para text := 'aaaaaeeeeiiiiooooouuuuc';
begin
  v_n := lower(translate(btrim(coalesce(p_nome,'')), upper(v_de) || v_de, upper(v_para) || v_para));
  v_t := right(regexp_replace(coalesce(p_tel,''), '\D', '', 'g'), 8);
  if char_length(v_n) < 3 and char_length(v_t) < 8 then return true; end if;
  if (select count(*) from public.estoques where reenvio_em > now() - interval '1 hour') > 30 then return true; end if;
  update public.estoques e set reenvio_em = now(), reenvio_contato = left(btrim(coalesce(p_tel,'')),30)
   where (char_length(v_n) >= 3 and lower(translate(e.nome, upper(v_de) || v_de, upper(v_para) || v_para)) = v_n)
      or (char_length(v_t) = 8 and right(regexp_replace(e.tel, '\D', '', 'g'), 8) = v_t);
  return true;
end $$;

-- O líder marca que já reenviou o link
create or replace function public.estoque_link_enviado(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.pode_acessar('mentores') then raise exception 'sem permissão'; end if;
  update public.estoques set reenvio_em = null, reenvio_contato = '' where id = p_id;
end $$;

grant execute on function public.estoque_pedir_link(text,text) to anon, authenticated;
grant execute on function public.estoque_link_enviado(uuid) to authenticated;
