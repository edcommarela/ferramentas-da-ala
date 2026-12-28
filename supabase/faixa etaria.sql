-- FERRAMENTAS DA ALA — Inscrição para Conferência e Atividades Externas: faixa etária
-- Rode UMA vez, DEPOIS de "camiseta.sql": Supabase > SQL Editor > New query > colar tudo > Run. Pode rodar de novo.
-- Não altera as inscrições que já chegaram.

alter table public.eventos_externos add column if not exists idade_min int check (idade_min is null or idade_min between 1 and 99);  -- idade que completa no ano do evento; null = sem restrição
alter table public.eventos_externos add column if not exists idade_max int check (idade_max is null or idade_max between 1 and 99);

-- Faixa etária: recusa quem completa, no ano do evento, idade fora do limite (só em inscrições novas)
create or replace function public.inscricao_confere_idade() returns trigger
language plpgsql security definer set search_path = public as $$
declare e record; v_idade int;
begin
  select inicio, idade_min, idade_max into e from public.eventos_externos where id = new.evento_id;
  if e.idade_min is null and e.idade_max is null then return new; end if;
  v_idade := extract(year from coalesce(e.inicio, current_date))::int - extract(year from new.nascimento)::int;
  if v_idade is null or v_idade < coalesce(e.idade_min, 0) or v_idade > coalesce(e.idade_max, 200) then raise exception 'fora da faixa etária'; end if;
  return new;
end $$;
revoke all on function public.inscricao_confere_idade() from public;
drop trigger if exists inscricao_idade on public.inscricoes;
create trigger inscricao_idade before insert on public.inscricoes for each row execute function public.inscricao_confere_idade();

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
    'camiseta', e.camiseta, 'tamanhos', e.tamanhos, 'tabela_img', e.tabela_img, 'idade_min', e.idade_min, 'idade_max', e.idade_max);
end $$;
revoke all on function public.inscricao_info(text) from public;
grant execute on function public.inscricao_info(text) to anon, authenticated;

-- Eventos já criados: MiniConferência = 12 e 13 anos; FSY = 14 a 17 anos (o resultado mostra os eventos alterados)
update public.eventos_externos
   set idade_min = case when nome ~* 'mini[ -]*confer' then 12 else 14 end,
       idade_max = case when nome ~* 'mini[ -]*confer' then 13 else 17 end
 where nome ~* 'mini[ -]*confer' or tipo = 'FSY'
returning nome, inicio, idade_min, idade_max;
