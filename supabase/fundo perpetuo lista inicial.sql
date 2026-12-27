-- FERRAMENTAS DA ALA — Fundo Perpétuo: lista inicial (certificados do curso "Educação para um Emprego Melhor", 26/07/2025)
-- Rode UMA vez, DEPOIS de "fundo perpetuo.sql". Pode rodar de novo sem problema: ninguém é duplicado.
-- Também cria as colunas que guardam o curso e a data do certificado (usadas ao importar certificados em PDF).

alter table public.fpe_solicitantes add column if not exists curso text not null default '' check (char_length(curso) <= 150);
alter table public.fpe_solicitantes add column if not exists concluido_em date;

insert into public.fpe_solicitantes (nome, origem, encaminhado, curso, concluido_em)
select v.nome, 'lista', false, 'Educação para um Emprego Melhor', date '2025-07-26'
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
where not exists (select 1 from public.fpe_solicitantes s where lower(s.nome) = lower(v.nome));
