(function(){
'use strict';
var CFG = window.FTA_CONFIG || {};
var DEMO = !CFG.url || !CFG.chave;
var sb = null;
if(!DEMO && window.supabase){ sb = window.supabase.createClient(CFG.url, CFG.chave, { auth:{ persistSession:true, autoRefreshToken:true, detectSessionInUrl:true } }); }
else if(!DEMO){ DEMO = true; }

/* ---------- Ferramentas e perfis ---------- */
var PAPEIS = { bispado:'Bispado', secretario:'Secretário', presidente:'Presidente de Quórum / Soc. Socorro', lider:'Líder' };
var CHIP = { bispado:'Bispado', secretario:'Secretário', presidente:'Presidente', lider:'Líder' };
var PAPEIS_ORD = ['bispado','secretario','presidente','lider'];
var PAPEIS_FIXOS = { bispado:1, lider:1 };
var ACESSO_EDIT = false;
var CFGALA = { ala:'', estaca:'' }, CFG_DB = false;
function lerCfgLocal(){ try{ CFGALA.ala=localStorage.getItem('fta_ala')||''; CFGALA.estaca=localStorage.getItem('fta_estaca')||''; }catch(e){} }
function gravarCfgLocal(){ try{ localStorage.setItem('fta_ala',CFGALA.ala); localStorage.setItem('fta_estaca',CFGALA.estaca); }catch(e){} }
async function carregarCfgAla(){
  lerCfgLocal(); if(DEMO||!sb) return;
  try{ var r=await sb.from('config_ala').select('chave,valor'); if(r.error||!r.data){ CFG_DB=false; return; }
    CFG_DB=true; r.data.forEach(function(x){ if(x.chave==='ala') CFGALA.ala=x.valor||''; if(x.chave==='estaca') CFGALA.estaca=x.valor||''; }); gravarCfgLocal();
  }catch(e){ CFG_DB=false; }
}
function nomeAlaTxt(){ return CFGALA.ala||'Ala'; }
function preencherDadosAla(){
  var fr=document.getElementById('quadro'); if(!fr) return;
  try{ var doc=fr.contentDocument; if(!doc) return;
    [['nomeAla',CFGALA.ala],['nomeEstaca',CFGALA.estaca]].forEach(function(par){ var el=doc.getElementById(par[0]); if(el&&par[1]&&el.value!==par[1]){ el.value=par[1]; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); } });
  }catch(e){}
}
/* Ordem: do acesso mais amplo para o mais restrito */
var FERR = [
 { id:'planejamento', nome:'Planejamento', curto:'Planejamento', desc:'Planos e Cronogramas', icone:'cal', papeis:['bispado','secretario','presidente','lider'], arquivo:'ferramentas/planly.html', prefixo:'planly_' },
 { id:'lembre', nome:'Lembre de Mim', curto:'Lembre de Mim', desc:'Presentes e Ausentes', icone:'users', papeis:['bispado'], arquivo:'ferramentas/lembre.html', prefixo:'lembrados_' },
 { id:'reuniao', nome:'Presidências', curto:'Presidências', desc:'Atas, caravanas, convites, agenda de almoço e cursos de preparação', icone:'doc', papeis:['bispado'], arquivo:'ferramentas/ata.html', prefixo:'ata_sud_' },
 { id:'jovens', nome:'Crianças e Jovens', curto:'Jovens', desc:'Atividades, metas e cronograma', icone:'star', papeis:['bispado','secretario','presidente'], arquivo:'ferramentas/jovens.html', prefixo:'jov_' },
 { id:'mentores', nome:'Viver Previdente', curto:'Viver Previdente', desc:'Mentores, currículo e plano', icone:'sprout', papeis:['bispado'], arquivo:'ferramentas/autossuficiencia.html', prefixo:'ment_' },
 { id:'comunicacao', nome:'Comunicação', curto:'Comunicação', desc:'Cartas e convites', icone:'mail', papeis:['bispado'], soBispado:true, arquivo:'ferramentas/cartas.html', prefixo:'carta_cm_' }
];
var EXCL = /(pin_hash|pin_ok|bio_id|recolhido|rascunho|sync_cfg|modo_marcacao|ultimo_backup|cabecalho)/;
var ICONES = {
 home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
 users:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.2a3.2 3.2 0 010 6"/><path d="M18 14.8c1.9.7 3 2.4 3 5.2"/>',
 shield:'<path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
 doc:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h6"/>',
 sprout:'<path d="M12 21v-8"/><path d="M12 13c0-4 3-6 7-6 0 4-3 6-7 6z"/><path d="M12 15c0-3-2-5-6-5 0 3 2 5 6 5z"/>',
 star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
 cal:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
 lock:'<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3h0a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5h0a1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9v0a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
 dots:'<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
 key:'<circle cx="8" cy="12" r="3.5"/><path d="M11.5 12H21M17 12v3M20 12v2"/>',
 list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 out:'<path d="M9 4H5v16h4"/><path d="M15 8l4 4-4 4M19 12H9"/>'
};
function ico(n,s){ s=s||22; return '<svg aria-hidden="true" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+ICONES[n]+'</svg>'; }
function esc(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
async function carregarPermissoes(){
  if(DEMO||!sb) return;
  try{
    var a=await sb.from('papeis').select('id,nome,ordem,fixo').order('ordem').order('nome');
    var b=await sb.from('permissoes').select('papel,app');
    if(a.error||b.error||!a.data||!a.data.length){ ACESSO_EDIT=false; return; }
    PAPEIS={}; CHIP={}; PAPEIS_ORD=[]; PAPEIS_FIXOS={};
    a.data.forEach(function(p){ PAPEIS[p.id]=p.nome; CHIP[p.id]=p.nome; PAPEIS_ORD.push(p.id); if(p.fixo) PAPEIS_FIXOS[p.id]=1; });
    FERR.forEach(function(f){ f.papeis=['bispado']; b.data.forEach(function(x){ if(x.app===f.id && f.papeis.indexOf(x.papel)<0) f.papeis.push(x.papel); }); });
    ACESSO_EDIT=true;
    /* Acessos por pessoa (supabase/acessos pessoais.sql): se a tabela existir, ela manda */
    var c=await sb.from('acessos_pessoa').select('usuario,app');
    if(c.error){ PESSOA_MODO=false; }
    else { PESSOA_MODO=true; ACES_PES={}; c.data.forEach(function(x){ (ACES_PES[x.usuario]=ACES_PES[x.usuario]||[]).push(x.app); }); if(U) U.apps=ACES_PES[U.id]||[]; }
  }catch(e){ ACESSO_EDIT=false; }
}
var PESSOA_MODO=false, ACES_PES={};
function pode(f){ if(!U) return false; if(U.papel==='bispado') return true; if(f.soBispado) return false; if(PESSOA_MODO) return (U.apps||[]).indexOf(f.id)>=0; return f.papeis.indexOf(U.papel) >= 0; }

/* ---------- Estado ---------- */
var U = null;          // usuário: {id,email,nome,papel,ativo}
var VISAO = 'inicio';  // inicio | <id da ferramenta> | acessos | atividade
var S = { ref:null, f:null, aplicando:false, timer:null, poll:null, enviando:false };
var raiz = document.getElementById('raiz');
var avisoEl = document.getElementById('aviso'), avisoT = null;
function aviso(t){ avisoEl.textContent = t; avisoEl.hidden = false; clearTimeout(avisoT); avisoT = setTimeout(function(){ avisoEl.hidden = true; }, 4000); }
function ls(k,v){ try{ if(v===undefined) return localStorage.getItem(k); if(v===null) localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){} return null; }

/* ---------- Sincronização ---------- */
function chaves(f){ var o=[],i,k; for(i=0;i<localStorage.length;i++){ k=localStorage.key(i); if(k.indexOf(f.prefixo)===0 && !EXCL.test(k)) o.push(k); } return o; }
function snapshot(f){ var o={}; chaves(f).forEach(function(k){ o[k]=localStorage.getItem(k); }); return o; }
function aplicar(f,dados){ S.aplicando=true; try{ chaves(f).forEach(function(k){ if(!(k in dados)) localStorage.removeItem(k); }); Object.keys(dados).forEach(function(k){ localStorage.setItem(k,dados[k]); }); } finally{ S.aplicando=false; } }
function base(f){ return +ls('fta_base_'+f.id)||0; }
function sujo(f){ return ls('fta_sujo_'+f.id)==='1'; }
function estado(txt,cls){ var e=document.getElementById('estado'); if(!e) return; e.className='estado'+(cls?' '+cls:''); e.innerHTML='<i></i>'+esc(txt); }
function auditar(app,acao){ if(DEMO||!sb) return; sb.from('auditoria').insert({ usuario:U.id, app:app, acao:acao }).then(function(){},function(){}); }

function foto(f){ return JSON.stringify(snapshot(f)); }
function marcarSujo(f){
  if(!DEMO && S.ref!==null && foto(f)===S.ref) return;
  ls('fta_sujo_'+f.id,'1'); estado(DEMO?'Salvo neste aparelho':'Alterações pendentes','pend');
  if(DEMO){ estado('Salvo neste aparelho'); return; }
  clearTimeout(S.timer); S.timer = setTimeout(function(){ enviar(f,false); }, 8000);
}
window.addEventListener('storage',function(e){
  if(!S.f || S.aplicando) return;
  if(e.key===null || (e.key.indexOf(S.f.prefixo)===0 && !EXCL.test(e.key))) marcarSujo(S.f);
});

async function lerNuvem(f){
  var r = await sb.from('dados_app').select('dados,versao').eq('app',f.id).maybeSingle();
  if(r.error) throw r.error; return r.data;
}
async function enviar(f,forcar){
  if(DEMO||!sb||S.enviando) return false;
  clearTimeout(S.timer); S.enviando=true;
  try{
    var dados = snapshot(f), b = base(f), r;
    if(b===0){ r = await sb.from('dados_app').insert({ app:f.id, dados:dados, versao:1 }); if(r.error){ if(r.error.code==='23505'){ return await conflito(f,dados); } throw r.error; } ls('fta_base_'+f.id,'1'); }
    else{
      r = await sb.from('dados_app').update({ dados:dados, versao:b+1 }).eq('app',f.id).eq('versao',b).select('versao');
      if(r.error) throw r.error;
      if(!r.data || !r.data.length){ if(forcar){ var cur=await lerNuvem(f); if(cur){ r = await sb.from('dados_app').update({ dados:dados, versao:cur.versao+1 }).eq('app',f.id).select('versao'); if(r.error) throw r.error; ls('fta_base_'+f.id,String(r.data[0].versao)); } } else { return await conflito(f,dados); } }
      else ls('fta_base_'+f.id,String(r.data[0].versao));
    }
    ls('fta_sujo_'+f.id,null); S.ref=foto(f); estado('Salvo na nuvem'); return true;
  }catch(e){ estado('Sem conexão — salvo neste aparelho','off'); return false; }
  finally{ S.enviando=false; }
}
async function conflito(f,dados){
  S.enviando=false;
  var usar = await ftaConfirmar('A nuvem tem uma versão mais nova, feita por outra pessoa ou outro aparelho.\n\nReceber a versão da nuvem descarta as alterações deste aparelho. Manter este aparelho envia a versão daqui por cima.', { ok:'Receber da nuvem', cancel:'Manter este aparelho' });
  if(usar){ await receber(f); return true; }
  return await enviar(f,true);
}
async function receber(f){
  var d = await lerNuvem(f); if(!d) return;
  aplicar(f,d.dados||{}); ls('fta_base_'+f.id,String(d.versao)); ls('fta_sujo_'+f.id,null); S.ref=foto(f); estado('Salvo na nuvem');
  var fr=document.getElementById('quadro'); if(fr && S.f && S.f.id===f.id){ fr.contentWindow.location.reload(); }
  var fx=document.getElementById('faixa'); if(fx) fx.hidden=true;
}
async function preparar(f){
  if(DEMO) return;
  try{
    var d = await lerNuvem(f), b = base(f), sj = sujo(f);
    if(d && d.versao > b){
      if(sj){ var usar = await ftaConfirmar('Há alterações neste aparelho e a nuvem também mudou.\n\nUsar a versão da nuvem ou manter este aparelho, que será enviado por cima?', { ok:'Usar a da nuvem', cancel:'Manter este aparelho' }); if(usar){ aplicar(f,d.dados||{}); ls('fta_base_'+f.id,String(d.versao)); ls('fta_sujo_'+f.id,null); } else { ls('fta_base_'+f.id,String(d.versao)); marcarSujo(f); } }
      else { aplicar(f,d.dados||{}); ls('fta_base_'+f.id,String(d.versao)); }
    } else if(sj){ marcarSujo(f); }
    else if(!d && chaves(f).length){ marcarSujo(f); }
    S.ref = sujo(f) ? null : foto(f);
    estado(sujo(f)?'Alterações pendentes':'Salvo na nuvem', sujo(f)?'pend':'');
  }catch(e){ estado('Sem conexão — usando dados deste aparelho','off'); }
}
function vigiar(f){
  clearInterval(S.poll);
  if(DEMO) return;
  S.poll = setInterval(async function(){
    if(!S.f || S.f.id!==f.id || S.enviando) return;
    try{ var d=await lerNuvem(f); if(d && d.versao>base(f)){ if(sujo(f)){ return; } var fx=document.getElementById('faixa'); if(fx) fx.hidden=false; } }catch(e){}
  },60000);
}
function limparLocal(){ FERR.forEach(function(f){ chaves(f).forEach(function(k){ localStorage.removeItem(k); }); ls('fta_base_'+f.id,null); ls('fta_sujo_'+f.id,null); try{ sessionStorage.removeItem(f.prefixo+'pin_ok'); }catch(e){} }); }
async function fecharFerramenta(){ if(S.f){ var f=S.f; S.f=null; clearInterval(S.poll); if(sujo(f)) await enviar(f,false); } }
document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='hidden' && S.f && sujo(S.f)) enviar(S.f,false); });
window.addEventListener('pagehide',function(){ if(S.f && sujo(S.f)) enviar(S.f,false); });
window.addEventListener('online',function(){ if(S.f && sujo(S.f)) enviar(S.f,false); });

/* ---------- Telas ---------- */
function tirarAbertura(){ var a=document.getElementById('abertura'); if(a) a.remove(); }
function telaEntrada(modo,msg){ tirarAbertura();
  var h;
  if(DEMO){
    h='<div class="entrar"><div class="caixa"><h1>FERRAMENTAS DA ALA</h1><p>Acesso restrito à liderança</p>'+
      '<div class="demo"><b>Modo demonstração.</b> Sem banco de dados: os dados ficam só neste aparelho. Escolha um perfil para ver o que cada um enxerga.</div>';
    Object.keys(PAPEIS).forEach(function(p){ h+='<button class="btn claro" data-demo="'+p+'">Entrar como '+esc(CHIP[p])+'</button>'; });
    h+='</div></div>';
  } else if(modo==='nova'){
    h='<div class="entrar"><form id="fNova"><h1>NOVA SENHA</h1><p>Escolha uma senha só sua, com pelo menos 8 caracteres. A senha provisória deixa de valer.</p><label>Nova senha<input id="sn1" type="password" autocomplete="new-password" minlength="8" required></label><div class="erro" id="err"></div><button class="btn" type="submit">Salvar senha</button></form></div>';
  } else if(modo==='esqueci'){
    h='<div class="entrar"><form id="fEsq"><h1>RECUPERAR SENHA</h1><p>Enviaremos um link para o seu e-mail.</p><label>E-mail<input id="em" type="email" autocomplete="username" required></label><div class="erro" id="err">'+esc(msg||'')+'</div><button class="btn" type="submit">Enviar link</button><button class="link" type="button" id="voltar">Voltar</button></form></div>';
  } else {
    h='<div class="entrar"><form id="fEnt"><h1>FERRAMENTAS DA ALA</h1><p>Acesso restrito à liderança</p>'+
      '<label>E-mail<input id="em" type="email" autocomplete="username" required></label><label>Senha<input id="pw" type="password" autocomplete="current-password" required></label>'+
      '<div class="erro" id="err" role="alert">'+esc(msg||'')+'</div><button class="btn" type="submit">Entrar</button><button class="link" type="button" id="esq">Esqueci minha senha</button>'+
      '<p>Seu acesso é liberado pelo bispado. Cada pessoa vê apenas as ferramentas do seu chamado.</p></form></div>';
  }
  raiz.innerHTML=h;
  var $=function(i){return document.getElementById(i);};
  if(DEMO){ [].forEach.call(raiz.querySelectorAll('[data-demo]'),function(b){ b.onclick=function(){ U={ id:'demo', email:'demonstracao', nome:'Demonstração', papel:b.getAttribute('data-demo'), ativo:true }; try{ sessionStorage.setItem('fta_demo',U.papel); }catch(e){} VISAO='inicio'; desenhar(); }; }); return; }
  if($('esq')) $('esq').onclick=function(){ telaEntrada('esqueci'); };
  if($('voltar')) $('voltar').onclick=function(){ telaEntrada('entrar'); };
  if($('fEnt')) $('fEnt').onsubmit=async function(ev){ ev.preventDefault(); $('err').textContent=''; var r=await sb.auth.signInWithPassword({ email:$('em').value.trim(), password:$('pw').value }); if(r.error){ $('err').textContent='E-mail ou senha incorretos.'; } };
  if($('fEsq')) $('fEsq').onsubmit=async function(ev){ ev.preventDefault(); var r=await sb.auth.resetPasswordForEmail($('em').value.trim(),{ redirectTo: location.href.split('#')[0].split('?')[0] }); $('err').textContent = r.error ? 'Não foi possível enviar agora.' : 'Se o e-mail existir, o link foi enviado.'; };
  if($('fNova')) $('fNova').onsubmit=async function(ev){ ev.preventDefault(); var r=await sb.auth.updateUser({ password:$('sn1').value, data:{ trocar_senha:false } }); if(r.error){ $('err').textContent='Use uma senha de pelo menos 8 caracteres.'; } else { aviso('Senha alterada.'); iniciarSessao(); } };
}
function telaAguardando(){ tirarAbertura();
  raiz.innerHTML='<div class="entrar"><div class="caixa"><h1>AGUARDANDO LIBERAÇÃO</h1><p>Seu acesso ainda não foi liberado pelo bispado. Avise o bispado e entre de novo depois.</p><button class="btn claro" id="sair">Sair</button></div></div>';
  document.getElementById('sair').onclick=sair;
}
function visiveis(){ return FERR.filter(function(f){ return pode(f) && !f.oculto; }); }

/* ---------- Aparência (cores) ---------- */
var TEMAS = {
 classico:{ nome:'Clássico', am:['#2C3A46','#FAF6EC','#A9812E'], v:null },
 escuro:{ nome:'Escuro', am:['#000000','#161616','#D8C48C'], v:{ paper:'#121212', paper2:'#1C1C1C', ink:'#ECECEC', soft:'#A9A9A9', navy:'#D8C48C', gold:'#D8C48C', 'gold-t':'#D8C48C', line:'#333333', card:'#1E1E1E', danger:'#E08A7A', lat:'#000000', 'lat-t':'#ECECEC', 'lat-s':'#A9A9A9', aviso:'#3A3012', 'gold-s':'#6B5A2A', sel:'rgba(255,255,255,.12)', escuro:1 } },
 cinza:{ nome:'Cinza', am:['#3C4650','#F1F2F4','#6B7785'], v:{ paper:'#F1F2F4', paper2:'#E4E6EA', ink:'#1F2328', soft:'#5A6068', navy:'#3C4650', gold:'#6B7785', 'gold-t':'#4A5561', line:'#CDD1D7', card:'#FFFFFF', danger:'#A23B3B', lat:'#3C4650', 'lat-t':'#F1F2F4', 'lat-s':'#C9CED6', aviso:'#E8EAEE', 'gold-s':'#B9C0CA', sel:'rgba(255,255,255,.16)' } },
 rosa:{ nome:'Rosa', am:['#8E3A5B','#FFF4F7','#C2587F'], v:{ paper:'#FFF4F7', paper2:'#FBE4EC', ink:'#3A2430', soft:'#7A5565', navy:'#8E3A5B', gold:'#C2587F', 'gold-t':'#9A3A60', line:'#F0CAD8', card:'#FFFFFF', danger:'#B03A4A', lat:'#8E3A5B', 'lat-t':'#FFF4F7', 'lat-s':'#F6D5E1', aviso:'#FCE8EF', 'gold-s':'#EBB4C8', sel:'rgba(255,255,255,.18)' } },
 verde:{ nome:'Verde', am:['#2F5D46','#F3F7F1','#6E8F3A'], v:{ paper:'#F3F7F1', paper2:'#E3ECDF', ink:'#1F2A22', soft:'#55645A', navy:'#2F5D46', gold:'#6E8F3A', 'gold-t':'#4E6B22', line:'#CBD9C4', card:'#FFFFFF', danger:'#A23B3B', lat:'#2F5D46', 'lat-t':'#F3F7F1', 'lat-s':'#CFE0D3', aviso:'#E6EFD9', 'gold-s':'#B5CBA0', sel:'rgba(255,255,255,.16)' } }
};
function temaAtual(){ var t=null; try{ t=localStorage.getItem('fta_tema'); }catch(e){} return TEMAS[t]?t:'classico'; }
function cssTema(t,seletor){
  var d=TEMAS[t]; if(!d||!d.v) return '';
  var v=d.v, m={ paper:'--paper', paper2:'--paper-2', ink:'--ink', soft:'--ink-soft', navy:'--navy', gold:'--gold', 'gold-t':'--gold-soft', line:'--line', card:'--card', danger:'--danger' };
  var o=seletor+'{';
  Object.keys(m).forEach(function(k){ o+=m[k]+':'+v[k]+';'; });
  o+='--gold-soft:'+v['gold-s']+';--shadow:rgba(0,0,0,.25);color-scheme:'+(v.escuro?'dark':'light')+'}';
  return o;
}
function aplicarTemaShell(t){
  var r=document.documentElement, d=TEMAS[t];
  ['paper','paper2','ink','soft','navy','gold','gold-t','line','card','danger','lat','lat-t','lat-s','aviso','gold-s','sel'].forEach(function(k){ r.style.removeProperty('--'+k); });
  if(d && d.v){ Object.keys(d.v).forEach(function(k){ if(k!=='escuro') r.style.setProperty('--'+k,d.v[k]); }); }
  r.style.colorScheme=(d&&d.v&&d.v.escuro)?'dark':'light';
  var li=document.querySelector('.cab-lat img'); if(li) li.setAttribute('src','icones/logo-'+t+'.png');
  var fv=document.querySelector('link[rel=icon]'); if(fv) fv.setAttribute('href','icones/favicon-'+t+'.png');
  var mf=document.querySelector('link[rel=manifest]'); if(mf) mf.setAttribute('href','manifest-'+t+'.webmanifest');
  var at=document.querySelector('link[rel=apple-touch-icon]'); if(at) at.setAttribute('href','icones/apple-touch-'+t+'.png');
  var mt=document.querySelector('meta[name=theme-color]'); if(mt) mt.setAttribute('content',(d&&d.v)?d.v.lat:'#2C3A46');
}
function aplicarTemaQuadro(){
  var fr=document.getElementById('quadro'); if(!fr) return;
  try{
    var doc=fr.contentDocument; if(!doc||!doc.documentElement) return;
    var el=doc.getElementById('fta-tema'); if(el) el.remove();
    var t=temaAtual(); doc.documentElement.classList.remove('fta-t');
    var css=cssTema(t,'html:root.fta-t'); if(!css) return;
    doc.documentElement.classList.add('fta-t');
    el=doc.createElement('style'); el.id='fta-tema'; el.textContent=css+'html.fta-t body{background:var(--paper);color:var(--ink)}'; doc.head.appendChild(el);
  }catch(e){}
}
function escolherTema(t){ try{ localStorage.setItem('fta_tema',t); }catch(e){} aplicarTemaShell(t); aplicarTemaQuadro(); }
aplicarTemaShell(temaAtual());

/* ---------- Instalar e atualizar o aplicativo ---------- */
var PEDIDO_INSTALAR=null;
window.addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); PEDIDO_INSTALAR=e; var b=document.getElementById('cfgInstalar'); if(b) b.disabled=false; });
window.addEventListener('appinstalled',function(){ PEDIDO_INSTALAR=null; });
async function instalarApp(){
  if(PEDIDO_INSTALAR){ PEDIDO_INSTALAR.prompt(); try{ await PEDIDO_INSTALAR.userChoice; }catch(e){} PEDIDO_INSTALAR=null; return; }
  var ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
  aviso(ios?'No iPhone: toque em Compartilhar e depois em "Adicionar à Tela de Início".':'Para instalar: abra o menu do navegador e escolha "Instalar aplicativo" ou "Adicionar à tela inicial".');
}
function explicarAtalhos(){
  var instalado=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone;
  var ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
  aviso(ios?'No iPhone o widget de atalhos não está disponível. Use "Instalar no celular" e abra a ferramenta pelo menu do app.':(instalado?'Widget: segure o ícone do app na tela do celular e aparecem atalhos para as ferramentas.':'Primeiro toque em "Instalar no celular". Depois, segure o ícone do app e aparecem atalhos para cada ferramenta.'));
}
function abrirPorLink(){
  try{
    var q=new URLSearchParams(location.search).get('ir'); if(!q) return;
    var f=FERR.filter(function(x){ return x.id===q; })[0]; if(f && pode(f) && f.arquivo) VISAO=f.id;
    if(history.replaceState) history.replaceState(null,'',location.pathname);
  }catch(e){}
}
async function atualizarApp(){
  aviso('Procurando versão nova…');
  try{
    if('serviceWorker' in navigator){ var rs=await navigator.serviceWorker.getRegistrations(); for(var i=0;i<rs.length;i++){ try{ await rs[i].update(); }catch(e){} } }
    if(window.caches){ var ks=await caches.keys(); for(var j=0;j<ks.length;j++){ await caches.delete(ks[j]); } }
  }catch(e){}
  setTimeout(function(){ location.reload(); },600);
}
function paginaConfig(){
  var at=temaAtual(), h='<div class="conteudo"><div class="pagina cfg"><div class="cab"><div><h1>Configurações</h1><p>Dados da ala, aplicativo, conta e aparência.</p></div></div>';
  h+='<section class="bloco"><h2>Aplicativo</h2><div class="acoes"><button class="btn claro" id="cfgInstalar">Instalar no celular</button><button class="btn claro" id="cfgAtualizar">Atualizar</button></div><p class="nota">Atualizar busca a versão mais nova do site. Seus dados na nuvem não são afetados.</p></section>';
  var edA=(U.papel==='bispado'||DEMO);
  h+='<section class="bloco"><h2>Dados da ala</h2><p class="nota">Aparecem no cabeçalho de todos os relatórios. Preencha uma vez.</p><form id="formAla" class="bloco" style="max-width:420px" autocomplete="off"><label>Nome da ala ou ramo<input type="text" id="cfgAla" maxlength="80" value="'+esc(CFGALA.ala)+'"'+(edA?'':' disabled')+'></label><label>Nome da estaca<input type="text" id="cfgEstaca" maxlength="80" value="'+esc(CFGALA.estaca)+'"'+(edA?'':' disabled')+'></label>'+(edA?'<div class="acoes"><button class="btn" type="submit">Salvar</button></div>':'<p class="nota">Só o Bispado altera estes dados.</p>')+'<div class="erro" id="alaMsg" role="status"></div></form></section>';
  h+='<section class="bloco"><h2>Conta</h2><p class="nota">'+esc(U.nome||U.email||'')+' · '+esc(PAPEIS[U.papel]||'')+'</p>';
  if(DEMO){ h+='<p class="nota">Alterar senha fica disponível quando o site está ligado ao banco de dados.</p>'; }
  else { h+='<form id="formSenha" class="bloco" style="max-width:380px" autocomplete="off"><h2 style="font-size:22px">Alterar senha</h2><label>Nova senha<input type="password" id="senhaNova" autocomplete="new-password" minlength="8" required></label><label>Repita a nova senha<input type="password" id="senhaRep" autocomplete="new-password" minlength="8" required></label><div class="erro" id="senhaMsg" role="status"></div><button class="btn" type="submit" id="senhaSalvar">Salvar nova senha</button><p class="nota">Use pelo menos 8 caracteres.</p></form>'; }
  h+='</section>';
  if(!DEMO&&cryptoOk()){ h+='<section class="bloco"><h2>Bloqueio do app</h2><p class="nota">Neste aparelho, o app pede o PIN'+(bioDisponivel()?' ou a biometria':'')+' ao abrir e ao voltar a ele depois de 1 minuto fora.</p><div class="acoes"><button class="btn claro" id="cfgPin">Trocar PIN</button>'+(bioDisponivel()?'<button class="btn claro" id="cfgBio">'+(lsGet(bk('bio'))?'Desativar biometria':'Ativar biometria')+'</button>':'')+'</div><div class="erro" id="blqMsg" role="status"></div></section>'; }
  if(U.papel==='bispado'||DEMO){ h+='<section class="bloco"><h2>Planilha de dados</h2><p class="nota">Uma única planilha com os dados de todas as ferramentas (uma aba por ferramenta). Use para guardar uma cópia ou levar os dados de outro lugar. Só o Bispado vê esta opção.</p><p class="nota" id="planUlt"></p><div class="acoes plan-acoes"><button class="btn claro" id="planExp">Exportar planilha</button><button class="btn claro" id="planImp">Importar planilha</button></div><fieldset style="border:0;padding:0;margin:0"><legend class="nota" style="padding:0">Ao importar:</legend><label class="plan-op"><input type="radio" name="planModo" value="add" checked><span> Adicionar aos dados atuais (mantém o que já existe)</span></label><label class="plan-op"><input type="radio" name="planModo" value="subst"><span>Substituir tudo pelo que está na planilha</span></label></fieldset><input type="file" id="planArq" accept=".xlsx" style="display:none"><div class="nota" id="planMsg" role="status" aria-live="polite"></div></section>'; }
  if(U.papel==='bispado'&&!DEMO){ h+='<section class="bloco"><h2>Backup e histórico</h2><p class="nota" id="bkInfo"></p><div class="acoes"><button class="btn claro" id="bkBaixar">Baixar backup completo</button><button class="btn claro" id="bkRestaurar">Restaurar de um backup</button></div><input type="file" id="bkArq" accept=".json,application/json" hidden><div class="erro" id="bkMsg" role="status"></div><h3 style="font-size:17px;margin:18px 0 6px">Desfazer uma edição</h3><p class="nota">O app guarda as últimas versões de cada ferramenta (no máximo uma a cada 5 minutos). Escolha a ferramenta e a data para voltar.</p><div class="acoes"><select id="hiFerr" aria-label="Ferramenta">'+FERR.filter(function(f){ return f.arquivo&&f.prefixo; }).map(function(f){ return '<option value="'+esc(f.id)+'">'+esc(f.nome)+'</option>'; }).join('')+'</select><button class="btn claro" id="hiListar">Ver versões</button></div><div id="hiLista"></div></section>'; }
  h+='<section class="bloco"><h2>Aparência</h2><div class="temas">';
  Object.keys(TEMAS).forEach(function(k){ var d=TEMAS[k]; h+='<button class="tema" data-tema="'+k+'" aria-pressed="'+(k===at)+'"><span class="am">'+d.am.map(function(c){ return '<i style="background:'+c+'"></i>'; }).join('')+'</span>'+esc(d.nome)+'</button>'; });
  h+='</div><p class="nota">A cor vale só neste aparelho e também muda as ferramentas.</p></section>';
  h+='<section class="bloco"><h2>Contato do desenvolvedor</h2><p style="margin:0"><b>Ezequiel Daniele Commarela</b></p><p class="nota" style="margin:4px 0 0">Fone: <a href="tel:+5551984080878" style="color:inherit">+55 (51) 98408-0878</a></p></section>';
  return h+'</div></div>';
}

function abasMovel(){ if(U&&U.papel==='bispado'&&!DEMO) return [{id:'inicio',rot:'Início',ic:'home'},{id:'acessos',rot:'Acessos',ic:'key'},{id:'atividade',rot:'Atividade',ic:'clock'},{id:'historico',rot:'Histórico',ic:'list'},{id:'config',rot:'Configurações',ic:'gear'}];
  var v=visiveis(), a=[{id:'inicio',rot:'Início',ic:'home'}]; v.slice(0,3).forEach(function(f){ a.push({id:f.id,rot:f.curto,ic:f.icone}); }); a.push({id:'mais',rot:'Mais',ic:'dots'}); return a; }
function desenhar(){ tirarAbertura();
  var v=visiveis(), h='', f=FERR.filter(function(x){return x.id===VISAO;})[0];
  var side='<aside class="lateral"><div class="cab-lat"><img src="icones/logo-'+temaAtual()+'.png" width="64" height="64" alt=""><div class="marca">FERRAMENTAS<br>DA ALA</div><div class="sub">'+esc(nomeAlaTxt())+'</div></div><nav aria-label="Principal">'+
    '<button class="item" data-ir="inicio" '+(VISAO==='inicio'?'aria-current="page"':'')+'>'+ico('home',20)+'Início</button>';
  if(U.papel==='bispado'){ side+='<button class="item" data-ir="bispado" '+((VISAO==='bispado'||S.hub)?'aria-current="page"':'')+'>'+ico('shield',20)+'Bispado</button>'; }
  v.forEach(function(x){ side+='<button class="item" data-ir="'+x.id+'" '+(VISAO===x.id&&!S.hub?'aria-current="page"':'')+'>'+ico(x.icone,20)+esc(x.nome)+'</button>'; });
  side+='</nav><div class="rodape"><div class="quem">'+esc(U.nome||U.email)+'<br>'+esc(CHIP[U.papel])+'</div>';
  if(U.papel==='bispado' && !DEMO){ side+='<button class="item" data-ir="acessos" '+(VISAO==='acessos'?'aria-current="page"':'')+'>'+ico('key',20)+'Acessos</button><button class="item" data-ir="atividade" '+(VISAO==='atividade'?'aria-current="page"':'')+'>'+ico('clock',20)+'Atividade</button><button class="item" data-ir="historico" '+(VISAO==='historico'?'aria-current="page"':'')+'>'+ico('list',20)+'Histórico</button>'; }
  side+='<button class="item" data-ir="config" '+(VISAO==='config'?'aria-current="page"':'')+'>'+ico('gear',20)+'Configurações</button>';
  side+='<button class="item" id="sair">'+ico('out',20)+'Sair</button></div></aside>';
  var corpo='';
  if(f && pode(f)){
    corpo='<div class="ferr"><div class="barra"><b>'+esc(f.nome)+'</b><span class="estado" id="estado"><i></i>'+(DEMO?'Salvo neste aparelho':'Sincronizando…')+'</span></div>'+
      '<div class="faixa" id="faixa" hidden><span>Alguém atualizou esta ferramenta.</span><button class="btn claro" id="atual">Atualizar agora</button></div>'+
      (f.arquivo?'<iframe id="quadro" title="'+esc(f.nome)+'"></iframe>':'<div class="conteudo"><div class="pagina"><div class="cab"><div><h1>'+esc(f.nome)+'</h1><p>Esta ferramenta será integrada na próxima etapa.</p></div></div></div></div>')+'</div>';
  } else if(VISAO==='bispado' && U.papel==='bispado'){ corpo=paginaBispado();
  } else if(VISAO==='acessos' && U.papel==='bispado'){ corpo='<div class="conteudo"><div class="pagina" id="pgAcessos"><div class="cab"><div><h1>Acessos</h1><p>Libere quem entra, defina o perfil de cada pessoa e o que cada perfil pode abrir.</p></div></div><section class="bloco" id="quadroAc"><div class="vazio">Carregando…</div></section><details class="bloco" id="detPessoas"><summary><b>Dados de cada pessoa</b> (perfil, organizações, bloquear, excluir)</summary><div id="listaAc" class="lista"></div></details><section class="bloco" id="novoAcesso"></section></div></div>'; }
  else if(VISAO==='atividade' && U.papel==='bispado'){ corpo='<div class="conteudo"><div class="pagina"><div class="cab"><div><h1>Atividade</h1><p>Últimos 300 registros de uso (de todos ou de uma pessoa).</p></div></div><div id="listaAt" class="lista"><div class="vazio">Carregando…</div></div></div></div>'; }
  else if(VISAO==='historico' && U.papel==='bispado'){ corpo='<div class="conteudo"><div class="pagina"><div class="cab"><div><h1>Histórico</h1><p>Tudo o que foi salvo nas ferramentas, do mais recente ao mais antigo, e quem salvou por último.</p></div></div><div id="listaHs"><div class="vazio">Carregando…</div></div></div></div>'; }
  else if(VISAO==='config'){ corpo=paginaConfig(); }
  else { VISAO='inicio'; corpo=paginaInicio(); }
  var abas='<nav class="abas" aria-label="Principal">'; abasMovel().forEach(function(a){ var on=(a.id===VISAO) || (a.id==='mais' && ['acessos','atividade','historico','config'].indexOf(VISAO)>=0 ); abas+='<button data-aba="'+a.id+'" '+(on?'aria-current="page"':'')+'><span class="barra-ouro"></span>'+ico(a.ic,22)+'<span>'+esc(a.rot)+'</span></button>'; });
  abas+='</nav>';
  var topo='<header class="topo"><div class="marca">FERRAMENTAS DA ALA<small>'+esc(nomeAlaTxt())+'</small></div></header>';
  var voltaBar=(VISAO!=='inicio')?'<div class="voltar-bar"><button type="button" id="btnVoltarApp">\u2190 Voltar</button><span>'+esc(S.hub?'Bispado':'Início')+'</span></div>':'';
  raiz.innerHTML='<div class="app'+(f?' ferr-ativa':'')+'">'+side+'<div class="principal">'+topo+voltaBar+corpo+abas+'</div></div>';
  var bv=document.getElementById('btnVoltarApp'); if(bv) bv.onclick=function(){ try{ var q=document.getElementById('quadro'); if(q&&q.contentWindow&&q.contentWindow.ftaVoltar&&q.contentWindow.ftaVoltar()) return; }catch(e){} ir(S.hub&&U.papel==='bispado'?'bispado':'inicio'); };
  [].forEach.call(raiz.querySelectorAll('[data-ir]'),function(b){ b.onclick=function(){ ir(b.getAttribute('data-ir')); }; });
  [].forEach.call(raiz.querySelectorAll('[data-abrir]'),function(b){ b.onclick=function(){ ir(b.getAttribute('data-abrir')); }; });
  [].forEach.call(raiz.querySelectorAll('[data-hub]'),function(b){ b.onclick=function(){ ir(b.getAttribute('data-hub'),b.getAttribute('data-q')||''); }; });
  [].forEach.call(raiz.querySelectorAll('[data-aba]'),function(b){ b.onclick=function(){ var id=b.getAttribute('data-aba'); if(id==='mais') folhaMais(); else ir(id); }; });
  var s=document.getElementById('sair'); if(s) s.onclick=sair;
  if(VISAO==='config'){
    [].forEach.call(raiz.querySelectorAll('[data-tema]'),function(b){ b.onclick=function(){ escolherTema(b.getAttribute('data-tema')); [].forEach.call(raiz.querySelectorAll('[data-tema]'),function(x){ x.setAttribute('aria-pressed',String(x===b)); }); }; });
    var bi=document.getElementById('cfgInstalar'); if(bi) bi.onclick=instalarApp;
    var ba=document.getElementById('cfgAtualizar'); if(ba) ba.onclick=atualizarApp;
    var pe=document.getElementById('planExp'), pi=document.getElementById('planImp'), pa=document.getElementById('planArq'), pm=document.getElementById('planMsg');
    function planMsg(t){ if(pm) pm.textContent=t; }
    function planUlt(){ var u=document.getElementById('planUlt'); if(!u) return; var t=parseInt(ls('fta_bk_xlsx')||'0',10), d=t?Math.floor((Date.now()-t)/86400000):null; u.textContent=d===null?'⚠ Nenhuma planilha foi gerada neste aparelho ainda. Gere uma para não perder os dados.':(d>=7?'⚠ ':'')+'Última planilha gerada neste aparelho: '+(d===0?'hoje':'há '+d+' dia(s)')+'.'; u.style.fontWeight=(d===null||d>=7)?'600':'400'; }
    planUlt();
    function planBloq(v){ if(pe) pe.disabled=v; if(pi) pi.disabled=v; }
    if(pe) pe.onclick=async function(){ planBloq(true); try{ var r=await exportarCentral(planMsg); ls('fta_bk_xlsx',String(Date.now())); planUlt(); planMsg('Planilha gerada: '+r.nome+' ('+r.abas+' abas).'+(r.vazias.length?' Sem dados em: '+r.vazias.join(', ')+'.':'')+(r.erros.length?' Não foi possível ler: '+r.erros.join(', ')+'.':'')); }catch(e){ planMsg('Não foi possível exportar: '+(e&&e.message?e.message:e)); } planBloq(false); };
    if(pi) pi.onclick=function(){ pa.click(); };
    if(pa) pa.onchange=async function(){ var f=pa.files[0]; pa.value=''; if(!f) return; var modo=(document.querySelector('input[name=planModo]:checked')||{}).value||'add'; if(modo==='subst' && !await ftaConfirmar('Substituir tudo apaga os dados atuais das ferramentas que estão na planilha e coloca os da planilha no lugar. Continuar?')) return; planBloq(true); try{ var rel=await importarCentral(f,modo,planMsg); planMsg('Importação concluída. '+rel.join(' · ')); }catch(e){ planMsg('Não foi possível importar: '+(e&&e.message?e.message:e)); } planBloq(false); };
    ligarBackup();
    var bp=document.getElementById('cfgPin'); if(bp) bp.onclick=async function(){ if(await criarPinTela('trocar')){ var m=document.getElementById('blqMsg'); if(m) m.textContent='PIN alterado.'; desenhar(); } };
    var bbio=document.getElementById('cfgBio'); if(bbio) bbio.onclick=async function(){ var m=document.getElementById('blqMsg'); if(lsGet(bk('bio'))){ lsDel(bk('bio')); lsSet(bk('bionao'),'1'); desenhar(); } else if(await bioCadastrar()){ desenhar(); } else if(m) m.textContent='Não foi possível ativar a biometria neste aparelho.'; };
    var fa=document.getElementById('formAla');
    if(fa) fa.onsubmit=async function(ev){ ev.preventDefault(); var m=document.getElementById('alaMsg');
      CFGALA.ala=document.getElementById('cfgAla').value.trim(); CFGALA.estaca=document.getElementById('cfgEstaca').value.trim(); gravarCfgLocal();
      if(!DEMO&&sb){ var rr=await sb.from('config_ala').upsert([{chave:'ala',valor:CFGALA.ala},{chave:'estaca',valor:CFGALA.estaca}]);
        if(rr.error){ m.textContent='Salvo só neste aparelho. Para guardar na nuvem, rode uma vez o arquivo supabase/config.sql no Supabase.'; return; } CFG_DB=true; }
      m.textContent=''; aviso('Dados da ala salvos.'); desenhar(); };
    var fs=document.getElementById('formSenha');
    if(fs) fs.onsubmit=async function(ev){
      ev.preventDefault();
      var n=document.getElementById('senhaNova').value, r=document.getElementById('senhaRep').value, m=document.getElementById('senhaMsg'), bt=document.getElementById('senhaSalvar');
      m.style.color='';
      if(n.length<8){ m.textContent='A senha precisa ter pelo menos 8 caracteres.'; return; }
      if(n!==r){ m.textContent='As duas senhas não são iguais.'; return; }
      bt.disabled=true; m.textContent='Salvando…';
      var x=await sb.auth.updateUser({ password:n });
      bt.disabled=false;
      if(x.error){ m.textContent='Não foi possível alterar: '+(x.error.message||'tente de novo'); return; }
      fs.reset(); m.style.color='var(--ok)'; m.textContent='Senha alterada.';
    };
  }
  if(f && pode(f)){
    var at=document.getElementById('atual'); if(at) at.onclick=function(){ receber(f); };
    if(f.arquivo){ abrirFerramenta(f); }
  }
  if(VISAO==='acessos') carregarAcessos();
  if(VISAO==='historico' && window.ftaHist){ var hs=document.getElementById('listaHs'); if(hs) ftaHist.montar(hs,sb,function(fid,q){ ir(fid,q); }); }
  if(VISAO==='atividade') carregarAtividade();
}
function paginaBispado(){
  var c=[['reuniao','vista=bispado&aba=sac','doc','Ata da Reunião Sacramental','Jejum, discursos e Primária'],['reuniao','vista=bispado&aba=cns','doc','Ata da Reunião de Conselho','Assuntos, decisões e tarefas'],['reuniao','vista=bispado&aba=bis','doc','Ata da Reunião de Bispado','Confidencial: pauta, decisões e tarefas'],['planejamento','vista=bispado&aba=ministracao','users','Ministração da Ala','Designações de ministração em PDF'],['planejamento','vista=bispado&aba=hierarquia','star','Hierarquia de Liderança','Organograma a partir do PDF de chamados']];
  return '<div class="conteudo"><div class="pagina inicio"><div class="cab"><div><h1>Bispado</h1><p>Ferramentas do bispado.</p></div></div><section aria-label="Ferramentas do Bispado" class="grade">'+c.map(function(x){ return '<button class="cartao" data-hub="'+x[0]+'" data-q="'+x[1]+'"><span class="ic">'+ico(x[2],26)+'</span><span><span class="t">'+esc(x[3])+'</span><span class="d">'+esc(x[4])+'</span></span></button>'; }).join('')+'</section></div></div>';
}
function paginaInicio(){
  var h='<div class="conteudo"><div class="pagina inicio"><div class="cab"><div><h1>Olá, '+esc((U.nome||'').split(' ')[0]||'bem-vindo')+'</h1><p>Escolha uma ferramenta para começar.</p></div><span class="chip">'+esc(CHIP[U.papel])+'</span></div>'+((U.papel==='bispado'&&!DEMO&&(bkDiasDesde()===null||bkDiasDesde()>=7))?'<p class="nota" style="margin:0 0 12px;padding:10px 12px;border:1px solid var(--line);border-radius:8px">Faz '+(bkDiasDesde()===null?'tempo':bkDiasDesde()+' dias')+' que você não baixa um backup. Vá em Configurações → Backup e histórico e guarde o arquivo no Google Drive.</p>':'')+'<section aria-label="Ferramentas" class="grade">';
  if(U.papel==='bispado') h+='<button class="cartao" data-abrir="bispado"><span class="ic">'+ico('shield',26)+'</span><span><span class="t">Bispado</span><span class="d">Ata sacramental, ministração e hierarquia</span></span></button>';
  FERR.forEach(function(f){
    if(f.oculto) return;
    if(pode(f)) h+='<button class="cartao'+(f.arquivo?'':' breve')+'" data-abrir="'+f.id+'"><span class="ic">'+ico(f.icone,26)+'</span><span><span class="t">'+esc(f.nome)+'</span><span class="d">'+esc(f.arquivo?f.desc:f.desc+' · em integração')+'</span></span></button>';
  });
  h+='</section>';
  return h+'</div></div>';
}
async function abrirFerramenta(f){
  S.ref=null;
  S.f=null; clearTimeout(S.timer);
  var fr=document.getElementById('quadro');
  try{ sessionStorage.setItem(f.prefixo+'pin_ok','1'); sessionStorage.setItem('fta_quem',(U&&(U.nome||U.email))||''); }catch(e){} /* o acesso já é protegido pelo login */
  await preparar(f);
  S.f=f; auditar(f.id,'abriu'); vigiar(f);
  try{ if(f.id==='lembre' && !DEMO && U && U.papel!=='bispado') sessionStorage.setItem('fta_orgs',JSON.stringify(U.organizacoes||[])); else sessionStorage.removeItem('fta_orgs'); }catch(e){}
  var alvo=document.getElementById('quadro'); if(alvo){ alvo.addEventListener('load',aplicarTemaQuadro); alvo.addEventListener('load',preencherDadosAla); alvo.src=f.arquivo+(S.q?'?'+S.q:''); }
}
async function ir(id,q){
  q=q||'';
  if(S.f){ try{ var qd=document.getElementById('quadro'), w=qd&&qd.contentWindow; if(w&&w.ftaGuardar&&!(await w.ftaGuardar())) return; }catch(e){} }   if(S.f && (S.f.id!==id || (S.q||'')!==q)){ await fecharFerramenta(); } else if(S.f && (id==='inicio'||id==='bispado')){ await fecharFerramenta(); }
  S.q=q; S.hub=!!q;
  VISAO=id; desenhar();
}
function folhaMais(){
  var h='<div class="folha" id="folha"><div class="miolo" role="dialog" aria-label="Mais">';
  if(U.papel==='bispado') h+='<button class="item" data-ir2="bispado">'+ico('shield',22)+'Bispado</button>';
  if(U.papel==='bispado' && !DEMO) h+='<button class="item" data-ir2="acessos">'+ico('key',22)+'Acessos</button><button class="item" data-ir2="atividade">'+ico('clock',22)+'Atividade</button><button class="item" data-ir2="historico">'+ico('list',22)+'Histórico</button>';
  h+='<button class="item" data-ir2="config">'+ico('gear',22)+'Configurações</button>';
  h+='<button class="item" id="sair2">'+ico('out',22)+'Sair</button><button class="item" id="fechar2" style="justify-content:center">Fechar</button></div></div>';
  var d=document.createElement('div'); d.innerHTML=h; var el=d.firstChild; document.body.appendChild(el);
  var fim=function(){ el.remove(); };
  el.onclick=function(e){ if(e.target===el) fim(); };
  [].forEach.call(el.querySelectorAll('[data-ir2]'),function(b){ b.onclick=function(){ fim(); ir(b.getAttribute('data-ir2')); }; });
  el.querySelector('#sair2').onclick=function(){ fim(); sair(); };
  el.querySelector('#fechar2').onclick=fim;
}
function gerarSenha(){ var c='abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', s='', a=new Uint32Array(10); crypto.getRandomValues(a); for(var i=0;i<10;i++) s+=c[a[i]%c.length]; return s; }
function linkSite(){ return location.origin+location.pathname.replace(/index\.html$/,''); }
function textoConvite(email,senha){ return 'Você foi convidado(a) para o Ferramentas da Ala'+(CFGALA.ala?' ('+CFGALA.ala+')':'')+'.\n\nEndereço: '+linkSite()+(email?'\nE-mail: '+email:'')+(senha?'\nSenha provisória: '+senha+'\n\nAo entrar, troque a senha em Configurações > Alterar senha.':'\n\nEntre com o e-mail e a senha que o Bispado lhe passou.'); }
function compartilharTexto(t){ if(navigator.share){ navigator.share({ title:'Convite — Ferramentas da Ala', text:t }).catch(function(){}); } else if(navigator.clipboard){ navigator.clipboard.writeText(t).then(function(){ aviso('Convite copiado. Cole na conversa.'); }); } else { aviso('Seu navegador não permite copiar.'); } }
function copiarLink(){ var l=linkSite(); if(navigator.clipboard){ navigator.clipboard.writeText(l).then(function(){ aviso('Link copiado.'); },function(){ aviso('Não foi possível copiar. Link: '+l); }); } else { aviso('Link: '+l); } }
function copiarTexto(t){ if(navigator.clipboard){ navigator.clipboard.writeText(t).then(function(){ aviso('Convite copiado.'); }); } }
function novoAcesso(){
  var el=document.getElementById('novoAcesso'); if(!el||el.getAttribute('data-ok')) return; el.setAttribute('data-ok','1');
  el.innerHTML='<h2>Novo acesso</h2><p class="nota">Cria a conta da pessoa já ativa, com o perfil escolhido. A senha provisória aparece só uma vez, para você enviar em mensagem privada.</p>'+
    '<form id="fNovoAc" class="bloco" style="max-width:460px" autocomplete="off"><label>Nome<input type="text" id="naNome" maxlength="80" required></label><label>E-mail<input type="email" id="naEmail" required></label>'+
    '<span class="nota" style="display:block;margin:6px 0 2px">Ferramentas que esta pessoa abre:</span><span style="display:flex;flex-wrap:wrap;gap:4px 16px;margin-bottom:8px">'+FERR.filter(function(f){ return f.arquivo && !f.soBispado; }).map(function(f){ return '<label class="ck"><input type="checkbox" class="naFerr" value="'+esc(f.id)+'"> '+esc(f.nome)+'</label>'; }).join('')+'</span>'+
    '<label>Perfil (rótulo)<select id="naPapel">'+PAPEIS_ORD.map(function(k){ return '<option value="'+k+'"'+(k==='lider'?' selected':'')+'>'+esc(PAPEIS[k])+'</option>'; }).join('')+'</select></label>'+
    '<div id="naOrgs" style="display:none"><span class="nota" style="display:block;margin:6px 0 2px">Organizações que esta pessoa acessa no Lembre de Mim:</span><span style="display:flex;flex-wrap:wrap;gap:4px 16px">'+caixasOrgs([],'naOrg')+'</span></div>'+
    '<label>Senha provisória<span style="display:flex;gap:8px"><input type="text" id="naSenha" minlength="8" maxlength="72" required style="flex:1"><button type="button" class="btn claro" id="naGerar">Gerar</button></span></label>'+
    '<div class="acoes"><button class="btn" type="submit" id="naCriar">Criar acesso</button><button class="btn claro" type="button" id="naSoLink">Compartilhar só o link</button><button class="btn claro" type="button" id="naCopiarLink">Copiar link</button></div><div class="erro" id="naMsg" role="status"></div><div id="naRes"></div></form>';
  var naP=document.getElementById('naPapel'); naP.onchange=function(){ document.getElementById('naOrgs').style.display=precisaOrgs(naP.value)?'':'none'; };
  document.getElementById('naSenha').value=gerarSenha();
  document.getElementById('naGerar').onclick=function(){ document.getElementById('naSenha').value=gerarSenha(); };
  document.getElementById('naSoLink').onclick=function(){ compartilharTexto(textoConvite('','')); };
  document.getElementById('naCopiarLink').onclick=function(){ copiarLink(); };
  document.getElementById('fNovoAc').onsubmit=async function(ev){
    ev.preventDefault(); var m=document.getElementById('naMsg'), btn=document.getElementById('naCriar'); m.textContent=''; btn.disabled=true;
    var body={ nome:document.getElementById('naNome').value.trim(), email:document.getElementById('naEmail').value.trim(), papel:document.getElementById('naPapel').value, senha:document.getElementById('naSenha').value };
    var orgsNovo=precisaOrgs(body.papel)?orgsMarcadas(document.getElementById('naOrgs'),'naOrg'):[];
    if(precisaOrgs(body.papel)&&!orgsNovo.length){ m.textContent='Marque ao menos uma organização para esta pessoa.'; btn.disabled=false; return; }
    var r=await sb.functions.invoke('criar-acesso',{ body:body }); btn.disabled=false;
    if(r.error){ var msg='Não foi possível criar o acesso.'; try{ if(r.error.context&&r.error.context.status===404) msg='A função de criar acessos ainda não foi ativada no Supabase. Siga o guia supabase/functions/GUIA.md.'; else if(r.error.context){ var j=await r.error.context.json(); if(j&&j.erro) msg=j.erro; } }catch(e){} m.textContent=msg; return; }
    if(orgsNovo.length && r.data && r.data.id){ var uo=await sb.from('perfis').update({ organizacoes:orgsNovo }).eq('id',r.data.id); if(uo.error) aviso('Acesso criado, mas as organizações não foram salvas. Rode o arquivo supabase/organizacoes.sql e marque de novo em Acessos.'); }
    if(PESSOA_MODO && r.data && r.data.id){ var fx=[].map.call(document.querySelectorAll('.naFerr:checked'),function(i){ return { usuario:r.data.id, app:i.value }; }); if(fx.length){ var ia=await sb.from('acessos_pessoa').insert(fx); if(ia.error) aviso('Acesso criado, mas as ferramentas não foram salvas. Marque de novo no quadro.'); } }
    var t=textoConvite(body.email,body.senha);
    document.getElementById('naRes').innerHTML='<p class="nota"><b>Acesso criado.</b> Envie o convite abaixo em mensagem privada. A senha não será mostrada de novo.</p><pre style="white-space:pre-wrap;background:var(--paper-2);border:1px solid var(--line);border-radius:8px;padding:10px">'+esc(t)+'</pre><div class="acoes"><button type="button" class="btn" id="naShare">Compartilhar convite</button><button type="button" class="btn claro" id="naCopy">Copiar convite</button><button type="button" class="btn claro" id="naCopyLink">Copiar link</button></div>';
    document.getElementById('naShare').onclick=function(){ compartilharTexto(t); };
    document.getElementById('naCopy').onclick=function(){ copiarTexto(t); };
    document.getElementById('naCopyLink').onclick=function(){ copiarLink(); };
    document.getElementById('naNome').value=''; document.getElementById('naEmail').value=''; document.getElementById('naSenha').value=gerarSenha();
    carregarAcessos(); aviso('Acesso criado.');
  };
}
var ORGS_LEMBRE=[['OM','Organização das Moças'],['OP','Organização da Primária'],['OR','Organização dos Rapazes'],['QE','Quórum de Élderes'],['SS','Sociedade de Socorro']];
function precisaOrgs(papel){ return papel==='presidente'||papel==='secretario'; }
function caixasOrgs(sel,cls){ return ORGS_LEMBRE.map(function(o){ return '<label class="ck"><input type="checkbox" class="'+cls+'" value="'+o[0]+'"'+(sel&&sel.indexOf(o[0])>=0?' checked':'')+'> '+esc(o[1])+'</label>'; }).join(''); }
function orgsMarcadas(raiz,cls){ return [].map.call(raiz.querySelectorAll('input.'+cls+':checked'),function(i){ return i.value; }); }
async function carregarAcessos(){
  var el=document.getElementById('listaAc'); if(!el) return;
  novoAcesso();
  var r=await sb.from('perfis').select('*').order('criado_em');
  if(r.error){ el.innerHTML='<div class="vazio">Não foi possível carregar.</div>'; return; }
  quadroAcessos(r.data);
  if(!r.data.length){ el.innerHTML='<div class="vazio">Nenhum usuário ainda.</div>'; return; }
  el.innerHTML=r.data.map(function(p){
    var self=p.id===U.id;
    return '<div class="linha" data-id="'+esc(p.id)+'"><div class="nome"><b>'+esc(p.nome||p.email)+(self?' (você)':'')+'</b><span>'+esc(p.email)+'</span></div>'+
      '<label class="ck"><input type="checkbox" class="ativo" '+(p.ativo?'checked':'')+(self?' disabled':'')+'> Liberado</label>'+
      '<select class="papel" aria-label="Perfil de '+esc(p.nome||p.email)+'"'+(self?' disabled':'')+'>'+PAPEIS_ORD.map(function(k){ return '<option value="'+k+'"'+(p.papel===k?' selected':'')+'>'+esc(PAPEIS[k])+'</option>'; }).join('')+'</select>'+
      '<button class="btn claro salvar"'+(self?' disabled':'')+'>Salvar</button>'+
      (self?'':'<button class="btn claro excluir" title="Excluir este acesso de vez" style="border-color:var(--danger);color:var(--danger)">Excluir</button>')+
      '<div class="orgs-ac" style="flex-basis:100%;'+(precisaOrgs(p.papel)?'':'display:none;')+'"><span class="nota" style="display:block;margin:6px 0 2px">Organizações que esta pessoa acessa no Lembre de Mim:</span><span style="display:flex;flex-wrap:wrap;gap:4px 16px">'+caixasOrgs(p.organizacoes||[],'org')+'</span></div></div>';
  }).join('');
  [].forEach.call(el.querySelectorAll('.linha'),function(l){ var pp=l.querySelector('.papel'), og=l.querySelector('.orgs-ac'); pp.onchange=function(){ og.style.display=precisaOrgs(pp.value)?'':'none'; };
    l.querySelector('.salvar').onclick=async function(){ var papel=pp.value, orgs=precisaOrgs(papel)?orgsMarcadas(l,'org'):[];
      if(precisaOrgs(papel)&&!orgs.length){ aviso('Marque ao menos uma organização para esta pessoa.'); return; }
      var u=await sb.from('perfis').update({ ativo:l.querySelector('.ativo').checked, papel:papel, organizacoes:orgs }).eq('id',l.getAttribute('data-id'));
      aviso(u.error?(/organizacoes/.test(u.error.message||'')?'Falta rodar o arquivo supabase/organizacoes.sql no Supabase.':'Não foi possível salvar.'):'Salvo.'); };
    var ex=l.querySelector('.excluir'); if(ex) ex.onclick=async function(){
      var nome=(l.querySelector('.nome b')||{}).textContent||'esta pessoa';
      if(!await ftaConfirmar('Excluir de vez o acesso de '+nome+'?\n\nA conta some e não tem volta. Para voltar a ter acesso, será preciso criar um acesso novo.\n\nPara só bloquear por um tempo, use Cancelar e desmarque "Liberado".')) return;
      ex.disabled=true; var r2=await sb.functions.invoke('criar-acesso',{ body:{ acao:'excluir', id:l.getAttribute('data-id') } });
      if(r2.error){ ex.disabled=false; var msg='Não foi possível excluir.'; try{ if(r2.error.context&&r2.error.context.status===404) msg='A função ainda não foi ativada no Supabase.'; else if(r2.error.context){ var j=await r2.error.context.json(); if(j&&j.erro) msg=j.erro; } }catch(e){} aviso(msg); return; }
      aviso('Acesso excluído.'); carregarAcessos();
    }; });
}
function slugPerfil(t){ return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,40); }
function quadroAcessos(pessoas){
  var el=document.getElementById('quadroAc'); if(!el) return;
  var tools=FERR.filter(function(f){ return f.arquivo && !f.soBispado; });
  if(!PESSOA_MODO){ el.innerHTML='<h2>Quem acessa o quê</h2><p class="nota">Para liberar ferramenta por pessoa, rode uma vez no Supabase (SQL Editor) o arquivo <b>supabase/acessos pessoais.sql</b> e recarregue o site.</p>'; return; }
  var h='<h2>Quem acessa o quê</h2><p class="nota">Marque o que cada pessoa pode abrir. O Bispado sempre acessa tudo, e Comunicação é só dele. A mudança vale na hora, no banco de dados; o menu da pessoa muda na próxima vez que ela entrar.</p><div class="tabela"><table class="mat"><thead><tr><th>Nome</th><th><span>Liberado</span></th>'+tools.map(function(f){ return '<th title="'+esc(f.nome)+'"><span>'+esc(f.curto)+'</span></th>'; }).join('')+'</tr></thead><tbody>';
  (pessoas||[]).forEach(function(p){
    var bisp=p.papel==='bispado', self=p.id===U.id, ap=ACES_PES[p.id]||[];
    h+='<tr><th scope="row"><b>'+esc(p.nome||p.email)+(self?' (você)':'')+'</b><span class="nota" style="display:block;margin:0">'+esc(p.email||'')+'</span></th>'+
      '<td><input type="checkbox" data-lib="'+esc(p.id)+'"'+(p.ativo?' checked':'')+(self?' disabled':'')+' aria-label="Liberado: '+esc(p.nome||p.email)+'"></td>'+
      tools.map(function(f){ return '<td><input type="checkbox" data-u="'+esc(p.id)+'" data-f="'+esc(f.id)+'"'+((bisp||ap.indexOf(f.id)>=0)?' checked':'')+(bisp?' disabled':'')+' aria-label="'+esc((p.nome||p.email)+' — '+f.nome)+'"></td>'; }).join('')+'</tr>';
  });
  h+='</tbody></table></div>';
  el.innerHTML=h;
  el.querySelector('table').onchange=async function(ev){
    var c=ev.target; if(c.tagName!=='INPUT') return;
    var antes=!c.checked, r;
    if(c.hasAttribute('data-lib')){ r=await sb.from('perfis').update({ ativo:c.checked }).eq('id',c.getAttribute('data-lib')); }
    else {
      var u=c.getAttribute('data-u'), f=c.getAttribute('data-f');
      r=c.checked ? await sb.from('acessos_pessoa').insert({ usuario:u, app:f }) : await sb.from('acessos_pessoa').delete().eq('usuario',u).eq('app',f);
      if(!r.error){ var l=ACES_PES[u]=ACES_PES[u]||[]; var i=l.indexOf(f); if(c.checked&&i<0) l.push(f); if(!c.checked&&i>=0) l.splice(i,1); }
    }
    if(r.error){ c.checked=antes; aviso('Não foi possível salvar.'); } else aviso('Salvo.');
  };
}
async function carregarAtividade(){
  var el=document.getElementById('listaAt'); if(!el) return;
  var usr=window.__ativUsr||'';
  var q=sb.from('auditoria').select('quando,usuario,app,acao').order('quando',{ascending:false}).limit(300);
  if(usr) q=q.eq('usuario',usr);
  var r=await q;
  var p=await sb.from('perfis').select('id,nome,email');
  if(r.error){ el.innerHTML='<div class="vazio">Não foi possível carregar.</div>'; return; }
  var nomes={}; (p.data||[]).forEach(function(x){ nomes[x.id]=x.nome||x.email; });
  var fl=document.getElementById('filtroAt');
  if(!fl){ fl=document.createElement('div'); fl.id='filtroAt'; fl.style.cssText='margin:0 0 12px'; el.parentNode.insertBefore(fl,el); }
  if(!fl.getAttribute('data-ok')||fl.getAttribute('data-n')!==String((p.data||[]).length)){
    fl.setAttribute('data-ok','1'); fl.setAttribute('data-n',String((p.data||[]).length));
    fl.innerHTML='<label style="display:block;font-size:13px;color:var(--soft);margin-bottom:4px">Filtrar por pessoa</label><select id="atUsr" style="max-width:360px;width:100%;padding:9px 10px;border-radius:8px;border:1.5px solid var(--linha,#cdbf8d);font:inherit;background:var(--card,#fff);color:inherit"><option value="">Todas as pessoas</option>'+(p.data||[]).slice().sort(function(x,y){ return String(x.nome||x.email).localeCompare(String(y.nome||y.email),'pt-BR'); }).map(function(x){ return '<option value="'+esc(x.id)+'">'+esc(x.nome||x.email)+'</option>'; }).join('')+'</select>';
    var sel=document.getElementById('atUsr'); sel.value=usr; sel.onchange=function(){ window.__ativUsr=sel.value; carregarAtividade(); };
  }
  var rot={}; FERR.forEach(function(f){ rot[f.id]=f.nome; });
  var cnt=document.getElementById('atCnt'); if(!cnt){ cnt=document.createElement('div'); cnt.id='atCnt'; cnt.style.cssText='font-size:14px;margin:0 0 10px'; el.parentNode.insertBefore(cnt,el); }
  cnt.innerHTML='<b>'+r.data.length+'</b> '+(r.data.length===1?'registro':'registros')+(r.data.length>=300?' (limite dos últimos 300)':'')+(usr?' desta pessoa':'');
  if(!r.data.length){ el.innerHTML='<div class="vazio">'+(usr?'Esta pessoa não tem registros.':'Sem registros ainda.')+'</div>'; return; }
  el.innerHTML=r.data.map(function(a){ return '<div class="linha"><div class="nome"><b>'+esc(nomes[a.usuario]||'—')+'</b><span>'+esc(a.acao==='abriu'?'abriu':'salvou')+' · '+esc(rot[a.app]||a.app||'')+'</span></div><span style="font-size:13px;color:var(--soft)">'+esc(new Date(a.quando).toLocaleString('pt-BR'))+'</span></div>'; }).join('');
}
/* ---------- Bloqueio por PIN / biometria (neste aparelho) ---------- */
var BLQ_MIN=60000, saiuEm=0, emSessao=false;
function bk(k){ return 'fta_'+k+'_'+((U&&U.id)||''); }
function lsGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function lsSet(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
function lsDel(k){ try{ localStorage.removeItem(k); }catch(e){} }
function aB64(b){ var a=new Uint8Array(b),s=''; for(var i=0;i<a.length;i++) s+=String.fromCharCode(a[i]); return btoa(s); }
function deB64(s){ var b=atob(s),a=new Uint8Array(b.length); for(var i=0;i<b.length;i++) a[i]=b.charCodeAt(i); return a; }
function cryptoOk(){ return !!(window.crypto&&window.crypto.subtle); }
async function hashPin(pin,salt){ var k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']); return aB64(await crypto.subtle.deriveBits({name:'PBKDF2',salt:salt,iterations:100000,hash:'SHA-256'},k,256)); }
function temPin(){ return !!lsGet(bk('pin')); }
async function gravarPin(pin){ var salt=crypto.getRandomValues(new Uint8Array(16)); lsSet(bk('pin'),JSON.stringify({s:aB64(salt),h:await hashPin(pin,salt)})); }
async function conferePin(pin){ try{ var o=JSON.parse(lsGet(bk('pin'))); return (await hashPin(pin,deB64(o.s)))===o.h; }catch(e){ return false; } }
function bioDisponivel(){ return !!(window.PublicKeyCredential && navigator.credentials && window.isSecureContext); }
async function bioCadastrar(){
  try{
    var c=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:'Ferramentas da Ala'},user:{id:new TextEncoder().encode(String(U.id)),name:U.email||String(U.id),displayName:U.nome||U.email||'Usuário'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000,attestation:'none'}});
    lsSet(bk('bio'),aB64(c.rawId)); return true;
  }catch(e){ return false; }
}
async function bioVerificar(){
  try{
    var id=lsGet(bk('bio')); if(!id) return false;
    await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),allowCredentials:[{type:'public-key',id:deB64(id)}],userVerification:'required',timeout:60000}});
    return true;
  }catch(e){ return false; }
}
function fecharBloq(){ var d=document.getElementById('bloqueio'); if(d) d.remove(); }
function overlayBloq(html){ tirarAbertura(); fecharBloq(); var d=document.createElement('div'); d.className='bloqueio'; d.id='bloqueio'; d.setAttribute('role','dialog'); d.setAttribute('aria-modal','true'); d.innerHTML='<div class="marca" style="font-size:26px">FERRAMENTAS<br>DA ALA</div>'+html; document.body.appendChild(d); return d; }
function campoPin(id,rot){ return '<label class="bq-campo">'+rot+'<input type="password" id="'+id+'" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off"></label>'; }
/* Oferece a biometria uma vez (se disponivel, ainda nao ativada e nao recusada). Resolve true ao ativar. */
function ofertaBio(texto){
  return new Promise(function(res){
    if(!bioDisponivel()||lsGet(bk('bio'))||lsGet(bk('bionao'))){ res(false); return; }
    var dd=overlayBloq('<p class="nota">'+(texto||'Deseja entrar também com a biometria (digital ou rosto) deste aparelho?')+'</p><div class="erro" id="bqMsg" role="status"></div><div class="acoes" style="justify-content:center"><button class="btn" id="bqSim">Ativar biometria</button><button class="btn claro" id="bqNao">Agora não</button></div>');
    dd.querySelector('#bqNao').onclick=function(){ lsSet(bk('bionao'),'1'); fecharBloq(); res(false); };
    dd.querySelector('#bqSim').onclick=async function(){ if(await bioCadastrar()){ lsDel(bk('bionao')); fecharBloq(); res(true); } else dd.querySelector('#bqMsg').textContent='Não foi possível ativar agora. Você pode tentar depois em Configurações.'; };
  });
}
/* Pede o PIN (ou biometria). Resolve true ao liberar, false se a pessoa saiu da conta. */
function pedirDesbloqueio(){
  return new Promise(function(res){
    var bio=!!lsGet(bk('bio'))&&bioDisponivel(), falhas=0, ate=0, esq=false;
    var d=overlayBloq('<p class="nota">Digite seu PIN para continuar.</p>'+campoPin('bqPin','PIN')+'<div class="erro" id="bqMsg" role="status"></div><div class="acoes" style="justify-content:center"><button class="btn" id="bqOk">Entrar</button>'+(bio?'<button class="btn claro" id="bqBio">Usar biometria</button>':'')+'</div><button class="link" id="bqEsq">Esqueci o PIN</button>');
    var pin=d.querySelector('#bqPin'), msg=d.querySelector('#bqMsg');
    function liberar(){ fecharBloq(); res(true); }
    async function tentar(){
      var agora=Date.now(); if(agora<ate){ msg.textContent='Aguarde '+Math.ceil((ate-agora)/1000)+' s para tentar de novo.'; return; }
      var v=pin.value.trim(); if(v.length<4){ msg.textContent='Digite o PIN (4 a 6 números).'; return; }
      if(await conferePin(v)){ liberar(); return; }
      falhas++; pin.value=''; if(falhas>=5){ ate=Date.now()+30000; falhas=0; msg.textContent='PIN incorreto várias vezes. Aguarde 30 s.'; } else msg.textContent='PIN incorreto.';
    }
    d.querySelector('#bqOk').onclick=tentar;
    pin.addEventListener('keydown',function(e){ if(e.key==='Enter') tentar(); });
    var bb=d.querySelector('#bqBio'); if(bb){ bb.onclick=async function(){ if(await bioVerificar()) liberar(); else msg.textContent='Biometria não reconhecida. Use o PIN.'; }; }
    d.querySelector('#bqEsq').onclick=async function(){
      if(!esq){ esq=true; this.textContent='Toque de novo: isso sai da conta e apaga o PIN deste aparelho'; return; }
      lsDel(bk('pin')); lsDel(bk('bio')); fecharBloq(); await sair(); res(false);
    };
    setTimeout(function(){ if(bio&&bb) bb.click(); else pin.focus(); },150);
  });
}
/* Cria (modo 'novo') ou troca (modo 'trocar') o PIN. Resolve true se concluiu. */
function criarPinTela(modo){
  return new Promise(function(res){
    var troca=(modo==='trocar');
    var d=overlayBloq('<p class="nota">'+(troca?'Troque o PIN deste aparelho.':'Crie um PIN de 4 a 6 números. Ele será pedido sempre que você abrir o app neste aparelho.')+'</p>'+(troca?campoPin('bqAtual','PIN atual'):'')+campoPin('bqNovo','Novo PIN')+campoPin('bqRep','Repita o novo PIN')+'<div class="erro" id="bqMsg" role="status"></div><div class="acoes" style="justify-content:center"><button class="btn" id="bqOk">Salvar PIN</button>'+(troca?'<button class="btn claro" id="bqCancel">Cancelar</button>':'')+'</div>');
    var msg=d.querySelector('#bqMsg');
    async function oferecerBio(){ await ofertaBio('PIN salvo. Deseja entrar também com a biometria (digital ou rosto) deste aparelho?'); fecharBloq(); res(true); }
    d.querySelector('#bqOk').onclick=async function(){
      var n=d.querySelector('#bqNovo').value.trim(), r=d.querySelector('#bqRep').value.trim();
      if(troca&&!(await conferePin(d.querySelector('#bqAtual').value.trim()))){ msg.textContent='O PIN atual está incorreto.'; return; }
      if(!/^[0-9]{4,6}$/.test(n)){ msg.textContent='Use de 4 a 6 números.'; return; }
      if(n!==r){ msg.textContent='Os dois PINs não são iguais.'; return; }
      await gravarPin(n); await oferecerBio();
    };
    var c=d.querySelector('#bqCancel'); if(c) c.onclick=function(){ fecharBloq(); res(false); };
    setTimeout(function(){ var f=d.querySelector('input'); if(f) f.focus(); },150);
  });
}
async function exigirBloqueio(){
  if(DEMO||!U||!cryptoOk()) return true;
  if(!temPin()){ await criarPinTela('novo'); return true; }
  var ok=await pedirDesbloqueio();
  if(ok) await ofertaBio('Deseja entrar também com a biometria (digital ou rosto) deste aparelho? Assim você não precisa digitar o PIN.');
  return ok;
}
document.addEventListener('visibilitychange',function(){
  if(document.hidden){ saiuEm=Date.now(); return; }
  if(U&&!DEMO&&cryptoOk()&&saiuEm&&Date.now()-saiuEm>=BLQ_MIN&&temPin()&&!document.getElementById('bloqueio')){ saiuEm=0; pedirDesbloqueio(); }
});
/* ---------- Planilha única (Configurações, só Bispado): reaproveita a exportação e a importação de cada ferramenta ---------- */
var ABA_PREF = { lembre:'Lembre', reuniao:'Reunião', planejamento:'Planejamento', comunicacao:'Comunicação' };
function carregarXlsx(){
  return new Promise(function(res,rej){
    if(window.XLSX) return res();
    var u=['https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js','https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'],i=0;
    (function t(){ var s=document.createElement('script'); s.src=u[i]; s.onload=function(){ res(); }; s.onerror=function(){ i++; if(i<u.length) t(); else rej(new Error('Não foi possível carregar a biblioteca de planilha. Verifique a internet.')); }; document.head.appendChild(s); })();
  });
}
function esperarAte(cond,ms){ return new Promise(function(res){ var t0=Date.now(); (function p(){ var v=cond(); if(v) return res(v); if(Date.now()-t0>ms) return res(null); setTimeout(p,200); })(); }); }
function ferramentaOculta(f){
  return new Promise(function(res){
    var fr=document.createElement('iframe'); fr.setAttribute('aria-hidden','true'); fr.tabIndex=-1;
    fr.style.cssText='position:fixed;left:-9999px;top:0;width:1100px;height:900px;border:0;visibility:hidden';
    try{ sessionStorage.setItem(f.prefixo+'pin_ok','1'); sessionStorage.removeItem('fta_orgs'); }catch(e){}
    fr.onload=function(){ setTimeout(function(){ res(fr); },1800); };
    fr.src=f.arquivo; document.body.appendChild(fr);
  });
}
function bkDiasDesde(){ var t=parseInt(ls('fta_bk_json')||'0',10); return t? Math.floor((Date.now()-t)/86400000) : null; }
function ligarBackup(){
  var info=document.getElementById('bkInfo'); if(!info) return;
  var msg=document.getElementById('bkMsg'); function m(t){ msg.textContent=t; }
  var d=bkDiasDesde(); info.textContent='Um arquivo único com os dados de todas as ferramentas, para guardar fora do Supabase (por exemplo, no Google Drive). '+(d===null?'Nenhum backup baixado neste aparelho ainda.':'Último backup baixado neste aparelho: há '+d+' dia(s).');
  document.getElementById('bkBaixar').onclick=async function(){
    m('Baixando…');
    try{
      var r=await sb.from('dados_app').select('app,dados,versao'); if(r.error) throw r.error;
      var dt=new Date(), dia=dt.getFullYear()+'-'+('0'+(dt.getMonth()+1)).slice(-2)+'-'+('0'+dt.getDate()).slice(-2);
      var blob=new Blob([JSON.stringify({ tipo:'ferramentas-da-ala', gerado:dt.toISOString(), apps:r.data },null,1)],{type:'application/json'}), a=document.createElement('a');
      a.href=URL.createObjectURL(blob); a.download='Ferramentas da Ala - Backup '+dia+' '+('0'+dt.getHours()).slice(-2)+'-'+('0'+dt.getMinutes()).slice(-2)+'.json'; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },4000);
      ls('fta_bk_json',String(Date.now())); m('Backup baixado ('+r.data.length+' ferramentas). Guarde o arquivo no Google Drive.'); info.textContent=info.textContent.replace(/Último backup.*$|Nenhum backup.*$/,'Último backup baixado neste aparelho: agora.');
    }catch(e){ m('Não foi possível baixar: '+(e&&e.message?e.message:e)); }
  };
  var arq=document.getElementById('bkArq');
  document.getElementById('bkRestaurar').onclick=function(){ arq.click(); };
  arq.onchange=async function(){
    var fl=arq.files[0]; arq.value=''; if(!fl) return;
    try{
      var j=JSON.parse(await fl.text()); if(j.tipo!=='ferramentas-da-ala'||!Array.isArray(j.apps)) throw new Error('arquivo não é um backup desta ferramenta');
      if(!await ftaConfirmar('Restaurar o backup de '+(j.gerado||'').slice(0,10)+'? Os dados atuais de '+j.apps.length+' ferramenta(s) serão substituídos (a versão atual fica no histórico).')) return;
      for(var i=0;i<j.apps.length;i++){ var x=j.apps[i], cur=await sb.from('dados_app').select('versao').eq('app',x.app).maybeSingle();
        var w=cur.data? await sb.from('dados_app').update({ dados:x.dados, versao:cur.data.versao+1 }).eq('app',x.app) : await sb.from('dados_app').insert({ app:x.app, dados:x.dados, versao:1 });
        if(w.error) throw w.error; }
      m('Backup restaurado. Atualizando…'); setTimeout(function(){ location.reload(); },1200);
    }catch(e){ m('Não foi possível restaurar: '+(e&&e.message?e.message:e)); }
  };
  document.getElementById('hiListar').onclick=async function(){
    var id=document.getElementById('hiFerr').value, box=document.getElementById('hiLista'); box.textContent='Carregando…';
    var r=await sb.from('dados_historico').select('id,criado_em,versao').eq('app',id).order('criado_em',{ascending:false}).limit(40);
    if(r.error){ box.innerHTML='<p class="nota">Histórico indisponível. Rode no Supabase o arquivo <b>supabase/historico.sql</b> (uma vez).</p>'; return; }
    if(!r.data.length){ box.innerHTML='<p class="nota">Ainda não há versões guardadas desta ferramenta.</p>'; return; }
    box.innerHTML=r.data.map(function(v){ var d=new Date(v.criado_em); return '<div class="acoes" style="align-items:center;margin:4px 0"><span style="flex:1">'+esc(d.toLocaleDateString('pt-BR')+' às '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}))+'</span><button class="btn claro" data-rest="'+v.id+'">Restaurar</button></div>'; }).join('');
    [].forEach.call(box.querySelectorAll('[data-rest]'),function(b){ b.onclick=async function(){
      if(!await ftaConfirmar('Voltar esta ferramenta para a versão escolhida? O estado atual também fica guardado no histórico.')) return;
      try{
        var h=await sb.from('dados_historico').select('dados').eq('id',b.getAttribute('data-rest')).single(); if(h.error) throw h.error;
        var cur=await sb.from('dados_app').select('versao').eq('app',id).maybeSingle();
        var w=await sb.from('dados_app').update({ dados:h.data.dados, versao:(cur.data?cur.data.versao:0)+1 }).eq('app',id); if(w.error) throw w.error;
        m('Versão restaurada. Atualizando…'); setTimeout(function(){ location.reload(); },1200);
      }catch(e){ m('Não foi possível restaurar: '+(e&&e.message?e.message:e)); }
    }; });
  };
}
function ferrCentral(){ return FERR.filter(function(f){ return f.arquivo && ABA_PREF[f.id]; }); }
async function exportarCentral(msg){
  await carregarXlsx();
  var U2=XLSX.utils.book_new(), vazias=[], erros=[], n=0;
  var lista=ferrCentral();
  for(var i=0;i<lista.length;i++){
    var f=lista[i]; msg('Lendo '+f.nome+'… ('+(i+1)+' de '+lista.length+')');
    try{
      await preparar(f);
      var fr=await ferramentaOculta(f), w=fr.contentWindow, blob=null;
      w.confirm=function(){ return true; }; w.alert=function(){};
      w.salvarArquivo=function(nome,b){ blob=b; return Promise.resolve({ ok:true }); };
      var btn=w.document.getElementById('btnExcel');
      if(!btn){ fr.remove(); erros.push(f.nome); continue; }
      var st0=w.document.getElementById('statusMsg'); if(st0) st0.textContent='';
      btn.click();
      await esperarAte(function(){ if(blob) return true; var t=st0?st0.textContent:''; return (t && !/^Gerando/i.test(t)) ? true : null; },45000);
      if(!blob) await new Promise(function(r){ setTimeout(r,400); });
      var buf=blob ? await new Response(blob).arrayBuffer() : null;
      fr.remove();
      if(!buf){ vazias.push(f.nome); continue; }
      var wb=XLSX.read(buf,{type:'array'});
      wb.SheetNames.forEach(function(nome){ var nm=(ABA_PREF[f.id]+' - '+nome).slice(0,31); XLSX.utils.book_append_sheet(U2,wb.Sheets[nome],nm); n++; });
    }catch(e){ erros.push(f.nome); }
  }
  try{
    msg('Lendo o histórico de inscritos…');
    var hh=await sb.from('historico_participacao').select('nome,origem,evento,tipo_evento,data_evento,inscrito_em').order('data_evento',{ascending:false,nullsFirst:false}).order('nome').limit(20000);
    if(hh.error){ erros.push('Histórico de inscritos (rode no Supabase o arquivo "reaproveitar dados e historico.sql")'); }
    else if(hh.data.length){
      var fd=function(x){ if(!x) return ''; var p=String(x).slice(0,10).split('-'); return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:''; };
      var rowsH=[['NOME','EVENTO','TIPO','DATA DO EVENTO','INSCRITO EM']].concat(hh.data.map(function(x){ return [x.nome,x.evento,x.tipo_evento,fd(x.data_evento),fd(x.inscrito_em)]; }));
      var wsH=XLSX.utils.aoa_to_sheet(rowsH); wsH['!cols']=[{wch:34},{wch:34},{wch:22},{wch:16},{wch:14}];
      XLSX.utils.book_append_sheet(U2,wsH,'Histórico de inscritos'); n++;
    }
  }catch(e){ erros.push('Histórico de inscritos'); }
  if(!n) throw new Error('Não há dados salvos nas ferramentas para exportar.');
  var d=new Date(), dia=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
  var nome='Ferramentas da Ala - Dados '+dia+' '+('0'+d.getHours()).slice(-2)+'-'+('0'+d.getMinutes()).slice(-2)+'.xlsx';
  var out=XLSX.write(U2,{bookType:'xlsx',type:'array'});
  var b=new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}), a=document.createElement('a');
  a.href=URL.createObjectURL(b); a.download=nome; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },4000);
  return { nome:nome, abas:n, vazias:vazias, erros:erros };
}
async function importarCentral(arquivo,modo,msg){
  await carregarXlsx();
  var wb=XLSX.read(await arquivo.arrayBuffer(),{type:'array'}), rel=[], algum=false;
  var lista=ferrCentral();
  for(var i=0;i<lista.length;i++){
    var f=lista[i], pref=ABA_PREF[f.id]+' - ';
    var abas=wb.SheetNames.filter(function(s){ return s.indexOf(pref)===0; });
    if(!abas.length) continue;
    algum=true; msg('Importando '+f.nome+'…');
    try{
      var wf=XLSX.utils.book_new(); abas.forEach(function(s){ XLSX.utils.book_append_sheet(wf,wb.Sheets[s],s.slice(pref.length)); });
      var out=XLSX.write(wf,{bookType:'xlsx',type:'array'});
      await preparar(f);
      var fr=await ferramentaOculta(f), w=fr.contentWindow;
      w.confirm=function(){ return true; }; w.alert=function(){};
      if(typeof w.escolherModoImportacao==='function') w.escolherModoImportacao=function(){ return Promise.resolve(modo); };
      if(typeof w.dialogo==='function') w.dialogo=function(c){ var bt=((c&&c.botoes)||[]).filter(function(x){ return x.valor===modo; })[0]; return Promise.resolve(bt?bt.valor:null); };
      var inp=w.document.getElementById('inputPlanilha'), st=w.document.getElementById('statusMsg');
      if(!inp){ fr.remove(); rel.push(f.nome+': sem importação'); continue; }
      if(st) st.textContent='';
      var dt=new w.DataTransfer(); dt.items.add(new w.File([out],'planilha.xlsx',{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})); inp.files=dt.files;
      inp.dispatchEvent(new w.Event('change',{bubbles:true}));
      var fim=await esperarAte(function(){ var t=st?st.textContent:''; return t && !/^Lendo planilha/i.test(t) ? t : null; },40000);
      await new Promise(function(r){ setTimeout(r,600); });
      fr.remove();
      if(!DEMO){ ls('fta_sujo_'+f.id,'1'); await enviar(f,false); }
      rel.push(f.nome+': '+(fim||'sem resposta da ferramenta'));
    }catch(e){ rel.push(f.nome+': erro ('+(e&&e.message?e.message:e)+')'); }
  }
  if(!algum) throw new Error('A planilha não tem abas das ferramentas. Use uma planilha exportada daqui (abas começam com Lembre, Reunião, Planejamento ou Comunicação).');
  return rel;
}
async function sair(){
  await fecharFerramenta();
  if(!DEMO && sb){ await sb.auth.signOut(); }
  limparLocal(); try{ sessionStorage.removeItem('fta_demo'); }catch(e){}
  U=null; VISAO='inicio'; telaEntrada('entrar');
}
async function iniciarSessao(){ if(emSessao) return; emSessao=true; try{ await iniciarSessao2(); } finally{ emSessao=false; } }
async function iniciarSessao2(){
  if(DEMO){ var p=null; try{ p=sessionStorage.getItem('fta_demo'); }catch(e){} if(p){ U={ id:'demo', email:'demonstracao', nome:'Demonstração', papel:p, ativo:true }; lerCfgLocal(); desenhar(); } else telaEntrada('entrar'); return; }
  var s=await sb.auth.getSession();
  if(!s.data.session){ telaEntrada('entrar'); return; }
  var md=(s.data.session.user&&s.data.session.user.user_metadata)||{}; if(md.trocar_senha===true){ telaEntrada('nova'); return; }
  var r=await sb.from('perfis').select('*').eq('id',s.data.session.user.id).maybeSingle();
  if(r.error||!r.data){ telaEntrada('entrar','Não foi possível carregar seu perfil.'); return; }
  if(!r.data.ativo){ U=null; telaAguardando(); return; }
  U=r.data; if(!(await exigirBloqueio())) return; await carregarPermissoes(); await carregarCfgAla(); abrirPorLink(); desenhar();
}
if(!DEMO && sb){ sb.auth.onAuthStateChange(function(ev){ if(ev==='PASSWORD_RECOVERY'){ telaEntrada('nova'); } else if(ev==='SIGNED_IN' && !U){ iniciarSessao(); } else if(ev==='SIGNED_OUT' && U){ U=null; telaEntrada('entrar'); } }); }
if('serviceWorker' in navigator && location.protocol!=='file:'){ navigator.serviceWorker.register('sw.js').catch(function(){}); }
iniciarSessao();
})();
