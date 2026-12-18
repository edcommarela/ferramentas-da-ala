-- Lembre de Mim só para o Bispado (dados pessoais). Rode uma vez no SQL Editor.
-- Depois, o Bispado libera por perfil em Acessos > Quem acessa o quê.
delete from public.permissoes where app = 'lembre' and papel <> 'bispado';
