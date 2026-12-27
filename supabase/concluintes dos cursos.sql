-- FERRAMENTAS DA ALA — Concluintes dos Cursos de Autossuficiência (banco compartilhado do Bispado)
-- Rode UMA vez no Supabase. Pode rodar de novo sem problema: ninguém é duplicado.
-- Só o Bispado vê e altera. Exige a função public.meu_papel() (já criada nos SQLs anteriores).

create table if not exists public.autossuf_concluintes (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  nome text not null check (char_length(nome) between 3 and 120),
  curso text not null default '' check (char_length(curso) <= 150),
  concluido_em date,
  facilitador text not null default '' check (char_length(facilitador) <= 120),
  unidade text not null default '' check (char_length(unidade) <= 120),
  usa_fpe boolean not null default false,
  curso_fpe text not null default '' check (char_length(curso_fpe) <= 120),
  obs text not null default '' check (char_length(obs) <= 500)
);
alter table public.autossuf_concluintes add column if not exists usa_fpe boolean not null default false;
alter table public.autossuf_concluintes add column if not exists curso_fpe text not null default '' check (char_length(curso_fpe) <= 120);
create unique index if not exists autossuf_conc_unico on public.autossuf_concluintes (lower(nome), lower(curso));
alter table public.autossuf_concluintes enable row level security;
drop policy if exists conc_ver on public.autossuf_concluintes;
create policy conc_ver on public.autossuf_concluintes for select to authenticated using (public.meu_papel() = 'bispado');
drop policy if exists conc_ins on public.autossuf_concluintes;
create policy conc_ins on public.autossuf_concluintes for insert to authenticated with check (public.meu_papel() = 'bispado');
drop policy if exists conc_upd on public.autossuf_concluintes;
create policy conc_upd on public.autossuf_concluintes for update to authenticated using (public.meu_papel() = 'bispado') with check (public.meu_papel() = 'bispado');
drop policy if exists conc_del on public.autossuf_concluintes;
create policy conc_del on public.autossuf_concluintes for delete to authenticated using (public.meu_papel() = 'bispado');
revoke all on public.autossuf_concluintes from anon;
grant select, insert, update, delete on public.autossuf_concluintes to authenticated;

-- Primeiros concluintes (certificados de 26/07/2025)
insert into public.autossuf_concluintes (nome, curso, concluido_em, unidade)
select v.nome, 'Educação para um Emprego Melhor', date '2025-07-26', 'Ala Sapucaia do Sul'
from (values
  ('Alessandra Oliveira Hoch Damo'),
  ('Camila Mara Rocha de Abreu Longara da Silva'),
  ('Deiby Yeffri Jose Anaya Noguera'),
  ('Emily Nohemi Romero Crespo'),
  ('Ezequiel Daniele Commarela'),
  ('Fabio Longara da Silva'),
  ('Fernanda Leite Belmonte Quines da Silva'),
  ('Helen Sahiruby Sanchez Pinto'),
  ('Iago Abel Gomes Barckfeld'),
  ('Johan Alberto Sanchez Pinto'),
  ('Johan Manuel Cristancho Jaime'),
  ('Mahajuraa Olaha de Sanchez Salazar'),
  ('Maikel da Silva Damo'),
  ('Maria Jesus de Sanchez'),
  ('Pedro Jose Vasquez Romero'),
  ('Victor Alexander Crespo Carrera')
) as v(nome)
on conflict do nothing;

-- Membros acessando o FPE (slide "Fundo Perpétuo de Educação", 13 alunos) e o curso de cada um.
-- Quem já está no banco só ganha a marca do FPE; quem não está entra sem certificado informado.
update public.autossuf_concluintes c set usa_fpe = true, curso_fpe = v.curso
from (values
  ('Júlia Beatriz de Souza dos Santos','Fisioterapia'),
  ('Emily Nohemi Romero Crespo','Psicologia'),
  ('Victor Alexander Crespo Carrera','Soldagem'),
  ('Fernanda Leite Belmonte Quines da Silva','Nutrição'),
  ('Cristian Becker','Programação'),
  ('Andrieli Marques Daneinheimer','Biomedicina'),
  ('Vinícius Mufdi Lujan Santos','Administração'),
  ('Hilary Ashley Silva Pereira','Marketing'),
  ('Maikel da Silva Damo','Engenharia de Software'),
  ('Lizeth Alejandra Giambiaggi Alfaya','Nutrição'),
  ('Danielle Ferreira Royas Molina','Psicologia'),
  ('Anthony Cecílio Royas Molina','Psicologia'),
  ('Emilie Jaiane Girard Barckfeld','Gestão Financeira')
) as v(nome, curso)
where lower(c.nome) = lower(v.nome);

insert into public.autossuf_concluintes (nome, curso, unidade, usa_fpe, curso_fpe, obs)
select v.nome, '', 'Ala Sapucaia do Sul', true, v.curso, 'Constava no slide do FPE; certificado do curso ainda não enviado'
from (values
  ('Júlia Beatriz de Souza dos Santos','Fisioterapia'),
  ('Emily Nohemi Romero Crespo','Psicologia'),
  ('Victor Alexander Crespo Carrera','Soldagem'),
  ('Fernanda Leite Belmonte Quines da Silva','Nutrição'),
  ('Cristian Becker','Programação'),
  ('Andrieli Marques Daneinheimer','Biomedicina'),
  ('Vinícius Mufdi Lujan Santos','Administração'),
  ('Hilary Ashley Silva Pereira','Marketing'),
  ('Maikel da Silva Damo','Engenharia de Software'),
  ('Lizeth Alejandra Giambiaggi Alfaya','Nutrição'),
  ('Danielle Ferreira Royas Molina','Psicologia'),
  ('Anthony Cecílio Royas Molina','Psicologia'),
  ('Emilie Jaiane Girard Barckfeld','Gestão Financeira')
) as v(nome, curso)
where not exists (select 1 from public.autossuf_concluintes c where lower(c.nome) = lower(v.nome));
