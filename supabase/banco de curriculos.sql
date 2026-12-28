-- FERRAMENTAS DA ALA — "Banco de Currículos" (dentro do menu Autossuficiência)
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run.
-- Rode DEPOIS de "curriculos.sql". Pode rodar de novo sem problema.
-- Acrescenta a situação de cada pessoa e as anotações do Bispado. O aceite do membro para aparecer
-- no banco de indicações fica dentro do próprio currículo (campo "banco").
-- Só o Bispado vê a lista e altera situação e anotações.

alter table public.curriculos add column if not exists situacao text not null default 'procurando';
alter table public.curriculos add column if not exists obs text not null default '';
alter table public.curriculos drop constraint if exists curriculos_situacao_check;
alter table public.curriculos add constraint curriculos_situacao_check check (situacao in ('procurando','empregado','indicado'));
alter table public.curriculos drop constraint if exists curriculos_obs_check;
alter table public.curriculos add constraint curriculos_obs_check check (char_length(obs) <= 1000);

drop policy if exists cv_upd on public.curriculos;
create policy cv_upd on public.curriculos for update to authenticated using (public.meu_papel() = 'bispado') with check (public.meu_papel() = 'bispado');
grant update (situacao, obs) on public.curriculos to authenticated;
