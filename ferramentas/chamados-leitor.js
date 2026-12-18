/* Lê o PDF "Membros com Chamados" do sistema da Igreja. Roda no aparelho; nada sai dele.
   Guarda só nome, organização, chamado e data de apoio (descarta sexo, idade e nascimento). */
(function(g){
'use strict';
var MES={jan:'01',fev:'02',mar:'03',abr:'04',mai:'05',jun:'06',jul:'07',ago:'08',set:'09',out:'10',nov:'11',dez:'12'};
function iso(t){ var m=String(t||'').trim().match(/^(\d{1,2})\s+([a-zç]{3})\.?\s+(\d{4})$/i); return m&&MES[m[2].toLowerCase()]?m[3]+'-'+MES[m[2].toLowerCase()]+'-'+('0'+m[1]).slice(-2):''; }
async function ler(pdfjs,buf){
  var doc=await pdfjs.getDocument({data:buf}).promise, linhas=[], temCab=false;
  for(var n=1;n<=doc.numPages;n++){
    var pg=await doc.getPage(n), vp=pg.getViewport({scale:1}), W=vp.width, H=vp.height, tc=await pg.getTextContent();
    var it=tc.items.filter(function(i){return i.str&&i.str.trim()}).map(function(i){return {x:i.transform[4]/W,y:H-i.transform[5],s:i.str.trim()}});
    if(it.some(function(i){return /^Chamado$/.test(i.s)})&&it.some(function(i){return /^Organiza/.test(i.s)})) temCab=true;
    var corte=H-30; it.forEach(function(i){ if(/^Contagem/.test(i.s)) corte=Math.min(corte,i.y-3); });
    it=it.filter(function(i){return i.y<corte});
    var anc=it.filter(function(i){return /^[MF]$/.test(i.s)&&i.x>.205&&i.x<.25&&i.y>H*.09}).sort(function(a,b){return a.y-b.y});
    anc.forEach(function(a,k){
      var y0=a.y-3, y1=k+1<anc.length?anc[k+1].y-3:1e9;
      var col=function(lo,hi){return it.filter(function(i){return i.y>=y0&&i.y<y1&&i.x>=lo&&i.x<hi}).sort(function(p,q){return Math.round(p.y/4)-Math.round(q.y/4)||p.x-q.x}).map(function(i){return i.s}).join(' ').replace(/\s+/g,' ').trim()};
      linhas.push({nomeBruto:col(0,.2),org:col(.395,.538),cargo:col(.538,.735),desde:iso(col(.735,.84))});
    });
  }
  return {linhas:linhas,ok:temCab&&linhas.length>0};
}
g.ChamadosLeitor={ler:ler};
})(window);
