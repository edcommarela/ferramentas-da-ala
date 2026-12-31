-- FERRAMENTAS DA ALA — Banco de Mentores: resumo da qualificação do mentor
-- Rode no SQL Editor do Supabase. Pode rodar mais de uma vez (idempotente).
-- Precisa de "mentores.sql" já rodado.

alter table public.mentores add column if not exists profissao text not null default '';
alter table public.mentores add column if not exists escolaridade text not null default '';
alter table public.mentores add column if not exists experiencia text not null default '';
alter table public.mentores add column if not exists titulos jsonb not null default '[]'::jsonb;
alter table public.mentores add column if not exists divulgar boolean not null default false; -- autorizou aparecer na lista pública (com telefone e e-mail)

-- Cadastro público do mentor (agora com a qualificação)
drop function if exists public.mentor_inscrever(text,text,text,text[],int,text,text,text);
drop function if exists public.mentor_inscrever(text,text,text,text[],int,text,text,text,text,text,text,jsonb);
drop function if exists public.mentor_inscrever(text,text,text,text[],int,text,text,text,text,text,text,jsonb,boolean);
create or replace function public.mentor_inscrever(p_nome text, p_ala text, p_estaca text, p_areas text[], p_vagas int, p_tel text, p_email text, p_obs text,
  p_profissao text default '', p_escolaridade text default '', p_experiencia text default '', p_titulos jsonb default '[]'::jsonb, p_divulgar boolean default false) returns void
language plpgsql security definer set search_path = public as $$
declare v_tit jsonb := '[]'::jsonb; t jsonb; n int := 0;
begin
  if char_length(btrim(coalesce(p_nome,''))) < 2 then raise exception 'informe o nome'; end if;
  if char_length(btrim(coalesce(p_tel,''))) < 8 then raise exception 'informe um telefone'; end if;
  if char_length(btrim(coalesce(p_ala,''))) < 2 or char_length(btrim(coalesce(p_estaca,''))) < 2 then raise exception 'informe a ala e a estaca'; end if;
  if btrim(coalesce(p_email,'')) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'informe um e-mail válido'; end if;
  if p_areas is null or array_length(p_areas,1) is null or not (p_areas <@ array['Emprego','Estudos']) then raise exception 'escolha ao menos uma área'; end if;
  if (select count(*) from public.mentores where criado_em > now() - interval '1 hour') > 30 then raise exception 'muitos envios, tente mais tarde'; end if;
  if p_titulos is not null and jsonb_typeof(p_titulos) = 'array' then
    for t in select * from jsonb_array_elements(p_titulos) loop
      exit when n >= 6;
      if jsonb_typeof(t) = 'object' and (t->>'nivel') in ('Pós-graduação','Mestrado','Doutorado') and char_length(btrim(coalesce(t->>'curso',''))) >= 2 then
        v_tit := v_tit || jsonb_build_array(jsonb_build_object('nivel', t->>'nivel', 'curso', left(btrim(t->>'curso'),100)));
        n := n + 1;
      end if;
    end loop;
  end if;
  insert into public.mentores(nome, ala, estaca, areas, vagas, tel, email, obs, profissao, escolaridade, experiencia, titulos, divulgar)
  values (left(btrim(p_nome),100), left(btrim(p_ala),100), left(btrim(p_estaca),100), p_areas, greatest(1,least(20,coalesce(p_vagas,2))), left(btrim(p_tel),30), left(btrim(p_email),120), left(coalesce(p_obs,''),500),
          left(btrim(coalesce(p_profissao,'')),100), left(btrim(coalesce(p_escolaridade,'')),60), left(btrim(coalesce(p_experiencia,'')),60), v_tit, true); -- novos mentores aparecem na lista assim que o Bispado aprovar (o aviso está no formulário); o mentor pode sair da lista no link pessoal
end $$;
revoke all on function public.mentor_inscrever(text,text,text,text[],int,text,text,text,text,text,text,jsonb,boolean) from public;
grant execute on function public.mentor_inscrever(text,text,text,text[],int,text,text,text,text,text,text,jsonb,boolean) to anon, authenticated;

-- Área do mentor: devolve também o próprio cartão de qualificação
create or replace function public.mentor_acesso(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare m record;
begin
  select * into m from public.mentores where token = p_token;
  if not found then return json_build_object('ok', false); end if;
  return json_build_object('ok', true, 'aprovado', m.aprovado, 'nome', m.nome, 'ala', m.ala, 'estaca', m.estaca, 'areas', m.areas, 'vagas', m.vagas,
    'profissao', m.profissao, 'escolaridade', m.escolaridade, 'experiencia', m.experiencia, 'titulos', m.titulos, 'obs', m.obs, 'divulgar', m.divulgar);
end $$;
revoke all on function public.mentor_acesso(text) from public;
grant execute on function public.mentor_acesso(text) to anon, authenticated;
