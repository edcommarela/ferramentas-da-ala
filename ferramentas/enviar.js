/* Botão "... e enviar": salva o PDF como sempre e também abre o compartilhamento do celular (WhatsApp etc.).
   Vale para qualquer ferramenta que use salvarArquivo(nome, blob). Se o celular bloquear o compartilhamento automático
   (isso acontece quando o PDF demora a ficar pronto), aparece um botão "Enviar pelo WhatsApp" para tocar. */
(function(){
  window.__ftaEnviarJs = true;
  window.ftaCompartilhar = async function(nome, blob){
    try{
      if(!navigator.share || !window.File) return 'indisponivel';
      var arq = new File([blob], nome, { type: blob.type || 'application/pdf' });
      if(navigator.canShare && !navigator.canShare({ files:[arq] })) return 'indisponivel';
      await navigator.share({ files:[arq], title: nome });
      return 'ok';
    }catch(e){ var n = e && e.name; return n === 'AbortError' ? 'cancelado' : n === 'NotAllowedError' ? 'bloqueado' : 'indisponivel'; }
  };
  var clickOrig = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function(){
    var a = this, args = arguments;
    if(window.__ftaEnviar && a.download && /^blob:/.test(a.href)){
      window.__ftaEnviar = false; var nome = a.download, url = a.href;
      fetch(url).then(function(r){ return r.blob(); }).then(function(b){
        return window.ftaCompartilhar(nome, b).then(function(c){ clickOrig.apply(a, args); if(c === 'bloqueado') botaoEnviar(nome, b); else if(c === 'indisponivel'){ try{ var m = document.createElement('div'); m.textContent = 'PDF salvo. Este aparelho não abriu o compartilhamento: envie o arquivo salvo pelo WhatsApp.'; m.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#14224a;color:#fff;padding:12px;text-align:center;font:600 14px sans-serif'; document.body.appendChild(m); setTimeout(function(){ m.remove(); }, 6000); }catch(e){} } });
      }).catch(function(){ clickOrig.apply(a, args); });
      return;
    }
    return clickOrig.apply(a, args);
  };
  function botaoEnviar(nome, blob){
    var el = document.createElement('div'); el.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#14224a;color:#fff;padding:12px 14px;display:flex;gap:10px;align-items:center;justify-content:center;box-shadow:0 -2px 12px rgba(0,0,0,.3);font:600 14px sans-serif';
    var t = document.createElement('span'); t.textContent = 'PDF salvo. Falta só enviar:';
    var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Enviar pelo WhatsApp'; b.style.cssText = 'background:#c8a95a;color:#14224a;border:0;border-radius:8px;padding:9px 14px;font:700 14px sans-serif';
    var x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.style.cssText = 'background:none;border:0;color:#fff;font-size:18px';
    b.onclick = async function(){ var r = await window.ftaCompartilhar(nome, blob); if(r !== 'bloqueado') el.remove(); };
    x.onclick = function(){ el.remove(); };
    el.append(t, b, x); document.body.appendChild(el);
  }
  function iniciar(){
    var orig = window.salvarArquivo;
    if(typeof orig === 'function' && !orig.__fta){
      window.salvarArquivo = async function(nome, blob){
        var env = window.__ftaEnviar; window.__ftaEnviar = false;
        var c = env ? await window.ftaCompartilhar(nome, blob) : null;
        var r = await orig.apply(this, arguments);
        if(env && r && r.ok){
          if(c === 'bloqueado') botaoEnviar(nome, blob);
          else if(c === 'indisponivel'){ try{ if(typeof setStatus === 'function') setStatus('PDF salvo. Este aparelho não abriu o compartilhamento: envie o arquivo salvo pelo WhatsApp.'); }catch(e){} }
        }
        return r;
      };
      window.salvarArquivo.__fta = true;
    }
    var ALVOS = [['#pfBaixar','Baixar e enviar'], ['#previaBaixar','Baixar e enviar'], ['#btnPdf','Gerar PDF e enviar'], ['#pdf','Gerar PDF e enviar'], ['#d1','Gerar e enviar'], ['#d2','Gerar e enviar'], ['[id^="pdf_"]','Gerar PDF e enviar'], ['#rCk','Gerar e enviar'], ['#rAu','Gerar e enviar'], ['#rIm','Gerar e enviar'], ['#rp','Gerar e enviar'], ['#rf','Gerar e enviar'], ['[id^="pc_"][id$="_rb"]','Gerar e enviar'], ['[id^="pc_"][id$="_rp"]','Gerar e enviar'], ['[id^="pc_"][id$="_ro"]','Gerar e enviar']];
    function por(){
      ALVOS.forEach(function(a){
        [].forEach.call(document.querySelectorAll(a[0]), function(b){
          if(!b.parentNode || b.__fta_env) return; b.__fta_env = true;
          var n = document.createElement('button'); n.type = 'button'; n.className = 'btn btn-outline fta-env'; n.textContent = a[1];
          n.addEventListener('click', function(){ if(b.disabled) return; window.__ftaEnviar = true; setTimeout(function(){ window.__ftaEnviar = false; }, 60000); b.click(); });
          b.parentNode.insertBefore(n, b.nextSibling);
          var sync = function(){ n.disabled = !!b.disabled; }; sync(); new MutationObserver(sync).observe(b, { attributes:true, attributeFilter:['disabled'] });
        });
      });
    }
    por(); new MutationObserver(por).observe(document.body, { childList:true, subtree:true });
  }
  if(document.readyState === 'complete') iniciar(); else window.addEventListener('load', iniciar);
})();
