-- Permite ao líder corrigir o nome e o telefone de uma família (Estoque) ou de um membro (Financeiro). O link continua o mesmo.
-- Rodar depois de "financas so bispado.sql". Rodar de novo é seguro.
create or replace function public.estoque_editar(p_id uuid, p_nome text, p_tel text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.pode_acessar('mentores') then raise exception 'sem permissão'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 2 then raise exception 'informe o nome'; end if;
  update public.estoques set nome = left(btrim(p_nome),100), tel = left(btrim(coalesce(p_tel,'')),30) where id = p_id;
end $$;

create or replace function public.financa_editar(p_id uuid, p_nome text, p_tel text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.meu_papel() is distinct from 'bispado' then raise exception 'sem permissão'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 2 then raise exception 'informe o nome'; end if;
  update public.financas_membros set nome = left(btrim(p_nome),100), tel = left(btrim(coalesce(p_tel,'')),30) where id = p_id;
end $$;

grant execute on function public.estoque_editar(uuid,text,text) to authenticated;
grant execute on function public.financa_editar(uuid,text,text) to authenticated;
