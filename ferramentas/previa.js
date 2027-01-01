/* Prévia fixa dos relatórios (padrão das ferramentas). window.ftaAbrirRelatorio(nome, blob, titulo, regen):
   mostra o PDF na prévia de fora, com Atualizar (refaz o relatório aberto) e Baixar PDF / Baixar e enviar.
   Se a página já tem a prévia das atas (#previaFixa), usa a mesma; senão cria uma no fim da tela. */
(function(){
  function $(i){return document.getElementById(i)}
  function garantirBox(){
    if($('previaFixa'))return;
    var st=document.createElement('style');
    st.textContent='#previaFixa{display:flex;flex-direction:column;background:var(--card,#fff);border:1px solid var(--line,#DCD2B6);border-radius:12px;overflow:hidden;margin:16px auto;max-width:900px;height:75vh}#previaFixa .pf-barra{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 12px;background:var(--paper-2,#F2ECDC);border-bottom:1px solid var(--line,#DCD2B6)}#previaFixa .pf-titulo{flex:1;min-width:120px;font-weight:600;color:var(--navy,#2C3A46);font-size:14px}#previaFixa .pf-corpo{flex:1;overflow:auto;padding:12px 8px;text-align:center;background:var(--paper-2,#F2ECDC);-webkit-overflow-scrolling:touch}#previaFixa canvas{display:block;margin:0 auto 12px;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.25);max-width:100%}#previaFixa .pf-msg{color:var(--ink-soft,#5B5548);font-size:14px;padding:24px 12px;line-height:1.5}#previaFixa button{font:inherit;font-weight:600;font-size:14px;padding:9px 14px;border-radius:9px;cursor:pointer;border:1px solid var(--gold,#A9812E);background:#fff;color:var(--navy,#2C3A46)}#previaFixa #pfAtualizar{background:var(--gold,#A9812E);color:#fff}#previaFixa button:disabled{opacity:.5}';
    document.head.appendChild(st);
    var b=document.createElement('section');b.id='previaFixa';b.setAttribute('aria-label','Pré-visualização do PDF');
    b.innerHTML='<div class="pf-barra"><span class="pf-titulo" id="pfTitulo">Pré-visualização do PDF</span><button type="button" id="pfAtualizar">Atualizar</button><button type="button" id="pfBaixar" disabled>Baixar PDF</button></div><div class="pf-corpo" id="pfCorpo"><div class="pf-msg">Toque em um relatório para ver aqui como ele vai ficar em PDF.</div></div>';
    document.body.appendChild(b);
  }
  function ld(src){return new Promise(function(ok,er){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=function(){er(new Error('falha ao carregar '+src))};document.head.appendChild(s)})}
  async function pdfjs(){
    if(window.pdfjsLib&&window.__pdfjsPronto)return;
    var base='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
    if(!window.pdfjsLib)await ld(base+'pdf.min.js');
    var r=await fetch(base+'pdf.worker.min.js');if(!r.ok)throw new Error('worker indisponível');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([await r.text()],{type:'text/javascript'}));window.__pdfjsPronto=true;
  }
  async function baixar(nome,blob){
    if(typeof window.salvarArquivo==='function'){try{var r=await window.salvarArquivo(nome,blob);if(typeof window.setStatus==='function')window.setStatus(r&&r.ok?'PDF gerado: '+nome:(r&&r.motivo==='declined'?'Download cancelado.':'Falha ao salvar o PDF.'))}catch(e){}return}
    try{if(window.__ftaEnviar&&navigator.canShare){var f=new File([blob],nome,{type:'application/pdf'});if(navigator.canShare({files:[f]})){await navigator.share({files:[f],title:nome});return}}}catch(e){if(e&&e.name==='AbortError')return}
    var u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000);
  }
  window.ftaAbrirRelatorio=async function(nome,blob,titulo,regen){
    garantirBox();window.__relRegen=regen||null;
    var corpo=$('pfCorpo');$('pfTitulo').textContent='Pré-visualização — '+(titulo||nome);
    var bx=$('pfBaixar');bx.disabled=false;bx.onclick=function(){baixar(nome,blob)};
    corpo.innerHTML='<div class="pf-msg">Montando a pré-visualização…</div>';
    try{$('previaFixa').scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}
    try{
      await pdfjs();
      var pdf=await window.pdfjsLib.getDocument({data:await blob.arrayBuffer()}).promise;corpo.innerHTML='';
      var larg=Math.min(corpo.clientWidth-16,820),dpr=window.devicePixelRatio||1;
      for(var i=1;i<=pdf.numPages;i++){var pg=await pdf.getPage(i),v0=pg.getViewport({scale:1}),vp=pg.getViewport({scale:(larg/v0.width)*dpr}),cv=document.createElement('canvas');cv.width=Math.floor(vp.width);cv.height=Math.floor(vp.height);cv.style.width=larg+'px';cv.style.height=Math.floor(vp.height/dpr)+'px';corpo.appendChild(cv);await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise}
    }catch(e){corpo.innerHTML='<div class="pf-msg">Não foi possível exibir a prévia aqui ('+((e&&e.message)||'erro')+'). Use "Baixar PDF".</div>'}
  };
  /* "Atualizar" refaz o relatório aberto; sem relatório aberto, segue o comportamento da página (ex.: a ata). */
  document.addEventListener('click',function(e){
    var t=e.target&&e.target.closest&&e.target.closest('#pfAtualizar');
    if(t&&typeof window.__relRegen==='function'){e.stopPropagation();e.preventDefault();var f=window.__relRegen;try{f()}catch(x){}}
  },true);
})();
