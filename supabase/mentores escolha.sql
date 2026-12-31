-- FERRAMENTAS DA ALA — Banco de Mentores: o candidato escolhe o mentor
-- Rode no SQL Editor do Supabase, DEPOIS de "mentores.sql" e "mentores qualificacao.sql". Pode rodar mais de uma vez.
-- Fluxo: o candidato vê a lista de mentores que autorizaram aparecer (com qualificação e contato), escolhe um e envia o pedido.
-- O mentor vê o pedido no link pessoal e aceita ou recusa. Ao aceitar, a conexão nasce na hora (o Bispado acompanha).

alter table public.candidaturas add column if not exists origem text not null default 'mentor' check (origem in ('mentor','candidato'));

-- Lista pública de mentores disponíveis (só aprovados que autorizaram e com vaga livre)
create or replace function public.mentores_publicos() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  return coalesce((select json_agg(json_build_object('id', m.id, 'nome', m.nome, 'ala', m.ala, 'estaca', m.estaca, 'areas', m.areas,
            'vagas_livres', m.vagas - (select count(*) from public.conexoes x where x.mentor_id = m.id and x.status = 'ativa'),
            'profissao', m.profissao, 'escolaridade', m.escolaridade, 'experiencia', m.experiencia, 'titulos', m.titulos, 'obs', m.obs,
            'tel', m.tel, 'email', m.email) order by m.nome)
          from public.mentores m
          where m.aprovado and m.divulgar and m.vagas > (select count(*) from public.conexoes x where x.mentor_id = m.id and x.status = 'ativa')), '[]'::json);
end $$;
revoke all on function public.mentores_publicos() from public;
grant execute on function public.mentores_publicos() to anon, authenticated;

-- O candidato escolhe um mentor e envia o pedido
create or replace function public.mentoria_escolher(p_mentor uuid, p_nome text, p_ala text, p_estaca text, p_area text, p_resumo text, p_detalhes text, p_tel text, p_email text, p_consent boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_id uuid; m record;
begin
  if coalesce(p_consent, false) is not true then raise exception 'é preciso autorizar'; end if;
  select * into m from public.mentores where id = p_mentor and aprovado and divulgar;
  if not found then raise exception 'mentor indisponível'; end if;
  if m.vagas <= (select count(*) from public.conexoes x where x.mentor_id = m.id and x.status = 'ativa') then raise exception 'mentor sem vagas'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 2 or char_length(btrim(coalesce(p_resumo,''))) < 5 then raise exception 'dados incompletos'; end if;
  if char_length(btrim(coalesce(p_tel,''))) < 8 then raise exception 'informe um telefone'; end if;
  if char_length(btrim(coalesce(p_ala,''))) < 2 or char_length(btrim(coalesce(p_estaca,''))) < 2 then raise exception 'informe a ala e a estaca'; end if;
  if btrim(coalesce(p_email,'')) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'informe um e-mail válido'; end if;
  if p_area not in ('Emprego','Estudos') or not (p_area = any(m.areas)) then raise exception 'área inválida'; end if;
  if (select count(*) from public.pedidos_mentoria where criado_em > now() - interval '1 hour') > 60 then raise exception 'muitos envios, tente mais tarde'; end if;
  insert into public.pedidos_mentoria(nome, ala, estaca, area, resumo) values (left(btrim(p_nome),100), left(btrim(p_ala),100), left(btrim(p_estaca),100), p_area, left(btrim(p_resumo),300)) returning id into v_id;
  insert into public.pedidos_sens(pedido_id, detalhes, tel, email) values (v_id, left(coalesce(p_detalhes,''),2000), left(btrim(p_tel),30), left(btrim(p_email),120));
  insert into public.candidaturas(pedido_id, mentor_id, origem) values (v_id, m.id, 'candidato');
end $$;
revoke all on function public.mentoria_escolher(uuid,text,text,text,text,text,text,text,text,boolean) from public;
grant execute on function public.mentoria_escolher(uuid,text,text,text,text,text,text,text,text,boolean) to anon, authenticated;

-- Pedidos que escolheram este mentor (com o contato que o candidato autorizou)
create or replace function public.mentor_recebidos(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare m record;
begin
  select * into m from public.mentores where token = p_token and aprovado;
  if not found then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id', c.id, 'nome', p.nome, 'ala', p.ala, 'estaca', p.estaca, 'area', p.area, 'resumo', p.resumo, 'criado_em', c.criado_em,
            'tel', coalesce(s.tel,''), 'email', coalesce(s.email,'')) order by c.criado_em)
          from public.candidaturas c join public.pedidos_mentoria p on p.id = c.pedido_id left join public.pedidos_sens s on s.pedido_id = p.id
          where c.mentor_id = m.id and c.origem = 'candidato' and c.status = 'pendente'), '[]'::json);
end $$;
revoke all on function public.mentor_recebidos(text) from public;
grant execute on function public.mentor_recebidos(text) to anon, authenticated;

-- O mentor aceita: a conexão nasce na hora
create or replace function public.mentor_aceitar(p_token text, p_candidatura bigint) returns void
language plpgsql security definer set search_path = public as $$
declare m record; c record; n int;
begin
  select * into m from public.mentores where token = p_token and aprovado;
  if not found then raise exception 'mentor não aprovado'; end if;
  select * into c from public.candidaturas where id = p_candidatura and mentor_id = m.id and origem = 'candidato' and status = 'pendente';
  if not found then raise exception 'pedido não encontrado'; end if;
  select count(*) into n from public.conexoes where mentor_id = m.id and status = 'ativa';
  if n >= m.vagas then raise exception 'você já está com todas as vagas ocupadas'; end if;
  insert into public.conexoes(pedido_id, mentor_id) values (c.pedido_id, m.id) on conflict (pedido_id, mentor_id) do update set status = 'ativa';
  update public.candidaturas set status = 'aprovada' where id = c.id;
  update public.candidaturas set status = 'recusada' where pedido_id = c.pedido_id and id <> c.id and status = 'pendente';
  update public.pedidos_mentoria set status = 'ativo' where id = c.pedido_id;
end $$;
revoke all on function public.mentor_aceitar(text,bigint) from public;
grant execute on function public.mentor_aceitar(text,bigint) to anon, authenticated;

-- O mentor recusa: o Bispado continua vendo o pedido aberto e pode indicar outro mentor
create or replace function public.mentor_recusar(p_token text, p_candidatura bigint) returns void
language plpgsql security definer set search_path = public as $$
declare m record;
begin
  select * into m from public.mentores where token = p_token and aprovado;
  if not found then raise exception 'mentor não aprovado'; end if;
  update public.candidaturas set status = 'recusada' where id = p_candidatura and mentor_id = m.id and origem = 'candidato' and status = 'pendente';
end $$;
revoke all on function public.mentor_recusar(text,bigint) from public;
grant execute on function public.mentor_recusar(text,bigint) to anon, authenticated;

-- O mentor liga ou desliga a própria aparição na lista pública
create or replace function public.mentor_divulgar(p_token text, p_sim boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.mentores set divulgar = coalesce(p_sim,false) where token = p_token and aprovado;
end $$;
revoke all on function public.mentor_divulgar(text,boolean) from public;
grant execute on function public.mentor_divulgar(text,boolean) to anon, authenticated;
