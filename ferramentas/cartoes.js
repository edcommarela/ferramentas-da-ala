/* Padrão único dos submenus: põe ícone, título e descrição no formato dos cartões da página Bispado. */
(function(){
'use strict';
var I={
 users:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.2a3.2 3.2 0 010 6"/><path d="M18 14.8c1.9.7 3 2.4 3 5.2"/>',
 mais:'<circle cx="10" cy="8" r="3.2"/><path d="M4 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M19 8v6M16 11h6"/>',
 doc:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h6"/>',
 star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
 cal:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
 check:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 12.2l2.8 2.8L16 9.5"/>',
 livro:'<path d="M12 6.5C10 5 7 4.5 3.5 4.8v13.4c3.5-.3 6.5.2 8.5 1.8 2-1.6 5-2.1 8.5-1.8V4.8C17 4.5 14 5 12 6.5z"/><path d="M12 6.5V20"/>',
 casa:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
 lista:'<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
 graf:'<path d="M4 4v16h16"/><path d="M8.5 16v-4M13 16V8M17.5 16v-6"/>',
 gota:'<path d="M12 3.5c3.5 4.2 5.7 7 5.7 10a5.7 5.7 0 01-11.4 0c0-3 2.2-5.8 5.7-10z"/>',
 alvo:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.2"/><path d="M12 12h.01"/>',
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3"/>'
};
var M={
 ata_ati:['check','Ata, link e cartaz de confirmação'], ata_car:['users','Link, cartaz e lista de participantes'], atividades:['cal','Por datas ou semana típica'], aulas:['livro','Data, classe, aula e professor'], integracao:['users','Famílias responsáveis por data'], limpeza:['casa','Grupos por semana, com áreas'], w5h2:['lista','Plano de ação passo a passo'], hierarquia:['star','Organograma a partir do PDF de chamados'], ministracao:['users','Designações de ministração em PDF'], jmocas:['star','Ficha dos três pilares e trimestre'],
 ident:['check','Marcar os ausentes da semana'], cad:['mais','Incluir na lista de acompanhamento'], rel:['graf','Gráficos, PDF e planilha'],
 sac:['doc','Jejum, discursos e Primária'], bat:['gota','Programa, batizador e testemunhas'], ati:['cal','Registro de uma atividade'], cns:['doc','Assuntos, decisões e tarefas'], pre:['users','Assuntos, decisões e tarefas'], jov:['star','Assuntos, decisões e tarefas'], con:['mail','Data, local e tópicos em PDF'],
 fichas:['star','Ficha dos três pilares e trimestre'], crono:['cal','Por datas ou semana típica'], ata:['doc','Assuntos, decisões e tarefas'], metas:['alvo','Formulário e relatório mensal'],
 convite:['mail'], decisao:['doc'], convReadm:['mail'], decReadm:['doc'], discurso:['mic'], geral:['mail']
};
function svg(n){return '<svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(I[n]||I.doc)+'</svg>';}
function cartao(el,chave,t,d){
  var m=M[chave]||[]; el.classList.add('ft-cartao');
  var ic=document.createElement('span'); ic.className='ft-ic'; ic.innerHTML=svg(m[0]);
  t.classList.add('ft-t'); if(d){ d.classList.add('ft-d'); if(m[1]) d.textContent=m[1]; }
  return ic;
}
/* Botões: <b>título</b><span|small>descrição</span|small> */
function botoes(nav,attr,chaves){
  nav.classList.add('ft-grade');
  [].forEach.call(nav.children,function(b,i){
    var t=b.children[0], d=b.children[1], ic=cartao(b,chaves?chaves[i]:b.getAttribute(attr),t,d);
    var tx=document.createElement('span'); tx.className='ft-tx'; tx.appendChild(t); if(d) tx.appendChild(d);
    b.appendChild(ic); b.appendChild(tx);
  });
}
function cab(antes,t,d){ var c=document.createElement('div'); c.className='ft-cab'; c.innerHTML='<h1></h1><p></p>'; c.firstChild.textContent=t; c.lastChild.textContent=d; antes.parentNode.insertBefore(c,antes); }
var q=function(s){return document.querySelector(s);}, n;
if((n=q('#menuAta'))){ botoes(n,'data-vista'); if(/grupo=atividades/.test(location.search)) cab(n,'Caravanas ao Templo e Atividades da Ala','Escolha o que fazer.'); else cab(n,'Atas de Reunião','Escolha o modelo de ata.'); }
if((n=q('#menuLembre'))){ botoes(n,'data-vista'); cab(n,'Lembre de Mim','Presentes e ausentes.'); }
if((n=q('#menuCartas'))){
  botoes(n,'',[].map.call(document.querySelectorAll('input[name=tipoCarta]'),function(r){return r.value;}));
  var top=q('header.top'); top.parentNode.insertBefore(n,top.nextSibling); cab(n,'Comunicação','Cartas e convites formais.');
}
if((n=q('#menuBox .menu'))){ document.body.classList.add('ft-sempre'); botoes(n,'data-p'); cab(n,'Crianças e Jovens','Atividades, metas e cronograma.'); q('.topo-menu').remove(); }
if((n=q('#modeloGroup'))){
  n.classList.add('ft-grade');
  [].forEach.call(n.querySelectorAll('.radio-opt'),function(l){
    var r=l.querySelector('input'), tx=r.nextElementSibling, d=tx.querySelector('small');
    l.insertBefore(cartao(l,r.value,tx,d),r); /* o texto continua logo depois do input */
  });
  cab(n.closest('.tipo-header'),'Planejamento','Planos e cronogramas.');
}
})();
