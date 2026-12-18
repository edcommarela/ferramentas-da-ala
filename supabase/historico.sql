-- Histórico de versões dos dados (para desfazer edições). Rode uma vez no SQL Editor.
create table if not exists public.dados_historico (
  id bigserial primary key,
  app text not null,
  versao bigint not null,
  dados jsonb not null,
  criado_em timestamptz not null default now(),
  criado_por uuid
);
create index if not exists dados_historico_app_idx on public.dados_historico (app, criado_em desc);

-- Guarda a versão anterior a cada alteração (no máximo 1 a cada 5 min por ferramenta; mantém as 40 últimas)
create or replace function public.guardar_historico() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.dados is distinct from new.dados then
    if not exists (select 1 from public.dados_historico h where h.app = old.app and h.criado_em > now() - interval '5 minutes') then
      insert into public.dados_historico (app, versao, dados, criado_por) values (old.app, old.versao, old.dados, old.atualizado_por);
      delete from public.dados_historico where app = old.app and id not in
        (select id from public.dados_historico where app = old.app order by criado_em desc limit 40);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists trg_guardar_historico on public.dados_app;
create trigger trg_guardar_historico before update on public.dados_app
  for each row execute function public.guardar_historico();

-- Só o Bispado lê o histórico (a restauração é feita pelo app, com o Bispado logado)
alter table public.dados_historico enable row level security;
drop policy if exists hist_ver on public.dados_historico;
create policy hist_ver on public.dados_historico for select to authenticated using (public.meu_papel() = 'bispado');
grant select on public.dados_historico to authenticated;
revoke all on public.dados_historico from anon;
