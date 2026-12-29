/* Pergunta "Deseja salvar antes de sair?" — módulo compartilhado das ferramentas.
   Cada ferramenta chama ftaSaida.registrar({ salvar:function(){ return true|false|Promise }, ignorar:'seletor' }).
   O app (index) e os botões "← Menu/Voltar" chamam window.ftaGuardar(), que devolve Promise<boolean> (true = pode sair). */
/* Nome padrão dos arquivos salvos: "Ferramenta - Descrição AAAA-MM-DD HH-MM.ext" */
window.ftaNomeArq = function(ferr, desc, ext){
  var n = new Date(), p = function(x){ return String(x).padStart(2,'0'); };
  var s = n.getFullYear()+'-'+p(n.getMonth()+1)+'-'+p(n.getDate())+' '+p(n.getHours())+'-'+p(n.getMinutes());
  desc = String(desc||'').replace(/[\\\/:*?"<>|_]+/g,' ').replace(/\s+/g,' ').trim().slice(0,70);
  return ferr + (desc ? ' - '+desc : '') + ' ' + s + (ext ? '.'+ext : '');
};
(function(){
  var cfg = null, sujo = false;
  function filho(){ try{ return (cfg && cfg.filho && cfg.filho()) || null; }catch(e){ return null; } }
  function ativo(){ var f = filho(); if(f) return !!f.sujo(); return !!cfg && (cfg.sujo ? !!cfg.sujo() : sujo); }
  window.ftaSaida = {
    registrar: function(c){
      cfg = c || {};
      if(cfg.sujo) return;
      var ign = cfg.ignorar || '', som = cfg.somente || '';
      function marca(e){
        var t = e.target; if(!t || !t.closest) return;
        if(!t.closest('input,select,textarea,[contenteditable]')) return;
        if(t.closest('#pinOverlay,.fta-modal-saida') || (ign && t.closest(ign)) || (som && !t.closest(som))) return;
        if(t.type === 'search' || t.type === 'file') return;
        sujo = true;
      }
      document.addEventListener('input', marca, true);
      document.addEventListener('change', marca, true);
    },
    sujo: ativo,
    marcar: function(){ sujo = true; },
    limpar: function(){ var f = filho(); if(f) f.limpar(); sujo = false; },
    salvar: function(){ var f = filho(); if(f) return f.salvar(); return Promise.resolve(cfg && cfg.salvar ? cfg.salvar() : true); }
  };
  function modal(){
    return new Promise(function(res){
      var d = document.createElement('div'); d.className = 'fta-modal-saida';
      d.style.cssText = 'position:fixed;inset:0;background:rgba(20,30,45,.55);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit';
      d.innerHTML = '<div role="dialog" aria-modal="true" style="background:#fffdf7;color:#1c2b3a;border-radius:14px;padding:20px;max-width:380px;width:100%;box-shadow:0 10px 40px rgba(0,0,0,.35)">'
        + '<h3 style="margin:0 0 8px;font:600 19px Georgia,serif">Deseja salvar antes de sair?</h3>'
        + '<p style="margin:0 0 14px;font-size:14px;line-height:1.4">Há alterações que ainda não foram salvas.</p>'
        + '<div style="display:flex;flex-direction:column;gap:8px">'
        + '<button type="button" data-r="s" style="padding:11px;border-radius:9px;border:0;background:#1f3350;color:#fff;font:600 15px inherit;cursor:pointer">Salvar e sair</button>'
        + '<button type="button" data-r="n" style="padding:11px;border-radius:9px;border:1.5px solid #b9a56a;background:#fff;color:#1c2b3a;font:600 15px inherit;cursor:pointer">Sair sem salvar</button>'
        + '<button type="button" data-r="f" style="padding:11px;border-radius:9px;border:0;background:none;color:#1c2b3a;font:600 15px inherit;cursor:pointer;text-decoration:underline">Ficar</button></div></div>';
      document.body.appendChild(d);
      d.addEventListener('click', function(e){ var b = e.target.closest('[data-r]'); if(!b && e.target !== d) return; d.remove(); res(b ? b.getAttribute('data-r') : 'f'); });
      var p = d.querySelector('[data-r=s]'); if(p) p.focus();
    });
  }
  window.ftaGuardar = async function(){
    if(!ativo()) return true;
    var r = await modal();
    if(r === 'f') return false;
    if(r === 'n'){ window.ftaSaida.limpar(); return true; }
    var ok = true; try{ ok = await window.ftaSaida.salvar(); }catch(e){ ok = false; }
    if(ok === false) return false;
    window.ftaSaida.limpar(); return true;
  };
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('#voltarMenu,#voltarTipos');
    if(!b || b.__ftaOk || !ativo()) return;
    e.stopImmediatePropagation(); e.preventDefault();
    window.ftaGuardar().then(function(ok){ if(ok){ b.__ftaOk = true; b.click(); b.__ftaOk = false; } });
  }, true);
  window.addEventListener('beforeunload', function(e){ if(ativo()){ e.preventDefault(); e.returnValue = ''; } });
})();

/* Dentro do app, o botão "← Voltar" do app é o único: os botões "← Menu/Tipos/Eventos" da ferramenta ficam escondidos
   e o Voltar do app aciona o primeiro que estiver visível. Fora do app (link direto) nada muda. */
(function(){
  var SEL = '#evVoltar,#voltarAta,#voltarTipos,#voltarMenu', emb = false;
  try{ emb = window.parent !== window; }catch(e){}
  if(emb){
    var st = document.createElement('style');
    st.textContent = '#btnExcel,#btnImportarPlanilha,#btnImportar,#avisoBackup{display:none!important}' + /* a planilha é só a geral, em Configurações; a geral clica nestes botões por baixo, então eles continuam existindo */ SEL + '{position:absolute!important;width:1px!important;height:1px!important;margin:0!important;padding:0!important;opacity:0!important;overflow:hidden!important;pointer-events:none!important}';
    (document.head || document.documentElement).appendChild(st);
  }
  if(!window.ftaVoltar) window.ftaVoltar = function(){
    var bs = document.querySelectorAll(SEL);
    for(var i = bs.length - 1; i >= 0; i--){ /* do mais interno para o mais externo */
      if(bs[i].offsetParent !== null && !bs[i].disabled){ bs[i].click(); return true; }
    }
    return false;
  };
})();

/* Carrega o módulo "e enviar" (enviar.js) junto com este, para quem já usa saida.js. */
(function(){
  if(window.__ftaEnviarJs) return;
  var me = document.currentScript && document.currentScript.src;
  if(!me) return;
  var sc = document.createElement('script'); sc.src = me.replace(/saida\.js(\?.*)?$/, 'enviar.js'); document.head.appendChild(sc);
})();
