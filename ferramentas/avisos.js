/* Avisos e perguntas do app, no lugar das janelas cinzas do navegador (alert e confirm).
   ftaConfirmar(texto, opcoes)  → Promise<boolean>   (use com await)
   ftaAviso(texto)              → mostra um aviso e some sozinho
   window.alert passa a usar ftaAviso; window.confirm não pode ser trocado direto (é síncrono), por isso as chamadas usam ftaConfirmar. */
(function(){
  if(window.ftaConfirmar) return;
  var css = '.fta-av-fundo{position:fixed;inset:0;z-index:100000;background:rgba(20,34,74,.5);display:flex;align-items:center;justify-content:center;padding:16px}' +
    '.fta-av-cx{background:#fff;color:#2c3a46;border-radius:14px;max-width:420px;width:100%;max-height:86vh;overflow:auto;padding:18px 18px 14px;box-shadow:0 10px 30px rgba(0,0,0,.35);font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}' +
    '.fta-av-cx h2{margin:0 0 8px;font:700 18px/1.25 Georgia,serif;color:#14224a}' +
    '.fta-av-cx p{margin:0 0 8px}.fta-av-cx ul{margin:4px 0 10px 18px;padding:0}' +
    '.fta-av-bt{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:12px}' +
    '.fta-av-bt button{font:700 14px system-ui,sans-serif;border-radius:9px;padding:11px 16px;cursor:pointer;min-height:44px}' +
    '.fta-av-sec{background:#fff;color:#14224a;border:1px solid #c8a95a}.fta-av-pri{background:#14224a;color:#fff;border:1px solid #14224a}.fta-av-per{background:#9b4436;color:#fff;border:1px solid #9b4436}' +
    '.fta-av-toast{position:fixed;left:12px;right:12px;bottom:14px;z-index:100001;background:#14224a;color:#fff;padding:12px 14px;border-radius:10px;font:600 14px/1.4 system-ui,sans-serif;text-align:center;box-shadow:0 4px 16px rgba(0,0,0,.3);max-width:520px;margin:0 auto}';
  function estilo(){ if(document.getElementById('fta-av-css')) return; var s = document.createElement('style'); s.id = 'fta-av-css'; s.textContent = css; (document.head || document.documentElement).appendChild(s); }
  function el(t, c, x){ var e = document.createElement(t); if(c) e.className = c; if(x != null) e.textContent = x; return e; }

  /* Rótulos dos botões conforme o tipo de pergunta */
  function rotulos(txt){
    var t = String(txt || '');
    if(/mesmo assim/i.test(t) && /gerar/i.test(t)) return { ok:'Gerar assim mesmo', no:'Voltar e corrigir' };
    if(/^(Excluir|Apagar|Remover|Limpar)/i.test(t)) return { ok:t.split(/\s/)[0].replace(/^Limpar$/i, 'Limpar'), no:'Cancelar', perigo:true };
    if(/^Baixar/i.test(t)) return { ok:'Baixar', no:'Agora não' };
    if(/^Atualizar/i.test(t)) return { ok:'Atualizar', no:'Agora não' };
    if(/^Desativar/i.test(t)) return { ok:'Desativar', no:'Cancelar', perigo:true };
    if(/^Restaurar|^Voltar esta/i.test(t)) return { ok:'Restaurar', no:'Cancelar' };
    if(/^Carregar|Carregar os dados|Copiar da ata/i.test(t) || /Encontrei/i.test(t)) return { ok:'Sim', no:'Não' };
    return { ok:'Continuar', no:'Cancelar' };
  }
  /* Quebra o texto em título, parágrafos e lista (linhas que começam com •) */
  function montar(cx, txt){
    var blocos = String(txt || '').split(/\n\s*\n/), primeiro = true;
    blocos.forEach(function(b){
      var linhas = b.split('\n').map(function(l){ return l.trim(); }).filter(Boolean); if(!linhas.length) return;
      var itens = linhas.filter(function(l){ return /^[•\-\*]\s*/.test(l); });
      if(itens.length && itens.length === linhas.length){ var ul = el('ul'); itens.forEach(function(l){ ul.appendChild(el('li', '', l.replace(/^[•\-\*]\s*/, ''))); }); cx.appendChild(ul); return; }
      if(primeiro && linhas.join(' ').length <= 90 && blocos.length > 1){ cx.appendChild(el('h2', '', linhas.join(' ').replace(/:$/, ''))); primeiro = false; return; }
      cx.appendChild(el(primeiro && blocos.length === 1 && linhas.join(' ').length <= 70 ? 'h2' : 'p', '', linhas.join(' '))); primeiro = false;
    });
  }
  function caixa(txt, botoes){
    estilo();
    return new Promise(function(resolve){
      var fundo = el('div', 'fta-av-fundo'), cx = el('div', 'fta-av-cx'), bt = el('div', 'fta-av-bt'), anterior = document.activeElement;
      cx.setAttribute('role', 'alertdialog'); cx.setAttribute('aria-modal', 'true'); montar(cx, txt);
      function fechar(v){ document.removeEventListener('keydown', tecla, true); fundo.remove(); try{ if(anterior && anterior.focus) anterior.focus(); }catch(e){} resolve(v); }
      function tecla(e){ if(e.key === 'Escape'){ e.preventDefault(); fechar(false); } }
      var foco = null;
      botoes.forEach(function(b){ var x = el('button', b.cls, b.txt); x.type = 'button'; x.onclick = function(){ fechar(b.val); }; bt.appendChild(x); if(b.foco) foco = x; });
      cx.appendChild(bt); fundo.appendChild(cx); fundo.addEventListener('click', function(e){ if(e.target === fundo) fechar(false); });
      document.addEventListener('keydown', tecla, true); (document.body || document.documentElement).appendChild(fundo); if(foco) foco.focus();
    });
  }
  window.ftaConfirmar = function(txt, op){
    var r = rotulos(txt); op = op || {};
    var ok = op.ok || r.ok, no = op.cancel || r.no;
    return caixa(txt, [ { txt:no, val:false, cls:'fta-av-sec', foco:!!(r.perigo && !op.ok) }, { txt:ok, val:true, cls:r.perigo ? 'fta-av-per' : 'fta-av-pri', foco:!r.perigo } ]);
  };
  var toastTimer = null;
  window.ftaAviso = function(txt){
    estilo(); var t = String(txt == null ? '' : txt);
    if(t.length > 140 || /\n/.test(t)) return caixa(t, [ { txt:'Entendi', val:true, cls:'fta-av-pri', foco:true } ]);
    var velho = document.querySelector('.fta-av-toast'); if(velho) velho.remove(); clearTimeout(toastTimer);
    var x = el('div', 'fta-av-toast', t); x.setAttribute('role', 'status'); (document.body || document.documentElement).appendChild(x);
    toastTimer = setTimeout(function(){ x.remove(); }, 5000); return Promise.resolve(true);
  };
  window.alert = function(m){ window.ftaAviso(m); };
})();
