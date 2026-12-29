/* Aba Histórico (só Bispado): tudo o que foi salvo nas ferramentas, do mais recente ao mais antigo. */
(function(){
  var FONTES=[
    {k:'ata_sud_historico',ferr:'reuniao',q:'vista=bispado&aba=sac',tipo:'Ata',rot:'Ata sacramental'},
    {k:'ata_sud_conselho_historico',ferr:'reuniao',q:'vista=bispado&aba=cns',tipo:'Ata',rot:'Ata de conselho'},
    {k:'ata_sud_bispado_historico',ferr:'reuniao',q:'vista=bispado&aba=bis',tipo:'Ata',rot:'Ata de bispado'},
    {k:'ata_sud_batismal_historico',ferr:'reuniao',tipo:'Ata',rot:'Ata batismal'},
    {k:'ata_sud_presidencia_historico',ferr:'reuniao',tipo:'Ata',rot:'Ata de presidência'},
    {k:'jov_ata_historico',ferr:'jovens',tipo:'Ata',rot:'Ata dos jovens'},
    {k:'planly_ata_atividade_historico',ferr:'planejamento',tipo:'Atividade',rot:'Atividade da ala'},
    {k:'planly_caravana_historico',ferr:'planejamento',tipo:'Atividade',rot:'Caravana ao Templo'},
    {k:'planly_historico',ferr:'planejamento',tipo:'Cronograma',rot:'Cronograma'},
    {k:'jov_planly_historico',ferr:'jovens',tipo:'Cronograma',rot:'Cronograma dos jovens'},
    {k:'ata_sud_convbat_historico',ferr:'reuniao',tipo:'Carta',rot:'Convite batismal'},
    {k:'ata_sud_convite_historico',ferr:'reuniao',tipo:'Carta',rot:'Convite para reunião'},
    {k:'carta_cm_historico',ferr:'comunicacao',tipo:'Carta',rot:'Carta ou convite'},
    {k:'ata_sud_cgeral_historico',ferr:'comunicacao',tipo:'Carta',rot:'Convite geral'},
    {k:'lembrados_historico',ferr:'lembre',tipo:'Lembre',rot:'Relatório de presença'}
  ];
  var TIPOS=['Tudo','Ata','Atividade','Cronograma','Carta','Lembre'], MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  var COR={Ata:['var(--bg-accent,#E6F1FB)','var(--text-accent,#0C447C)'],Atividade:['#EAF3DE','#27500A'],Cronograma:['#FAEEDA','#633806'],Carta:['#FBEAF0','#72243E'],Lembre:['#E1F5EE','#085041']};
  function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function br(d){var p=String(d||'').slice(0,10).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:''}
  function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
  function dia(x){var v=x.data||x.salvoEm||x._em||x.criadoEm;if(typeof v==='number')v=new Date(v).toISOString();return String(v||'').slice(0,10)}
  function extrair(src,dados){
    var out=[];
    FONTES.forEach(function(f){
      var raw=dados[f.k];if(!raw)return;var a;try{a=JSON.parse(raw)}catch(e){return}if(!Array.isArray(a))return;
      a.forEach(function(x){
        if(!x||typeof x!=='object')return;var d=x.dados||x,titulo=x.titulo||d.nome||d.titulo||d.nomeMembro||d.org||'',sub='';
        if(f.k==='ata_sud_historico'){titulo=({A:'Jejum e testemunhos',B:'Discursos',C:'Apresentação da Primária'})[x.tipoReuniao]||f.rot;sub=x.dirigidoPor?'Dirigida por '+x.dirigidoPor:''}
        else if(f.k==='carta_cm_historico'){titulo=x.nomeMembro||f.rot;sub=({convite:'Convite',decisao:'Decisão',convReadm:'Convite — restituição',decReadm:'Decisão — restituição',discurso:'Convite para discursar',geral:'Convite geral'})[x.tipoCarta]||''}
        else if(f.k==='lembrados_historico'){sub=(x.quantidadePresentes!=null?x.quantidadePresentes+' presentes':'')+(x.ausentes&&x.ausentes.length?' · '+x.ausentes.length+' ausentes':'')}
        var fx=f;if(f.k==='planly_historico'&&x.modelo==='aulas')fx=Object.assign({},f,{rot:'Cronograma de aulas'});
        out.push({f:fx,data:dia(x),titulo:titulo||f.rot,sub:sub,por:x._por||'',em:x._em||'',txt:norm([f.rot,titulo,sub,x._por].join(' '))})
      });
    });
    return out;
  }
  async function carregar(sb){
    var r=await sb.from('dados_app').select('app,dados');if(r.error)throw r.error;var L=[];
    (r.data||[]).forEach(function(l){L=L.concat(extrair(l.app,l.dados||{}))});
    L.sort(function(a,b){return a.data<b.data?1:a.data>b.data?-1:0});return L;
  }
  function montar(el,sb,abrir){
    var L=[],tipo='Tudo',busca='';
    el.innerHTML='<div class="vazio">Carregando…</div>';
    function pintar(){
      var V=L.filter(function(x){return (tipo==='Tudo'||x.f.tipo===tipo)&&(!busca||x.txt.indexOf(busca)>=0)}),h='',mes='';
      h+='<input type="search" id="hsBusca" placeholder="Buscar por nome, tema ou quem salvou" value="'+esc(busca)+'" style="width:100%;padding:10px 12px;border-radius:8px;border:1.5px solid var(--linha,#cdbf8d);font:inherit;background:var(--card,#fff);color:inherit;margin-bottom:10px">';
      h+='<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">'+TIPOS.map(function(t){var on=t===tipo;return '<button type="button" data-t="'+t+'" aria-pressed="'+on+'" style="font:inherit;font-size:13px;padding:6px 12px;border-radius:999px;border:1.5px solid var(--linha,#cdbf8d);cursor:pointer;'+(on?'background:var(--azul,#2C3A46);color:#fff;border-color:transparent':'background:var(--card,#fff);color:inherit')+'">'+t+'</button>'}).join('')+'</div>';
      if(!V.length)h+='<div class="vazio">Nada salvo'+(busca||tipo!=='Tudo'?' com esse filtro':' ainda')+'.</div>';
      else{h+='<div class="lista">';V.forEach(function(x,i){
        var m=x.data?MES[+x.data.slice(5,7)-1]+' de '+x.data.slice(0,4):'Sem data';
        if(m!==mes){mes=m;h+='<div style="padding:8px 14px;font-weight:700;text-transform:capitalize;border-bottom:1px solid var(--line,#ddd);background:var(--card,#fff)">'+esc(m)+'</div>'}
        var c=COR[x.f.tipo]||COR.Ata,quem=x.por?'Salvo por '+esc(x.por)+(x.em?' em '+br(x.em)+' '+new Date(x.em).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):''):'Quem salvou: não registrado';
        h+='<button type="button" data-i="'+L.indexOf(x)+'" style="all:unset;box-sizing:border-box;display:flex;gap:10px;align-items:center;padding:10px 14px;border-bottom:1px solid var(--line,#ddd);cursor:pointer;width:100%"><span style="flex:1;min-width:0"><b style="display:block">'+esc(x.titulo)+'</b><span style="font-size:13px;opacity:.75;display:block">'+esc([br(x.data),x.f.rot,x.sub].filter(Boolean).join(' · '))+'</span><span style="font-size:12.5px;opacity:.7;display:block">'+quem+'</span></span><span style="font-size:11px;padding:2px 9px;border-radius:999px;background:'+c[0]+';color:'+c[1]+'">'+esc(x.f.tipo)+'</span></button>'});h+='</div>'}
      el.innerHTML=h;
      var b=document.getElementById('hsBusca');if(b){b.oninput=function(){busca=norm(b.value.trim());var p=b.selectionStart;pintar();var n=document.getElementById('hsBusca');n.focus();try{n.setSelectionRange(p,p)}catch(e){}}}
      [].forEach.call(el.querySelectorAll('[data-t]'),function(x){x.onclick=function(){tipo=x.getAttribute('data-t');pintar()}});
      [].forEach.call(el.querySelectorAll('[data-i]'),function(x){x.onclick=function(){var it=L[+x.getAttribute('data-i')];abrir(it.f.ferr,it.f.q||'')}});
    }
    carregar(sb).then(function(r){L=r;pintar()},function(){el.innerHTML='<div class="vazio">Não foi possível carregar o histórico agora.</div>'});
  }
  window.ftaHist={montar:montar};
})();
