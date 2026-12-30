/* Lista de salvos padrão (mesmo visual do "Relatórios salvos" do Lembre de Mim).
   ftaSalvos.montar(el, { titulo, itens(), abrir(item), duplicar(item)?, excluir(ids)→removidos, restaurar(removidos)?, nota? })
   item = { id, data:'AAAA-MM-DD', titulo, sub } */
(function(){
'use strict';
var MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function br(d){var p=String(d||'').slice(0,10).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:''}
function css(){if(document.getElementById('fsvCss'))return;var s=document.createElement('style');s.id='fsvCss';s.textContent=
'.fsv{flex-basis:100%;border:1px solid var(--line);border-radius:10px;padding:10px 14px;background:var(--card,#fff);margin-top:14px}'
+'.fsv summary{cursor:pointer;font-weight:600;color:var(--navy)}'
+'.fsv-ferr{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:10px;font-size:12.5px;color:var(--ink-soft)}'
+'.fsv-ferr input[type=date],.fsv-ferr select{padding:5px 8px;border:1px solid var(--line);border-radius:6px;background:var(--paper);color:var(--ink);font-size:13px}'
+'.fsv button{font:inherit;font-size:12.5px;font-weight:600;padding:6px 10px;border-radius:6px;border:1px solid var(--line);background:var(--card,#fff);color:var(--navy);cursor:pointer}'
+'.fsv button.del{color:var(--danger)}'
+'.fsv-lista{margin-top:10px;display:flex;flex-direction:column;gap:6px;max-height:360px;overflow:auto}'
+'.fsv-mes{font-family:var(--font-display,serif);font-weight:700;color:var(--navy);border-bottom:1px solid var(--line);padding:6px 0 2px;font-size:15px;text-transform:capitalize}'
+'.fsv-lin{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--line);border-radius:7px;background:var(--paper);flex-wrap:wrap}'
+'.fsv-lin .nome{flex:1 1 160px;min-width:0;font-weight:600}.fsv-lin .quando{font-size:12px;color:var(--ink-soft)}'
+'.fsv-vazio{font-size:12.5px;color:var(--ink-soft);margin:0}'
+'.fsv-undo{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);background:#2C3A46;color:#fff;padding:10px 14px;border-radius:10px;font-size:13.5px;display:none;align-items:center;gap:12px;z-index:9999;box-shadow:0 4px 16px rgba(0,0,0,.3)}'
+'.fsv-undo button{background:#D8C48C;color:#231C0E;border:none;padding:6px 12px;border-radius:6px;font-weight:700;cursor:pointer}';
document.head.appendChild(s)}
var undoEl=null,undoT=null;
function undo(txt,fn){
  if(!undoEl){undoEl=document.createElement('div');undoEl.className='fsv-undo';undoEl.setAttribute('role','status');undoEl.innerHTML='<span></span><button type="button">Desfazer</button>';document.body.appendChild(undoEl)}
  undoEl.firstChild.textContent=txt;undoEl.style.display='flex';var b=undoEl.lastChild;
  b.onclick=function(){undoEl.style.display='none';clearTimeout(undoT);fn()};
  clearTimeout(undoT);undoT=setTimeout(function(){undoEl.style.display='none'},20000);
}
function montar(el,o){
  css();var aberto=false,ano='';
  var d=document.createElement('details');d.className='fsv';el.innerHTML='';el.appendChild(d);
  d.addEventListener('toggle',function(){aberto=d.open});
  function todos(){try{return (o.itens()||[]).filter(function(x){return x&&x.data}).sort(function(a,b){return b.data<a.data?-1:b.data>a.data?1:0})}catch(e){return []}}
  function atualizar(){
    var L=todos(),anos=[];L.forEach(function(x){var y=x.data.slice(0,4);if(anos.indexOf(y)<0)anos.push(y)});
    if(ano!=='todos'&&(!ano||anos.indexOf(ano)<0))ano=anos[0]||'todos';
    var V=ano==='todos'?L:L.filter(function(x){return x.data.slice(0,4)===ano});
    d.innerHTML='<summary>📂 '+esc(o.titulo)+' ('+L.length+')</summary>'
     +'<div class="fsv-ferr"><label>Ano <select class="fa">'+anos.map(function(y){return '<option'+(y===ano?' selected':'')+'>'+y+'</option>'}).join('')+'<option value="todos"'+(ano==='todos'?' selected':'')+'>Todos</option></select></label>'
     +'<label><input type="checkbox" class="ft"> Selecionar todos</label><label>Antes de <input type="date" class="fb"></label><button type="button" class="fs">Selecionar anteriores</button><button type="button" class="del fx">🗑 Excluir selecionados</button></div>'
     +'<div class="fsv-lista"></div>'+(o.nota?'<p class="fsv-vazio" style="margin-top:8px">'+esc(o.nota)+'</p>':'');
    d.open=aberto;var Li=d.querySelector('.fsv-lista');
    if(!V.length)Li.innerHTML='<p class="fsv-vazio">Nada salvo'+(ano!=='todos'?' em '+ano:'')+' ainda.</p>';
    var mes='';
    V.forEach(function(x){
      var m=x.data.slice(0,7);if(m!==mes){mes=m;var t=document.createElement('div');t.className='fsv-mes';t.textContent=MES[+m.slice(5)-1]+' de '+m.slice(0,4);Li.appendChild(t)}
      var l=document.createElement('div');l.className='fsv-lin';
      l.innerHTML='<input type="checkbox" class="fc" data-id="'+esc(x.id)+'" aria-label="Selecionar"><span class="nome">'+esc(x.dataTxt||br(x.data))+(x.titulo?' — '+esc(x.titulo):'')+'</span>'+(x.sub?'<span class="quando">'+esc(x.sub)+'</span>':'')
        +'<button type="button" data-a="abrir">Abrir</button>'+(o.duplicar?'<button type="button" data-a="dup">Criar cópia</button>':'')+'<button type="button" class="del" data-a="del" aria-label="Excluir">🗑</button>';
      l.querySelector('[data-a=abrir]').onclick=function(){o.abrir(x)};
      var dp=l.querySelector('[data-a=dup]');if(dp)dp.onclick=function(){o.duplicar(x)};
      l.querySelector('[data-a=del]').onclick=function(){excluir([x.id])};
      Li.appendChild(l);
    });
    d.querySelector('.fa').onchange=function(){ano=this.value;aberto=true;atualizar()};
    d.querySelector('.ft').onchange=function(){var v=this.checked;[].forEach.call(d.querySelectorAll('.fc'),function(c){c.checked=v})};
    d.querySelector('.fs').onclick=function(){var lim=d.querySelector('.fb').value;if(!lim)return;[].forEach.call(d.querySelectorAll('.fc'),function(c){var it=L.filter(function(y){return String(y.id)===c.getAttribute('data-id')})[0];c.checked=!!it&&it.data<lim})};
    d.querySelector('.fx').onclick=function(){var ids=[].filter.call(d.querySelectorAll('.fc:checked'),function(){return 1}).map(function(c){return c.getAttribute('data-id')});if(!ids.length){alert('Selecione ao menos um item.');return}excluir(ids)};
  }
  async function excluir(ids){
    var L=todos(),alvo=L.filter(function(x){return ids.indexOf(String(x.id))>=0}).map(function(x){return x.id});
    if(!alvo.length)return;
    if(!await ftaConfirmar('Excluir '+alvo.length+' item(ns) de "'+o.titulo+'"?'+(o.restaurar?'':' Não dá para desfazer.')))return;
    Promise.resolve(o.excluir(alvo)).then(function(rem){aberto=true;atualizar();
      if(o.restaurar&&rem&&rem.length)undo(rem.length+' item(ns) excluído(s).',function(){Promise.resolve(o.restaurar(rem)).then(function(){aberto=true;atualizar()})})});
  }
  atualizar();return {atualizar:function(){atualizar()}};
}
window.ftaSalvos={montar:montar};
})();
