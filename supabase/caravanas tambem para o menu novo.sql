-- Caravanas ao Templo agora ficam no menu "Sociedade de Socorro e Quórum de Élderes" (id interno: reuniao).
-- Quem receber esse menu em Acessos também precisa poder ler e mexer nos dados das Caravanas.
-- Nada é apagado: só soma a permissão do novo menu à do Planejamento. Pode rodar mais de uma vez.

do $$
declare t text; pol text; r record; def text;
begin
  -- 1) Tabelas: quem tem o menu novo também enxerga e edita (as regras antigas continuam valendo)
  drop policy if exists al_reuniao on public.atividade_links;
  create policy al_reuniao on public.atividade_links for all to authenticated
    using (public.pode_acessar('reuniao')) with check (public.pode_acessar('reuniao'));
  drop policy if exists ac_ver_reuniao on public.atividade_confirmacoes;
  create policy ac_ver_reuniao on public.atividade_confirmacoes for select to authenticated using (public.pode_acessar('reuniao'));
  drop policy if exists ac_del_reuniao on public.atividade_confirmacoes;
  create policy ac_del_reuniao on public.atividade_confirmacoes for delete to authenticated using (public.pode_acessar('reuniao'));
  drop policy if exists ac_upd_reuniao on public.atividade_confirmacoes;
  create policy ac_upd_reuniao on public.atividade_confirmacoes for update to authenticated
    using (public.pode_acessar('reuniao')) with check (public.pode_acessar('reuniao'));

  -- 2) Funções que conferem a permissão (adicionar, editar e chamar da espera)
  for r in select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('atividade_adicionar','atividade_editar','atividade_chamar') loop
    def := pg_get_functiondef(r.oid);
    if def like '%pode_acessar(''planejamento'')%' and def not like '%pode_acessar(''reuniao'')%' then
      execute replace(def, 'public.pode_acessar(''planejamento'')', '(public.pode_acessar(''planejamento'') or public.pode_acessar(''reuniao''))');
    end if;
  end loop;
end $$;
