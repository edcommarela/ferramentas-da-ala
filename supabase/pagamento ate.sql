-- FERRAMENTAS DA ALA — "Pagamento até" nas Inscrições para Conferência e Atividades Externas
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run. Pode rodar de novo sem problema.
-- Acrescenta o último dia para pagamento ao evento e à página pública do link.

alter table public.eventos_externos add column if not exists pag_ate date;

do $$
declare v_def text;
begin
  select pg_get_functiondef('public.inscricao_info(text)'::regprocedure) into v_def;
  if v_def not like '%pag_ate%' then
    execute replace(v_def, '''prazo'', e.prazo,', '''prazo'', e.prazo, ''pag_ate'', e.pag_ate,');
  end if;
end $$;

grant execute on function public.inscricao_info(text) to anon, authenticated;
