-- FERRAMENTAS DA ALA — Agenda de Almoço dos Missionários (Presidências)
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run. Pode rodar de novo sem problema.
-- Rode DEPOIS de "acessos pessoais.sql".
-- Quem tem acesso a Presidências cria e edita a agenda. Quem tem o link só consulta (nome e telefone de cada dia).
-- Linha "cad": famílias, regras fixas, rodízio, textos padrão e o código do link. Uma linha por mês (ex.: 2027-01).

create table if not exists public.almoco_dados (
  chave text primary key check (char_length(chave) between 3 and 20),
  dados jsonb not null default '{}'::jsonb check (octet_length(dados::text) <= 3000000),
  atualizado timestamptz not null default now()
);
alter table public.almoco_dados enable row level security;
drop policy if exists ad_tudo on public.almoco_dados;
create policy ad_tudo on public.almoco_dados for all to authenticated
  using (public.pode_acessar('reuniao')) with check (public.pode_acessar('reuniao'));
revoke all on public.almoco_dados from anon;
grant select, insert, update, delete on public.almoco_dados to authenticated;

-- Consulta pelo link: só funciona com o código certo. Devolve o mês pedido e a lista de meses que existem.
create or replace function public.almoco_ver(p_token text, p_mes text) returns json
language plpgsql stable security definer set search_path = public as $$
declare v_cad jsonb; v_mes jsonb; v_meses json;
begin
  select dados into v_cad from public.almoco_dados where chave = 'cad';
  if v_cad is null or coalesce(v_cad->>'token','') = '' or coalesce(p_token,'') <> (v_cad->>'token') then
    return json_build_object('ok', false);
  end if;
  select coalesce(json_agg(chave order by chave), '[]'::json) into v_meses
    from public.almoco_dados where chave ~ '^[0-9]{4}-[0-9]{2}$';
  if p_mes ~ '^[0-9]{4}-[0-9]{2}$' then
    select dados into v_mes from public.almoco_dados where chave = p_mes;
  end if;
  return json_build_object('ok', true, 'meses', v_meses, 'mes', v_mes, 'ala', coalesce(v_cad->>'ala',''));
end $$;
revoke all on function public.almoco_ver(text, text) from public;
grant execute on function public.almoco_ver(text, text) to anon, authenticated;
