-- FERRAMENTAS DA ALA — Inscrição para Conferência e Atividades Externas de Jovens
-- Rode UMA vez: Supabase > SQL Editor > New query > colar tudo > Run.
-- Rode DEPOIS de jovens.sql e de "comunicacao so bispado.sql". Pode rodar de novo sem problema.
-- Privacidade: a liderança de Jovens vê só a lista e o checklist; documentos, fotos, endereços e
-- dados de saúde ficam numa tabela que SÓ o Bispado lê.

create table if not exists public.eventos_externos (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  token text not null unique check (char_length(token) >= 16),
  ativo boolean not null default true,
  tipo text not null default 'Atividade externa',
  nome text not null check (char_length(nome) between 2 and 120),
  inicio date, fim date,
  local text not null default '', cidade_uf text not null default '',
  valor text not null default '', prazo date,
  detalhes text not null default '' check (char_length(detalhes) <= 3000),
  adulto_resp text not null default '', adulto_tel text not null default '',
  lideres jsonb not null default '[]'::jsonb,   -- líderes responsáveis: [{nome, tel}] (opcional)
  cartaz text check (cartaz is null or char_length(cartaz) <= 900000)
);
alter table public.eventos_externos add column if not exists lideres jsonb not null default '[]'::jsonb;
alter table public.eventos_externos add column if not exists onibus boolean not null default false;      -- tem ônibus alugado?
alter table public.eventos_externos add column if not exists carona boolean not null default true;       -- usa caronas / carro próprio?
alter table public.eventos_externos add column if not exists batisterio boolean not null default false;  -- tem Batistério?
alter table public.eventos_externos add column if not exists vagas_bat int not null default 15 check (vagas_bat between 0 and 500);
alter table public.eventos_externos add column if not exists saida time;       -- saída da capela
alter table public.eventos_externos add column if not exists retorno time;     -- retorno (estimado)
alter table public.eventos_externos add column if not exists sessao time;      -- horário da sessão
alter table public.eventos_externos add column if not exists limite_insc int check (limite_insc is null or limite_insc between 1 and 5000);  -- null = sem limite
alter table public.eventos_externos alter column vagas_bat drop not null;      -- null = sem limite de vagas no Batistério
alter table public.eventos_externos add column if not exists link_agenda text not null default '' check (char_length(link_agenda) <= 300);  -- site do agendamento (ordenanças além do Batismo)
alter table public.eventos_externos add column if not exists camiseta boolean not null default false;     -- pede o tamanho da camiseta no link?
alter table public.eventos_externos add column if not exists tamanhos text not null default '' check (char_length(tamanhos) <= 200);  -- separados por vírgula
alter table public.eventos_externos add column if not exists tabela_img text check (tabela_img is null or char_length(tabela_img) <= 900000);  -- imagem da tabela de medidas
alter table public.eventos_externos add column if not exists idade_min int check (idade_min is null or idade_min between 1 and 99);  -- idade que completa no ano do evento; null = sem restrição
alter table public.eventos_externos add column if not exists idade_max int check (idade_max is null or idade_max between 1 and 99);
alter table public.eventos_externos enable row level security;
drop policy if exists ee_all on public.eventos_externos;
create policy ee_all on public.eventos_externos for all to authenticated
  using (public.pode_acessar('jovens')) with check (public.pode_acessar('jovens'));
revoke all on public.eventos_externos from anon;
grant select, insert, update, delete on public.eventos_externos to authenticated;

-- Dados que a liderança de Jovens pode ver (checklist)
create table if not exists public.inscricoes (
  id bigint generated always as identity primary key,
  evento_id uuid not null references public.eventos_externos(id) on delete cascade,
  enviado_em timestamptz not null default now(),
  nome text not null check (char_length(nome) between 2 and 100),
  nascimento date, sexo text not null default '',
  resp_nome text not null default '', resp_tel text not null default '',
  aut_ok boolean not null default false, img_ok boolean not null default false,
  tem_med boolean not null default false, tem_doc boolean not null default false, tem_docresp boolean not null default false,
  ctrl jsonb not null default '{}'::jsonb   -- marcado pelos líderes: mae, pai, pago ('ok','nok','na')
);
alter table public.inscricoes add column if not exists bat boolean not null default false;                  -- quer participar do Batistério
alter table public.inscricoes add column if not exists ordenanca text not null default '';                -- Batismo | Iniciatória | Investidura | Selamento
alter table public.inscricoes add column if not exists carona text not null default '';                   -- onibus | preciso | proprio | oferece
alter table public.inscricoes add column if not exists carona_vagas int not null default 0 check (carona_vagas between 0 and 20);
alter table public.inscricoes add column if not exists camiseta text not null default '' check (char_length(camiseta) <= 12);  -- tamanho escolhido
create index if not exists inscricoes_evento on public.inscricoes(evento_id);
alter table public.inscricoes enable row level security;
drop policy if exists insc_all on public.inscricoes;
create policy insc_all on public.inscricoes for all to authenticated
  using (public.pode_acessar('jovens')) with check (public.pode_acessar('jovens'));
revoke all on public.inscricoes from anon;
grant select, update, delete on public.inscricoes to authenticated;

-- Dados sensíveis: SÓ Bispado
create table if not exists public.inscricoes_sens (
  inscricao_id bigint primary key references public.inscricoes(id) on delete cascade,
  dados jsonb not null default '{}'::jsonb,
  foto text, doc_frente text, doc_verso text, doc_resp text
);
alter table public.inscricoes_sens add column if not exists doc_resp2 text;  -- foto do documento do responsável 2
alter table public.inscricoes_sens enable row level security;
drop policy if exists sens_ver on public.inscricoes_sens;
create policy sens_ver on public.inscricoes_sens for select to authenticated using (public.meu_papel() = 'bispado');
drop policy if exists sens_del on public.inscricoes_sens;
create policy sens_del on public.inscricoes_sens for delete to authenticated using (public.meu_papel() = 'bispado');
revoke all on public.inscricoes_sens from anon;
grant select, delete on public.inscricoes_sens to authenticated;

-- Faixa etária: recusa quem completa, no ano do evento, idade fora do limite (só em inscrições novas)
create or replace function public.inscricao_confere_idade() returns trigger
language plpgsql security definer set search_path = public as $$
declare e record; v_idade int;
begin
  select inicio, idade_min, idade_max into e from public.eventos_externos where id = new.evento_id;
  if e.idade_min is null and e.idade_max is null then return new; end if;
  v_idade := extract(year from coalesce(e.inicio, current_date))::int - extract(year from new.nascimento)::int;
  if v_idade is null or v_idade < coalesce(e.idade_min, 0) or v_idade > coalesce(e.idade_max, 200) then raise exception 'fora da faixa etária'; end if;
  return new;
end $$;
revoke all on function public.inscricao_confere_idade() from public;
drop trigger if exists inscricao_idade on public.inscricoes;
create trigger inscricao_idade before insert on public.inscricoes for each row execute function public.inscricao_confere_idade();

-- Funções públicas (o formulário usa estas; o link do evento precisa estar ativo)
create or replace function public.inscricao_info(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare e record; v_ala text;
begin
  select * into e from public.eventos_externos where token = p_token and ativo;
  if not found then return json_build_object('ok', false); end if;
  select valor into v_ala from public.config_ala where chave = 'ala';
  return json_build_object('ok', true, 'ala', coalesce(v_ala,''), 'tipo', e.tipo, 'nome', e.nome, 'inicio', e.inicio, 'fim', e.fim,
    'local', e.local, 'cidade_uf', e.cidade_uf, 'valor', e.valor, 'prazo', e.prazo, 'detalhes', e.detalhes,
    'adulto_resp', e.adulto_resp, 'adulto_tel', e.adulto_tel, 'lideres', e.lideres, 'cartaz', e.cartaz,
    'saida', e.saida, 'retorno', e.retorno, 'sessao', e.sessao, 'limite_insc', e.limite_insc,
    'lotado', (e.limite_insc is not null and (select count(*) from public.inscricoes i where i.evento_id = e.id) >= e.limite_insc),
    'link_agenda', e.link_agenda, 'onibus', e.onibus, 'carona', e.carona, 'batisterio', e.batisterio, 'vagas_bat', e.vagas_bat,
    'camiseta', e.camiseta, 'tamanhos', e.tamanhos, 'tabela_img', e.tabela_img, 'idade_min', e.idade_min, 'idade_max', e.idade_max, 'resp2_doc', true);
end $$;

drop function if exists public.inscricao_enviar(text,jsonb,jsonb,jsonb);
create or replace function public.inscricao_enviar(p_token text, p_resp jsonb, p_jovens jsonb, p_aut jsonb, p_extra jsonb default '{}'::jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare e record; j jsonb; v_id bigint; n int := 0; v_first boolean := true; v_car text := left(coalesce(p_extra->>'carona',''),12); v_vg int := 0; r1 jsonb := coalesce(p_resp->'r1','{}'::jsonb);
begin
  select * into e from public.eventos_externos where token = p_token and ativo;
  if not found then raise exception 'link inválido'; end if;
  if (select count(*) from public.inscricoes where enviado_em > now() - interval '1 hour') > 200 then raise exception 'muitos envios, tente mais tarde'; end if;
  if jsonb_typeof(p_jovens) <> 'array' or jsonb_array_length(p_jovens) not between 1 and 8 then raise exception 'dados inválidos'; end if;
  if coalesce(p_aut->>'medico','') <> 'true' or coalesce(p_aut->>'viagem','') <> 'true' or coalesce(p_aut->>'hospedagem','') <> 'true'
     or char_length(btrim(coalesce(p_aut->>'assinante',''))) < 3 then raise exception 'autorizações incompletas'; end if;
  if e.limite_insc is not null and (select count(*) from public.inscricoes where evento_id = e.id) + jsonb_array_length(p_jovens) > e.limite_insc then raise exception 'inscrições esgotadas'; end if;
  if v_car not in ('','onibus','preciso','proprio','oferece') then raise exception 'dados inválidos'; end if;
  if v_car = 'oferece' and coalesce(p_extra->>'vagas','') ~ '^\d{1,2}$' then v_vg := least((p_extra->>'vagas')::int, 20); end if;
  for j in select * from jsonb_array_elements(p_jovens) loop
    if char_length(coalesce(j->>'foto','')) > 450000 or char_length(coalesce(j->>'doc_frente','')) > 450000
       or char_length(coalesce(j->>'doc_verso','')) > 450000 or char_length(coalesce(p_resp->>'doc_resp','')) > 450000
       or char_length(coalesce(p_resp->>'doc_resp2','')) > 450000 then raise exception 'imagem grande demais'; end if;
    insert into public.inscricoes(evento_id, nome, nascimento, sexo, resp_nome, resp_tel, aut_ok, img_ok, tem_med, tem_doc, tem_docresp, bat, ordenanca, carona, carona_vagas, camiseta)
    values (e.id, left(btrim(coalesce(j->>'nome','')),100),
            case when coalesce(j->>'nascimento','') ~ '^\d{4}-\d{2}-\d{2}$' then (j->>'nascimento')::date end,
            left(coalesce(j->>'sexo',''),20), left(coalesce(r1->>'nome',''),100), left(coalesce(r1->>'telefone',''),30),
            true, coalesce(p_aut->>'imagem','') = 'true',
            coalesce(j->'medico','null'::jsonb) <> 'null'::jsonb,
            coalesce(j->>'doc_frente','') <> '', coalesce(p_resp->>'doc_resp','') <> '',
            e.batisterio and coalesce(j->>'bat','') = 'true',
            case when e.batisterio and coalesce(j->>'bat','') = 'true' and (j->>'ordenanca') in ('Batismo','Iniciatória','Investidura','Selamento') then j->>'ordenanca' else '' end, v_car, case when v_first then v_vg else 0 end,
            case when e.camiseta and btrim(coalesce(j->>'camiseta','')) = any (select btrim(t) from unnest(string_to_array(e.tamanhos, ',')) t) then btrim(j->>'camiseta') else '' end)
    returning id into v_id;
    insert into public.inscricoes_sens(inscricao_id, dados, foto, doc_frente, doc_verso, doc_resp, doc_resp2)
    values (v_id, jsonb_build_object('resp1', r1, 'resp2', coalesce(p_resp->'r2','{}'::jsonb), 'jovem', (j - 'foto' - 'doc_frente' - 'doc_verso'),
              'aut', p_aut || jsonb_build_object('em', now())),
            nullif(j->>'foto',''), nullif(j->>'doc_frente',''), nullif(j->>'doc_verso',''),
            case when v_first then nullif(p_resp->>'doc_resp','') end, case when v_first then nullif(p_resp->>'doc_resp2','') end);
    v_first := false; n := n + 1;
  end loop;
  return n;
end $$;

revoke all on function public.inscricao_info(text) from public;
revoke all on function public.inscricao_enviar(text,jsonb,jsonb,jsonb,jsonb) from public;
grant execute on function public.inscricao_info(text) to anon, authenticated;
grant execute on function public.inscricao_enviar(text,jsonb,jsonb,jsonb,jsonb) to anon, authenticated;
