// Ferramentas da Ala — cria o acesso de uma pessoa (só o Bispado pode chamar).
// Roda no Supabase (Edge Functions). A chave secreta fica aqui, nunca no site.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const resp = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return resp(405, { erro: 'Método não permitido.' });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // 1) Quem está chamando? Precisa estar logado.
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    if (!token) return resp(401, { erro: 'Entre no site para continuar.' });
    const admin = createClient(url, service, { auth: { persistSession: false } });
    const { data: quem, error: eAuth } = await createClient(url, anon, { auth: { persistSession: false } }).auth.getUser(token);
    if (eAuth || !quem?.user) return resp(401, { erro: 'Sessão inválida. Entre de novo.' });

    // 2) Só o Bispado (ativo) pode criar acessos.
    const { data: eu } = await admin.from('perfis').select('papel,ativo').eq('id', quem.user.id).maybeSingle();
    if (!eu || !eu.ativo || eu.papel !== 'bispado') return resp(403, { erro: 'Só o Bispado pode criar acessos.' });

    // 3) Valida os dados.
    const b = await req.json().catch(() => ({}));

    // Excluir um acesso de vez (não tem volta).
    if (b.acao === 'excluir') {
      const id = String(b.id || '');
      if (!/^[0-9a-f-]{36}$/i.test(id)) return resp(400, { erro: 'Pessoa inválida.' });
      if (id === quem.user.id) return resp(400, { erro: 'Você não pode excluir o seu próprio acesso.' });
      const { data: alvo } = await admin.from('perfis').select('papel,ativo').eq('id', id).maybeSingle();
      if (alvo?.papel === 'bispado' && alvo?.ativo) {
        const { count } = await admin.from('perfis').select('id', { count: 'exact', head: true }).eq('papel', 'bispado').eq('ativo', true);
        if ((count ?? 0) <= 1) return resp(400, { erro: 'Não é possível excluir o único Bispado ativo.' });
      }
      const { error: eDel } = await admin.auth.admin.deleteUser(id);
      if (eDel) return resp(500, { erro: 'Não foi possível excluir a conta.' });
      await admin.from('perfis').delete().eq('id', id);
      await admin.from('auditoria').insert({ usuario: quem.user.id, app: null, acao: 'excluiu acesso' });
      return resp(200, { ok: true });
    }
    const nome = String(b.nome || '').trim().slice(0, 80);
    const email = String(b.email || '').trim().toLowerCase();
    const papel = String(b.papel || '').trim();
    const senha = String(b.senha || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return resp(400, { erro: 'E-mail inválido.' });
    if (senha.length < 8 || senha.length > 72) return resp(400, { erro: 'A senha provisória precisa ter de 8 a 72 caracteres.' });
    const { data: p } = await admin.from('papeis').select('id').eq('id', papel).maybeSingle();
    if (!p) return resp(400, { erro: 'Perfil desconhecido.' });

    // 4) Cria a conta já confirmada. O gatilho do banco cria a linha em "perfis".
    const { data: novo, error: eNovo } = await admin.auth.admin.createUser({
      email, password: senha, email_confirm: true, user_metadata: { nome, trocar_senha: true },
    });
    if (eNovo || !novo?.user) {
      const jaExiste = /already|registered|exists/i.test(eNovo?.message || '');
      return resp(400, { erro: jaExiste ? 'Já existe uma conta com este e-mail.' : 'Não foi possível criar a conta.' });
    }

    // 5) Define nome, perfil e ativa.
    const { error: ePerfil } = await admin.from('perfis').upsert({
      id: novo.user.id, email, nome: nome || email.split('@')[0], papel, ativo: true,
    });
    if (ePerfil) return resp(500, { erro: 'Conta criada, mas o perfil não foi salvo. Ajuste em Acessos.' });

    await admin.from('auditoria').insert({ usuario: quem.user.id, app: null, acao: 'criou acesso' });
    return resp(200, { ok: true, id: novo.user.id });
  } catch (_e) {
    return resp(500, { erro: 'Erro inesperado.' });
  }
});
