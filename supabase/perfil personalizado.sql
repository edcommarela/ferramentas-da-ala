-- Perfil "Personalizado" (sem acesso a nada até o Bispado marcar em Acessos > Quem acessa o quê). Rode uma vez.
insert into public.papeis (id, nome, ordem, fixo)
  select 'personalizado', 'Personalizado', coalesce(max(ordem),0)+1, false from public.papeis
  on conflict (id) do nothing;
