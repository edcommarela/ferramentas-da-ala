-- FERRAMENTAS DA ALA — Concluintes e Fundo Perpétuo numa ferramenta só
-- Rode UMA vez no Supabase (Nova query > colar tudo > Run), DEPOIS de "concluintes dos cursos.sql".
-- Pode rodar de novo sem problema: ninguém é duplicado.
-- A lista passa a ser uma só (autossuf_concluintes): cada pessoa tem o curso concluído, a documentação do FPE
-- (encaminhada ou não) e se já usa o FPE. A tabela antiga fpe_solicitantes não é apagada (fica de backup).

alter table public.autossuf_concluintes add column if not exists tel text not null default '' check (char_length(tel) <= 30);
alter table public.autossuf_concluintes add column if not exists origem text not null default 'lista' check (origem in ('link','lista'));
alter table public.autossuf_concluintes add column if not exists docs_gerados_em timestamptz;
alter table public.autossuf_concluintes add column if not exists encaminhado boolean not null default false;
alter table public.autossuf_concluintes add column if not exists encaminhado_em date;

-- Traz o que já existia no Fundo Perpétuo: quem já está na lista só recebe os dados; quem não está entra.
do $$ begin
  if to_regclass('public.fpe_solicitantes') is not null then
    update public.autossuf_concluintes c
       set encaminhado = c.encaminhado or f.encaminhado,
           encaminhado_em = coalesce(c.encaminhado_em, f.encaminhado_em),
           tel = case when c.tel = '' then f.tel else c.tel end,
           docs_gerados_em = coalesce(c.docs_gerados_em, f.docs_gerados_em)
      from public.fpe_solicitantes f
     where lower(c.nome) = lower(f.nome);
    insert into public.autossuf_concluintes (nome, curso, concluido_em, unidade, tel, origem, docs_gerados_em, encaminhado, encaminhado_em)
    select f.nome, coalesce(f.curso,''), f.concluido_em, 'Ala Sapucaia do Sul', f.tel, f.origem, f.docs_gerados_em, f.encaminhado, f.encaminhado_em
      from public.fpe_solicitantes f
     where char_length(f.nome) >= 3
       and not exists (select 1 from public.autossuf_concluintes c where lower(c.nome) = lower(f.nome))
    on conflict do nothing;
  end if;
end $$;

-- O link dos membros (página pública das cartas) agora grava na lista única
create or replace function public.fpe_enviar(p_nome text, p_tel text, p_consent boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_nome text := regexp_replace(btrim(coalesce(p_nome,'')), '\s+', ' ', 'g');
begin
  if coalesce(p_consent, false) is not true then raise exception 'é preciso autorizar'; end if;
  if char_length(v_nome) < 5 or position(' ' in v_nome) = 0 then raise exception 'informe o nome completo'; end if;
  if (select count(*) from public.autossuf_concluintes where origem = 'link' and criado_em > now() - interval '1 hour') > 60 then raise exception 'muitos envios, tente mais tarde'; end if;
  if exists (select 1 from public.autossuf_concluintes where lower(nome) = lower(v_nome)) then
    update public.autossuf_concluintes set docs_gerados_em = now(),
           tel = case when btrim(coalesce(p_tel,'')) <> '' then left(btrim(p_tel),30) else tel end
     where lower(nome) = lower(v_nome);
  else
    insert into public.autossuf_concluintes(nome, curso, unidade, tel, origem, docs_gerados_em)
    values (left(v_nome,120), '', 'Ala Sapucaia do Sul', left(btrim(coalesce(p_tel,'')),30), 'link', now());
  end if;
end $$;
grant execute on function public.fpe_enviar(text,text,boolean) to anon, authenticated;
