-- FERRAMENTAS DA ALA — Inscrição para Conferência e Atividades Externas: tamanho da camiseta e tabela de medidas
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run. Pode rodar de novo sem problema.
-- Rode DEPOIS de "inscricoes.sql". Não apaga nem altera as inscrições que já chegaram.

alter table public.eventos_externos add column if not exists camiseta boolean not null default false;     -- pede o tamanho da camiseta no link?
alter table public.eventos_externos add column if not exists tamanhos text not null default '' check (char_length(tamanhos) <= 200);  -- separados por vírgula
alter table public.eventos_externos add column if not exists tabela_img text check (tabela_img is null or char_length(tabela_img) <= 900000);  -- imagem da tabela de medidas
alter table public.inscricoes add column if not exists camiseta text not null default '' check (char_length(camiseta) <= 12);  -- tamanho escolhido

-- Funções públicas (o formulário usa estas; o link do evento precisa estar ativo)
create or replace function public.inscricao_info(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare e record; v_ala text;
begin
  select * into e from public.eventos_externos where token = p_token and ativo;
  if not found then return json_build_object('ok', false); end if;
  select valor into v_ala from public.config_ala where chave = 'ala';
  return json_build_object('ok', true, 'ala', coalesce(v_ala,''), 'tipo', e.tipo, 'nome', e.nome, 'inicio', e.inicio, 'fim', e.fim,
    'local', e.local, 'cidade_uf', e.cidade_uf, 'valor', e.valor, 'prazo', e.prazo, 'detalhes', e.detalhes,
    'adulto_resp', e.adulto_resp, 'adulto_tel', e.adulto_tel, 'lideres', e.lideres, 'cartaz', e.cartaz,
    'saida', e.saida, 'retorno', e.retorno, 'sessao', e.sessao, 'limite_insc', e.limite_insc,
    'lotado', (e.limite_insc is not null and (select count(*) from public.inscricoes i where i.evento_id = e.id) >= e.limite_insc),
    'link_agenda', e.link_agenda, 'onibus', e.onibus, 'carona', e.carona, 'batisterio', e.batisterio, 'vagas_bat', e.vagas_bat,
    'camiseta', e.camiseta, 'tamanhos', e.tamanhos, 'tabela_img', e.tabela_img);
end $$;

drop function if exists public.inscricao_enviar(text,jsonb,jsonb,jsonb);
create or replace function public.inscricao_enviar(p_token text, p_resp jsonb, p_jovens jsonb, p_aut jsonb, p_extra jsonb default '{}'::jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare e record; j jsonb; v_id bigint; n int := 0; v_first boolean := true; v_car text := left(coalesce(p_extra->>'carona',''),12); v_vg int := 0; r1 jsonb := coalesce(p_resp->'r1','{}'::jsonb);
begin
  select * into e from public.eventos_externos where token = p_token and ativo;
  if not found then raise exception 'link inválido'; end if;
  if (select count(*) from public.inscricoes where enviado_em > now() - interval '1 hour') > 200 then raise exception 'muitos envios, tente mais tarde'; end if;
  if jsonb_typeof(p_jovens) <> 'array' or jsonb_array_length(p_jovens) not between 1 and 8 then raise exception 'dados inválidos'; end if;
  if coalesce(p_aut->>'medico','') <> 'true' or coalesce(p_aut->>'viagem','') <> 'true' or coalesce(p_aut->>'hospedagem','') <> 'true'
     or char_length(btrim(coalesce(p_aut->>'assinante',''))) < 3 then raise exception 'autorizações incompletas'; end if;
  if e.limite_insc is not null and (select count(*) from public.inscricoes where evento_id = e.id) + jsonb_array_length(p_jovens) > e.limite_insc then raise exception 'inscrições esgotadas'; end if;
  if v_car not in ('','onibus','preciso','proprio','oferece') then raise exception 'dados inválidos'; end if;
  if v_car = 'oferece' and coalesce(p_extra->>'vagas','') ~ '^\d{1,2}$' then v_vg := least((p_extra->>'vagas')::int, 20); end if;
  for j in select * from jsonb_array_elements(p_jovens) loop
    if char_length(coalesce(j->>'foto','')) > 450000 or char_length(coalesce(j->>'doc_frente','')) > 450000
       or char_length(coalesce(j->>'doc_verso','')) > 450000 or char_length(coalesce(p_resp->>'doc_resp','')) > 450000 then raise exception 'imagem grande demais'; end if;
    insert into public.inscricoes(evento_id, nome, nascimento, sexo, resp_nome, resp_tel, aut_ok, img_ok, tem_med, tem_doc, tem_docresp, bat, ordenanca, carona, carona_vagas, camiseta)
    values (e.id, left(btrim(coalesce(j->>'nome','')),100),
            case when coalesce(j->>'nascimento','') ~ '^\d{4}-\d{2}-\d{2}$' then (j->>'nascimento')::date end,
            left(coalesce(j->>'sexo',''),20), left(coalesce(r1->>'nome',''),100), left(coalesce(r1->>'telefone',''),30),
            true, coalesce(p_aut->>'imagem','') = 'true',
            coalesce(j->'medico','null'::jsonb) <> 'null'::jsonb,
            coalesce(j->>'doc_frente','') <> '', coalesce(p_resp->>'doc_resp','') <> '',
            e.batisterio and coalesce(j->>'bat','') = 'true',
            case when e.batisterio and coalesce(j->>'bat','') = 'true' and (j->>'ordenanca') in ('Batismo','Iniciatória','Investidura','Selamento') then j->>'ordenanca' else '' end, v_car, case when v_first then v_vg else 0 end,
            case when e.camiseta and btrim(coalesce(j->>'camiseta','')) = any (select btrim(t) from unnest(string_to_array(e.tamanhos, ',')) t) then btrim(j->>'camiseta') else '' end)
    returning id into v_id;
    insert into public.inscricoes_sens(inscricao_id, dados, foto, doc_frente, doc_verso, doc_resp)
    values (v_id, jsonb_build_object('resp1', r1, 'resp2', coalesce(p_resp->'r2','{}'::jsonb), 'jovem', (j - 'foto' - 'doc_frente' - 'doc_verso'),
              'aut', p_aut || jsonb_build_object('em', now())),
            nullif(j->>'foto',''), nullif(j->>'doc_frente',''), nullif(j->>'doc_verso',''),
            case when v_first then nullif(p_resp->>'doc_resp','') end);
    v_first := false; n := n + 1;
  end loop;
  return n;
end $$;

revoke all on function public.inscricao_info(text) from public;
revoke all on function public.inscricao_enviar(text,jsonb,jsonb,jsonb,jsonb) from public;
grant execute on function public.inscricao_info(text) to anon, authenticated;
grant execute on function public.inscricao_enviar(text,jsonb,jsonb,jsonb,jsonb) to anon, authenticated;
