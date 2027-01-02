-- Planejamentos financeiros dos membros: só o Bispado vê a lista, cria links e apaga.
-- Rodar depois de "links individuais e perdi meu link.sql". Rodar de novo é seguro.
drop policy if exists fm_ver on public.financas_membros;
create policy fm_ver on public.financas_membros for select to authenticated using (public.meu_papel() = 'bispado');
drop policy if exists fm_del on public.financas_membros;
create policy fm_del on public.financas_membros for delete to authenticated using (public.meu_papel() = 'bispado');

create or replace function public.financa_criar(p_nome text, p_tel text) returns text
language plpgsql security definer set search_path = public as $$
declare v_ala text; v_tok text;
begin
  if public.meu_papel() is distinct from 'bispado' then raise exception 'sem permissão'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 2 then raise exception 'informe o nome'; end if;
  select valor into v_ala from public.config_ala where chave = 'ala';
  insert into public.financas_membros(nome, ala, tel) values (left(btrim(p_nome),100), left(coalesce(v_ala,''),100), left(btrim(coalesce(p_tel,'')),30))
  returning token into v_tok;
  return v_tok;
end $$;

create or replace function public.financa_link_enviado(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.meu_papel() is distinct from 'bispado' then raise exception 'sem permissão'; end if;
  update public.financas_membros set reenvio_em = null, reenvio_contato = '' where id = p_id;
end $$;
