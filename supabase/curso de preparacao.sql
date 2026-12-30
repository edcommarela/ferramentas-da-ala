-- FERRAMENTAS DA ALA — Cursos de Preparação (Templo e Sacerdócio), em Presidências
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run. Pode rodar de novo sem problema.
-- Rode DEPOIS de "acessos pessoais.sql".
-- Quem tem acesso a Presidências cria e edita os cursos. Quem tem o link de inscrição só se inscreve (nome e telefone).
-- Quem tem o link do professor só marca a presença. Uma linha por curso: 'templo' e 'sacerdocio'.

create table if not exists public.curso_dados (
  chave text primary key check (chave in ('templo','sacerdocio')),
  dados jsonb not null default '{}'::jsonb check (octet_length(dados::text) <= 3000000),
  atualizado timestamptz not null default now()
);
alter table public.curso_dados enable row level security;
drop policy if exists cd_ler on public.curso_dados;
create policy cd_ler on public.curso_dados for select to authenticated using (public.pode_acessar('reuniao'));
revoke all on public.curso_dados from anon;
revoke insert, update, delete on public.curso_dados from authenticated;
grant select on public.curso_dados to authenticated;

-- Salva só a parte de configuração (título, lições, datas, professor, assinaturas, convite).
-- Inscritos, presenças, liberações e os tópicos que o professor editou não são tocados, porque mudam pelos links enquanto o líder edita.
create or replace function public.curso_salvar_cfg(p_curso text, p_cfg jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.pode_acessar('reuniao') then raise exception 'sem acesso'; end if;
  if p_curso not in ('templo','sacerdocio') then raise exception 'curso inválido'; end if;
  p_cfg := p_cfg - 'insc' - 'pres' - 'itok' - 'ptok' - 'tp' - 'lib';
  insert into public.curso_dados(chave, dados) values (p_curso, p_cfg)
  on conflict (chave) do update set dados = public.curso_dados.dados || excluded.dados, atualizado = now();
  update public.curso_dados set dados = dados
    || case when coalesce(dados->>'itok','') = '' then jsonb_build_object('itok', replace(gen_random_uuid()::text,'-','')) else '{}'::jsonb end
    || case when coalesce(dados->>'ptok','') = '' then jsonb_build_object('ptok', replace(gen_random_uuid()::text,'-','')) else '{}'::jsonb end
    where chave = p_curso returning dados into v;
  return json_build_object('ok', true, 'itok', v->>'itok', 'ptok', v->>'ptok');
end $$;

-- Operações do líder: novo link, inscrito manual, remover inscrito, marcar presença.
create or replace function public.curso_adm(p_curso text, p_op text, p_arg jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare v jsonb; id text; n int;
begin
  if not public.pode_acessar('reuniao') then raise exception 'sem acesso'; end if;
  select dados into v from public.curso_dados where chave = p_curso for update;
  if v is null then return json_build_object('ok', false, 'erro', 'salve o curso primeiro'); end if;
  if p_op = 'novo_itok' then v := jsonb_set(v, '{itok}', to_jsonb(replace(gen_random_uuid()::text,'-','')));
  elsif p_op = 'novo_ptok' then v := jsonb_set(v, '{ptok}', to_jsonb(replace(gen_random_uuid()::text,'-','')));
  elsif p_op = 'add_insc' then
    if char_length(btrim(coalesce(p_arg->>'n',''))) < 3 then return json_build_object('ok', false, 'erro', 'nome muito curto'); end if;
    id := substr(md5(random()::text || clock_timestamp()::text), 1, 8);
    v := jsonb_set(v, '{insc}', coalesce(v->'insc','[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'id', id, 'n', left(btrim(p_arg->>'n'), 80), 't', left(coalesce(p_arg->>'t',''), 30), 'em', to_char(now(),'YYYY-MM-DD'))));
  elsif p_op = 'rem_insc' then
    v := jsonb_set(v, '{insc}', coalesce((select jsonb_agg(x) from jsonb_array_elements(coalesce(v->'insc','[]'::jsonb)) x where x->>'id' <> p_arg->>'id'), '[]'::jsonb));
    v := jsonb_set(v, '{pres}', coalesce(v->'pres','{}'::jsonb) - (p_arg->>'id'));
  elsif p_op = 'lib' then
    v := jsonb_set(v, '{lib}', coalesce(v->'lib','{}'::jsonb));
    if (p_arg->>'v')::boolean then v := jsonb_set(v, array['lib', p_arg->>'l'], 'true'::jsonb);
    else v := v #- array['lib', p_arg->>'l']; end if;
  elsif p_op = 'pres' then
    id := p_arg->>'id';
    if not exists (select 1 from jsonb_array_elements(coalesce(v->'insc','[]'::jsonb)) x where x->>'id' = id) then return json_build_object('ok', false, 'erro', 'inscrito não existe'); end if;
    v := jsonb_set(v, '{pres}', coalesce(v->'pres','{}'::jsonb));
    v := jsonb_set(v, array['pres', id], coalesce(v->'pres'->id, '{}'::jsonb));
    if (p_arg->>'v')::boolean then v := jsonb_set(v, array['pres', id, p_arg->>'l'], 'true'::jsonb);
    else v := v #- array['pres', id, p_arg->>'l']; end if;
  else return json_build_object('ok', false, 'erro', 'operação inválida'); end if;
  update public.curso_dados set dados = v, atualizado = now() where chave = p_curso;
  return json_build_object('ok', true);
end $$;

-- Parte pública: acha o curso pelo código do link. Devolve o que o papel (inscrição ou professor) pode ver.
create or replace function public.curso_publico(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare r record; papel text; c jsonb;
begin
  if char_length(coalesce(p_token,'')) < 16 then return json_build_object('ok', false); end if;
  select chave, dados into r from public.curso_dados where dados->>'itok' = p_token or dados->>'ptok' = p_token limit 1;
  if r.chave is null then return json_build_object('ok', false); end if;
  papel := case when r.dados->>'ptok' = p_token then 'prof' else 'insc' end;
  c := jsonb_build_object('chave', r.chave, 'titulo', r.dados->'titulo', 'ala', r.dados->'ala', 'convite', r.dados->'convite',
        'prof', r.dados->'prof', 'aberto', coalesce(r.dados->'aberto','true'::jsonb));
  if papel = 'insc' then
    -- o aluno vê o título e a data de cada lição; os tópicos só aparecem nas lições que o professor liberou
    c := c || jsonb_build_object('licoes', coalesce((
      select jsonb_agg(case when r.dados->'lib'->>((o - 1)::text) = 'true'
          then jsonb_build_object('t', x->'t', 'd', x->'d', 'r', coalesce(r.dados->'tp'->>((o - 1)::text), x->>'r', ''), 'lib', true)
          else jsonb_build_object('t', x->'t', 'd', x->'d') end order by o)
      from jsonb_array_elements(coalesce(r.dados->'licoes','[]'::jsonb)) with ordinality as e(x, o)), '[]'::jsonb));
  else
    c := c || jsonb_build_object('licoes', coalesce(r.dados->'licoes','[]'::jsonb), 'tp', coalesce(r.dados->'tp','{}'::jsonb), 'lib', coalesce(r.dados->'lib','{}'::jsonb),
                                 'insc', coalesce((select jsonb_agg(jsonb_build_object('id', x->>'id', 'n', x->>'n')) from jsonb_array_elements(coalesce(r.dados->'insc','[]'::jsonb)) x), '[]'::jsonb),
                                 'pres', coalesce(r.dados->'pres','{}'::jsonb));
  end if;
  return json_build_object('ok', true, 'papel', papel, 'curso', c);
end $$;

create or replace function public.curso_inscrever(p_token text, p_nome text, p_tel text) returns json
language plpgsql security definer set search_path = public as $$
declare v jsonb; ch text; nome text := btrim(coalesce(p_nome,'')); id text;
begin
  if char_length(coalesce(p_token,'')) < 16 then return json_build_object('ok', false); end if;
  select chave, dados into ch, v from public.curso_dados where dados->>'itok' = p_token for update;
  if ch is null then return json_build_object('ok', false); end if;
  if coalesce(v->>'aberto','true') = 'false' then return json_build_object('ok', false, 'erro', 'fechado'); end if;
  if char_length(nome) < 3 or char_length(nome) > 80 then return json_build_object('ok', false, 'erro', 'nome'); end if;
  if jsonb_array_length(coalesce(v->'insc','[]'::jsonb)) >= 300 then return json_build_object('ok', false, 'erro', 'lotado'); end if;
  if exists (select 1 from jsonb_array_elements(coalesce(v->'insc','[]'::jsonb)) x where lower(x->>'n') = lower(nome)) then
    return json_build_object('ok', true, 'repetido', true);
  end if;
  id := substr(md5(random()::text || clock_timestamp()::text), 1, 8);
  v := jsonb_set(v, '{insc}', coalesce(v->'insc','[]'::jsonb) || jsonb_build_array(jsonb_build_object(
        'id', id, 'n', nome, 't', left(btrim(coalesce(p_tel,'')), 30), 'em', to_char(now(),'YYYY-MM-DD'))));
  update public.curso_dados set dados = v, atualizado = now() where chave = ch;
  return json_build_object('ok', true, 'id', id);
end $$;

-- O professor edita os tópicos de uma lição enquanto ensina. Fica guardado à parte, sem mexer no que o líder escreveu.
create or replace function public.curso_topicos(p_token text, p_licao int, p_texto text) returns json
language plpgsql security definer set search_path = public as $$
declare v jsonb; ch text;
begin
  if char_length(coalesce(p_token,'')) < 16 or p_licao is null or p_licao < 0 or p_licao > 30 or char_length(coalesce(p_texto,'')) > 4000 then return json_build_object('ok', false); end if;
  select chave, dados into ch, v from public.curso_dados where dados->>'ptok' = p_token for update;
  if ch is null then return json_build_object('ok', false); end if;
  v := jsonb_set(v, '{tp}', coalesce(v->'tp','{}'::jsonb));
  v := jsonb_set(v, array['tp', p_licao::text], to_jsonb(coalesce(p_texto,'')));
  update public.curso_dados set dados = v, atualizado = now() where chave = ch;
  return json_build_object('ok', true);
end $$;

-- O professor libera (ou oculta) os tópicos de uma lição para os alunos.
create or replace function public.curso_liberar(p_token text, p_licao int, p_val boolean) returns json
language plpgsql security definer set search_path = public as $$
declare v jsonb; ch text;
begin
  if char_length(coalesce(p_token,'')) < 16 or p_licao is null or p_licao < 0 or p_licao > 30 then return json_build_object('ok', false); end if;
  select chave, dados into ch, v from public.curso_dados where dados->>'ptok' = p_token for update;
  if ch is null then return json_build_object('ok', false); end if;
  v := jsonb_set(v, '{lib}', coalesce(v->'lib','{}'::jsonb));
  if p_val then v := jsonb_set(v, array['lib', p_licao::text], 'true'::jsonb);
  else v := v #- array['lib', p_licao::text]; end if;
  update public.curso_dados set dados = v, atualizado = now() where chave = ch;
  return json_build_object('ok', true);
end $$;

-- O aluno vê a própria presença: pelo código que ficou no aparelho dele ao se inscrever, ou por nome e telefone iguais aos da inscrição.
create or replace function public.curso_minha(p_token text, p_id text, p_nome text, p_tel text) returns json
language plpgsql stable security definer set search_path = public as $$
declare v jsonb; x jsonb; dt text := right(regexp_replace(coalesce(p_tel,''), '\D', '', 'g'), 8);
begin
  if char_length(coalesce(p_token,'')) < 16 then return json_build_object('ok', false); end if;
  select dados into v from public.curso_dados where dados->>'itok' = p_token;
  if v is null then return json_build_object('ok', false); end if;
  select e into x from jsonb_array_elements(coalesce(v->'insc','[]'::jsonb)) e
   where (coalesce(p_id,'') <> '' and e->>'id' = p_id)
      or (char_length(dt) = 8 and lower(e->>'n') = lower(btrim(coalesce(p_nome,'')))
          and right(regexp_replace(coalesce(e->>'t',''), '\D', '', 'g'), 8) = dt)
   limit 1;
  if x is null then return json_build_object('ok', false); end if;
  return json_build_object('ok', true, 'id', x->>'id', 'n', x->>'n', 'pres', coalesce(v->'pres'->(x->>'id'), '{}'::jsonb));
end $$;

create or replace function public.curso_presenca(p_token text, p_id text, p_licao int, p_val boolean) returns json
language plpgsql security definer set search_path = public as $$
declare v jsonb; ch text;
begin
  if char_length(coalesce(p_token,'')) < 16 or p_licao is null or p_licao < 0 or p_licao > 30 then return json_build_object('ok', false); end if;
  select chave, dados into ch, v from public.curso_dados where dados->>'ptok' = p_token for update;
  if ch is null then return json_build_object('ok', false); end if;
  if not exists (select 1 from jsonb_array_elements(coalesce(v->'insc','[]'::jsonb)) x where x->>'id' = p_id) then return json_build_object('ok', false); end if;
  v := jsonb_set(v, '{pres}', coalesce(v->'pres','{}'::jsonb));
  v := jsonb_set(v, array['pres', p_id], coalesce(v->'pres'->p_id, '{}'::jsonb));
  if p_val then v := jsonb_set(v, array['pres', p_id, p_licao::text], 'true'::jsonb);
  else v := v #- array['pres', p_id, p_licao::text]; end if;
  update public.curso_dados set dados = v, atualizado = now() where chave = ch;
  return json_build_object('ok', true);
end $$;

revoke all on function public.curso_salvar_cfg(text, jsonb) from public;
revoke all on function public.curso_adm(text, text, jsonb) from public;
revoke all on function public.curso_publico(text) from public;
revoke all on function public.curso_inscrever(text, text, text) from public;
revoke all on function public.curso_presenca(text, text, int, boolean) from public;
revoke all on function public.curso_topicos(text, int, text) from public;
revoke all on function public.curso_liberar(text, int, boolean) from public;
revoke all on function public.curso_minha(text, text, text, text) from public;
grant execute on function public.curso_salvar_cfg(text, jsonb) to authenticated;
grant execute on function public.curso_adm(text, text, jsonb) to authenticated;
grant execute on function public.curso_publico(text) to anon, authenticated;
grant execute on function public.curso_inscrever(text, text, text) to anon, authenticated;
grant execute on function public.curso_presenca(text, text, int, boolean) to anon, authenticated;
grant execute on function public.curso_topicos(text, int, text) to anon, authenticated;
grant execute on function public.curso_liberar(text, int, boolean) to anon, authenticated;
grant execute on function public.curso_minha(text, text, text, text) to anon, authenticated;
