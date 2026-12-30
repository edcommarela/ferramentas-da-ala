-- FERRAMENTAS DA ALA — Plano de Autossuficiência: envio, revisão e aprovação pelo líder
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run. Rode DEPOIS de "plano autossuficiencia.sql".
-- Pode rodar de novo sem problema.
-- O que muda: pelo link, o membro NÃO consegue mudar os campos do líder (início, término, trabalho designado,
-- datas do compromisso, data da reunião, aprovação). Depois de aprovado, o plano não aceita mais alteração pelo link.

create or replace function public.plano_salvar(p_token text, p_nome text, p_dados jsonb, p_por text, p_versao timestamptz) returns json
language plpgsql security definer set search_path = public as $$
declare r public.planos_autossuf; v_novo timestamptz := clock_timestamp(); v_lider boolean := false;
        v_dados jsonb; v_old text; v_in text; v_st text;
begin
  if char_length(coalesce(p_token,'')) < 16 then raise exception 'link inválido'; end if;
  select * into r from public.planos_autossuf where token = p_token for update;
  if not found then raise exception 'link inválido'; end if;
  if p_por not in ('membro','bispado') then raise exception 'origem inválida'; end if;
  if p_por = 'bispado' then
    if public.meu_papel() is distinct from 'bispado' then raise exception 'origem inválida'; end if;
    v_lider := true;
  end if;
  if char_length(btrim(coalesce(p_nome,''))) < 1 then raise exception 'informe o nome'; end if;
  if p_dados is null or jsonb_typeof(p_dados) <> 'object' or octet_length(p_dados::text) > 30000 then raise exception 'dados inválidos'; end if;
  if p_versao is not null and r.atualizado_em > p_versao + interval '1 millisecond' then
    return json_build_object('ok', false, 'conflito', true, 'atualizado_em', r.atualizado_em, 'atualizado_por', r.atualizado_por);
  end if;
  v_dados := p_dados;
  if not v_lider then
    v_old := coalesce(r.dados->>'status', 'rascunho');
    if v_old = 'aprovado' then
      return json_build_object('ok', false, 'travado', true);
    end if;
    v_in := p_dados->>'status';
    v_st := case when v_in = 'enviado' then 'enviado'
                 when v_old in ('enviado','devolvido') then v_old
                 else 'rascunho' end;
    v_dados := (v_dados - 'aprovadoEm' - 'reuniao' - 'ini' - 'ter' - 'designado' - 'ajudas' - 'dataM' - 'dataC' - 'enviadoEm' - 'status')
      || jsonb_build_object(
           'status', v_st,
           'ini', coalesce(r.dados->'ini', '""'::jsonb),
           'ter', coalesce(r.dados->'ter', '""'::jsonb),
           'designado', coalesce(r.dados->'designado', '""'::jsonb),
           'ajudas', coalesce(r.dados->'ajudas', '[]'::jsonb),
           'dataM', coalesce(r.dados->'dataM', '""'::jsonb),
           'dataC', coalesce(r.dados->'dataC', '""'::jsonb),
           'reuniao', coalesce(r.dados->'reuniao', '""'::jsonb));
    if v_st = 'enviado' then
      v_dados := v_dados || jsonb_build_object('enviadoEm',
        case when v_old = 'enviado' and r.dados ? 'enviadoEm' then r.dados->'enviadoEm' else to_jsonb(to_char(v_novo at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS"Z"')) end);
    end if;
  end if;
  update public.planos_autossuf set nome = left(btrim(p_nome),100), dados = v_dados, atualizado_em = v_novo, atualizado_por = p_por where id = r.id;
  return json_build_object('ok', true, 'atualizado_em', v_novo);
end $$;
grant execute on function public.plano_salvar(text,text,jsonb,text,timestamptz) to anon, authenticated;
