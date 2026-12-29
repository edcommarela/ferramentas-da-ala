/* Busca de nomes: memória do campo + banco do Lembre de Mim. Liga-se sozinho aos campos que pedem nome de pessoa. */
(function(){
  var MEM='fta_nomes_mem', INCL=/nome completo|nome do contato|nome de quem|assinatura.*nome|respons[aá]vel|presid|dirig|orador|discursante|professor|ora[cç][aã]o|pensamento|testemunha|integrante|regente|organista|quem batiza|quem convida|mentor|l[ií]der|convidad/i,
      EXCL=/reuni[aã]o|evento|atividade|caravana|grupo|hino|[aá]rea|classe|t[ií]tulo|arquivo|etiqueta|local|tarefa|hor[aá]rio/i, n=0;
  function lerMem(){try{return JSON.parse(localStorage.getItem(MEM)||'{}')}catch(e){return {}}}
  function lembre(){try{var a=JSON.parse(localStorage.getItem('lembrados_ausentes_cadastro')||'[]');if(!Array.isArray(a))return [];
    var s={};a.forEach(function(p){var t=[p&&p.nome,p&&p.sobrenome].filter(Boolean).join(' ').trim();if(t)s[t]=1});return Object.keys(s).sort(function(x,y){return x.localeCompare(y,'pt-BR')})}catch(e){return []}}
  function rotulo(el){var r=el.getAttribute('aria-label')||'';if(el.id){var l=document.querySelector('label[for="'+el.id+'"]');if(l)r+=' '+l.textContent}
    if(!r.trim()){var f=el.closest('.field,div');var l2=f&&f.querySelector('label');if(l2)r=l2.textContent}return r+' '+(el.placeholder||'')}
  function chave(el){return location.pathname.split('/').pop()+':'+String(el.id||el.getAttribute('data-k')||el.getAttribute('data-ak')||rotulo(el)).replace(/[0-9a-f]{6,}|\d+/g,'#').slice(0,60)}
  function opcoes(k){var m=lerMem()[k]||[],o={},r=[];m.concat(lembre()).forEach(function(v){if(!o[v]){o[v]=1;r.push(v)}});return r}
  function ligar(el){
    if(el.dataset.fnLigado||el.type!=='text'||el.readOnly||el.disabled)return;
    var t=rotulo(el);if(!INCL.test(t)||EXCL.test(t)||el.hasAttribute('data-sem-nomes'))return;
    el.dataset.fnLigado='1';var k=chave(el),dl;
    if(el.getAttribute('list')&&document.getElementById(el.getAttribute('list'))){dl=document.getElementById(el.getAttribute('list'));
      el.addEventListener('focus',function(){var tem={};[].forEach.call(dl.options,function(o){tem[o.value]=1});lembre().forEach(function(v){if(!tem[v]){var o=document.createElement('option');o.value=v;dl.appendChild(o)}})});return}
    dl=document.createElement('datalist');dl.id='fn_dl_'+(++n);document.body.appendChild(dl);el.setAttribute('list',dl.id);el.setAttribute('autocomplete','off');
    var at=function(){dl.innerHTML='';opcoes(k).forEach(function(v){var o=document.createElement('option');o.value=v;dl.appendChild(o)})};at();el.addEventListener('focus',at);
    el.addEventListener('change',function(){var v=el.value.trim();if(!v)return;var m=lerMem();m[k]=[v].concat((m[k]||[]).filter(function(x){return x!==v})).slice(0,8);try{localStorage.setItem(MEM,JSON.stringify(m))}catch(e){}})
  }
  function varre(raiz){[].forEach.call((raiz||document).querySelectorAll('input[type=text]'),ligar)}
  function ini(){varre();try{new MutationObserver(function(ms){ms.forEach(function(m){[].forEach.call(m.addedNodes,function(x){if(x.nodeType===1){if(x.tagName==='INPUT')ligar(x);else varre(x)}})})}).observe(document.body,{childList:true,subtree:true})}catch(e){}}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ini);else ini();
})();
