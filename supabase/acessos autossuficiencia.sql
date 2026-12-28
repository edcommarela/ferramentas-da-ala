-- FERRAMENTAS DA ALA — liberar "Autossuficiência" por pessoa (tela Acessos)
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run.
-- Rode DEPOIS de "acessos pessoais.sql", "mentores.sql", "curriculos.sql", "plano autossuficiencia.sql",
-- "concluintes e fundo perpetuo.sql" e "banco de curriculos.sql". Pode rodar de novo sem problema.
-- O que faz: as tabelas de Autossuficiência deixam de ser "só Bispado" e passam a valer para quem
-- o Bispado marcar em Acessos, na coluna Autossuficiência. O Bispado continua acessando tudo.
-- Comunicação continua só do Bispado.

do $$
declare r record; v_q text; v_w text; v_def text;
  pat text := '(public\.)?meu_papel\(\) = ''bispado''(::text)?';
  rep text := 'public.pode_acessar(''mentores'')';
begin
  for r in select * from pg_policies where schemaname = 'public'
      and tablename in ('mentores','pedidos_mentoria','pedidos_sens','candidaturas','conexoes','curriculos',
                        'autossuf_concluintes','fpe_solicitantes','fpe_config','planos_autossuf')
      and (coalesce(qual,'') ~ pat or coalesce(with_check,'') ~ pat) loop
    v_q := regexp_replace(r.qual, pat, rep, 'g');
    v_w := regexp_replace(r.with_check, pat, rep, 'g');
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
    execute format('create policy %I on %I.%I as %s for %s to %s%s%s', r.policyname, r.schemaname, r.tablename,
      r.permissive, r.cmd, array_to_string(r.roles, ', '),
      case when v_q is not null then ' using (' || v_q || ')' else '' end,
      case when v_w is not null then ' with check (' || v_w || ')' else '' end);
  end loop;

  -- aprovar mentor também passa a valer para quem tem Autossuficiência
  select pg_get_functiondef('public.bispado_aprovar(bigint)'::regprocedure) into v_def;
  if v_def like '%meu_papel() <> ''bispado''%' then
    execute replace(v_def, 'public.meu_papel() <> ''bispado''', 'not public.pode_acessar(''mentores'')');
  end if;
end $$;

-- A lista de acessos por pessoa aceita "mentores":
alter table public.acessos_pessoa drop constraint if exists acessos_pessoa_app_check;
alter table public.acessos_pessoa add constraint acessos_pessoa_app_check
  check (app in ('lembre','reuniao','planejamento','comunicacao','jovens','mentores'));
