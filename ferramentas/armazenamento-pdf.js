/* Estoque da Família — relatórios em PDF (jsPDF). Só desenha: recebe os dados já calculados.
   window.ftaArmPdf.relatorio(d)  -> jsPDF (A4 retrato)
   window.ftaArmPdf.etiquetas(d, opc) -> jsPDF (A4 retrato, folha de etiquetas)
   Cabeçalho no padrão das atas: Igreja em caixa alta (dourado), título grande, divisória com losango, Estaca e Ala. */
(function(){
  var NAVY=[30,40,55],OURO=[169,129,46],TXT=[36,32,25],SOFT=[91,85,72],LINHA=[220,210,182],FUNDO=[242,236,220],OK=[47,107,79],RUIM=[155,68,54],ALERTA=[138,106,18];
  function novo(){return new window.jspdf.jsPDF({unit:'mm',format:'a4'})}
  function fc(doc,c){doc.setFillColor(c[0],c[1],c[2])}function tc(doc,c){doc.setTextColor(c[0],c[1],c[2])}function dc(doc,c){doc.setDrawColor(c[0],c[1],c[2])}
  function hoje(){var d=new Date(),p=function(n){return String(n).padStart(2,'0')};return p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear()}
  function losango(doc,x,y){fc(doc,OURO);dc(doc,OURO);doc.setLineWidth(0.35);doc.line(x-62,y,x-5,y);doc.line(x+5,y,x+62,y);doc.triangle(x-3,y,x,y-2.2,x+3,y,'F');doc.triangle(x-3,y,x,y+2.2,x+3,y,'F')}
  function cab(doc,d,titulo,compacto){
    var W=210,y;
    if(compacto){
      doc.setFont('times','bold');doc.setFontSize(7);tc(doc,[150,115,45]);doc.text('A IGREJA DE JESUS CRISTO DOS SANTOS DOS ÚLTIMOS DIAS',W/2,9,{align:'center'});
      doc.setFontSize(16);tc(doc,NAVY);doc.text(titulo,W/2,16,{align:'center'});
      losango(doc,W/2,19.2);
      var l=[d.estaca,d.ala].filter(Boolean).join('          ');
      if(l){doc.setFont('times','bolditalic');doc.setFontSize(9);tc(doc,[95,72,32]);doc.text(l,W/2,24,{align:'center'})}
      return 36;
    }
    if(d.logo){try{doc.addImage(d.logo,'PNG',16,9,19,19)}catch(e){}}
    doc.setFont('times','bold');doc.setFontSize(8.5);tc(doc,[150,115,45]);doc.text('A IGREJA DE JESUS CRISTO DOS SANTOS DOS ÚLTIMOS DIAS',W/2,15,{align:'center'});
    y=15+3+8.5;doc.setFontSize(25);tc(doc,NAVY);doc.text(titulo,W/2,y+4,{align:'center'});
    y+=4+4.5;losango(doc,W/2,y+1);y+=7.5;
    var loc=[d.estaca,d.ala].filter(Boolean).join('          ');
    if(loc){var t=14;doc.setFont('times','bolditalic');doc.setFontSize(t);tc(doc,[95,72,32]);while(t>8&&doc.getTextWidth(loc)>150){t-=0.5;doc.setFontSize(t)}doc.text(loc,W/2,y,{align:'center'});y+=6}
    return y+4;
  }
  function rodape(doc,d,compacto){
    var n=doc.getNumberOfPages();
    for(var i=1;i<=n;i++){doc.setPage(i);doc.setFont('helvetica','normal');doc.setFontSize(7.5);tc(doc,[140,140,140]);
      doc.text('Desenvolvido por Commarela · emitido em '+hoje(),16,291);
      if(!compacto)doc.text('Página '+i+' de '+n,194,291,{align:'right'})}
  }
  function encolher(doc,txt,larg,maxT,minT){var t=maxT;doc.setFontSize(t);while(t>minT&&doc.getTextWidth(txt)>larg){t-=0.5;doc.setFontSize(t)}return t}

  /* ---------------- RELATÓRIO ---------------- */
  function relatorio(d){
    var doc=novo(),M=16,W=210,CW=W-2*M,y=cab(doc,d,'Estoque da Família',false);
    function nova(){doc.addPage();y=cab(doc,d,'Estoque da Família',true)}
    function cabe(h){if(y+h>282)nova()}
    function sec(t){cabe(14);doc.setFont('helvetica','bold');doc.setFontSize(12);tc(doc,NAVY);doc.text(t,M,y);dc(doc,OURO);doc.setLineWidth(0.5);doc.line(M,y+1.8,W-M,y+1.8);y+=8}
    function par(t,o){o=o||{};doc.setFont('helvetica',o.b?'bold':'normal');doc.setFontSize(o.t||9.5);tc(doc,o.c||TXT);var ls=doc.splitTextToSize(t,CW);cabe(ls.length*4.6);doc.text(ls,M,y);y+=ls.length*4.6+(o.e||0)}
    function tabela(cols,rows){
      function topo(){cabe(14);y+=0;fc(doc,FUNDO);doc.rect(M,y-4.6,CW,6.6,'F');doc.setFont('helvetica','bold');doc.setFontSize(8.5);tc(doc,SOFT);var x=M+1.5;cols.forEach(function(c){doc.text(c.t,c.al==='r'?x+c.w-3:x,y,{align:c.al==='r'?'right':'left'});x+=c.w});y+=5}
      topo();
      rows.forEach(function(r){
        if(y>281){nova();topo()}
        var x=M+1.5;doc.setFont('helvetica','normal');doc.setFontSize(9);
        cols.forEach(function(c,i){var v=r[i],cor=TXT,neg=false;if(v&&typeof v==='object'){cor=v.c||TXT;neg=!!v.b;v=v.t}
          v=String(v==null?'':v);doc.setFont('helvetica',neg?'bold':'normal');tc(doc,cor);
          var tx=doc.splitTextToSize(v,c.w-3)[0];doc.text(tx,c.al==='r'?x+c.w-3:x,y,{align:c.al==='r'?'right':'left'});x+=c.w});
        dc(doc,LINHA);doc.setLineWidth(0.15);doc.line(M,y+1.8,W-M,y+1.8);y+=6});
      y+=3;
    }
    /* Resumo */
    sec('Resumo');
    par(d.familia,{e:1});par('Meta: '+d.metaNome+' ('+d.metaDias+' dias)',{b:1,e:2});
    /* barra de dias */
    cabe(22);var pc=Math.max(0,Math.min(1,d.dias/d.metaDias));
    doc.setFont('helvetica','bold');doc.setFontSize(10);tc(doc,NAVY);doc.text('Alimentos: '+d.diasTxt+' de '+d.metaDias+' dias',M,y);
    fc(doc,FUNDO);doc.roundedRect(M,y+2.5,CW,4.2,2,2,'F');if(pc>0){fc(doc,pc>=1?OK:OURO);doc.roundedRect(M,y+2.5,Math.max(4.2,CW*pc),4.2,2,2,'F')}
    y+=12;if(d.limitante){par('O que mais limita: '+d.limitante+'.',{c:SOFT,t:9,e:1})}
    if(d.agua){par('Água: '+d.agua,{e:1})}
    if(d.kit){par('Kit de 72 horas: '+d.kit,{e:1})}
    if(d.moch){par('Mochila de saída: '+d.moch,{e:1})}
    par('Vencendo nos próximos '+d.avisoDias+' dias: '+d.venc.length+(d.venc.length===1?' item.':' itens.'),{b:d.venc.length>0,c:d.venc.length?ALERTA:TXT,e:3});
    /* Falta comprar */
    sec('O que falta para a meta');
    if(d.falta.length){tabela([{t:'Item',w:74},{t:'Precisa',w:34,al:'r'},{t:'Tem',w:34,al:'r'},{t:'Falta',w:34,al:'r'}],d.falta.map(function(r){return [r[0],r[1],r[2],{t:r[3],c:RUIM,b:1}]}))}
    else par('Nenhum item em falta para esta meta.',{c:OK,b:1,e:3});
    /* Vencendo */
    sec('Vencendo nos próximos '+d.avisoDias+' dias');
    if(d.venc.length){tabela([{t:'Item',w:74},{t:'Quantidade',w:34,al:'r'},{t:'Validade',w:34,al:'r'},{t:'Situação',w:34,al:'r'}],d.venc.map(function(r){return [r[0],r[1],r[2],{t:r[3],c:r[4]?RUIM:ALERTA,b:1}]}))}
    else par('Nenhum lote vencendo neste prazo.',{c:OK,b:1,e:3});
    /* Todos os itens */
    sec('Todos os itens');
    d.grupos.forEach(function(g){cabe(22);doc.setFont('helvetica','bold');doc.setFontSize(9.5);tc(doc,OURO);doc.text(g.nome.toUpperCase(),M,y);y+=8;
      tabela([{t:'Item',w:62},{t:'Precisa',w:28,al:'r'},{t:'Tem',w:28,al:'r'},{t:'Validade',w:28,al:'r'},{t:'Situação',w:32,al:'r'}],g.itens.map(function(r){return [r[0],r[1],r[2],r[3],{t:r[4],c:r[5]==='ok'?OK:(r[5]==='aviso'?ALERTA:RUIM),b:1}]}))});
    /* Kit e mochila */
    (d.listas||[]).forEach(function(L){
      sec(L.titulo);if(L.resumo)par(L.resumo,{c:SOFT,t:9,e:2});
      L.grupos.forEach(function(g){cabe(16);doc.setFont('helvetica','bold');doc.setFontSize(9.5);tc(doc,OURO);doc.text(g.nome.toUpperCase(),M,y);y+=6;
        g.itens.forEach(function(it){cabe(6);dc(doc,NAVY);doc.setLineWidth(0.3);doc.rect(M+1,y-3.2,3.6,3.6);
          if(it.ok){doc.setFont('helvetica','bold');doc.setFontSize(9);tc(doc,OK);doc.text('x',M+2.05,y-0.1)}
          doc.setFont('helvetica','normal');doc.setFontSize(9.5);tc(doc,TXT);doc.text(it.t,M+7,y);
          if(it.v){doc.setFontSize(8.5);tc(doc,it.vr?RUIM:SOFT);doc.text(it.v,W-M,y,{align:'right'})}y+=5.4});y+=2});
    });
    if(d.fonte){cabe(16);y+=2;par(d.fonte,{c:SOFT,t:8})}
    rodape(doc,d,false);return doc;
  }

  /* ---------------- ETIQUETAS ---------------- */
  /* d.etiquetas: [{nome,qtd,rotulo:'Envasado'|'Compra',data,val,obs}]; opc.por: 8|14|21; opc.cab: true|false */
  function etiquetas(d,opc){
    opc=opc||{};var por=opc.por||14,usaCab=opc.cab!==false;
    var cfg={8:{c:2,l:4,h:62},14:{c:2,l:7,h:36.5},21:{c:3,l:7,h:36.5}}[por]||{c:2,l:7,h:36.5};
    var doc=novo(),W=210,w=cfg.c===3?66:99,x0=(W-w*cfg.c)/2,por1=cfg.c*cfg.l,y0;
    function pagina(){y0=usaCab?cab(doc,d,'Estoque da Família — Etiquetas',true):(297-cfg.h*cfg.l)/2;if(usaCab&&por===8)y0+=2}
    pagina();
    function branco(){return '____ / ____'}
    d.etiquetas.forEach(function(e,i){
      if(i>0&&i%por1===0){doc.addPage();pagina()}
      var k=i%por1,cx=x0+(k%cfg.c)*w,cy=y0+Math.floor(k/cfg.c)*cfg.h,p=cfg.c===3?2.6:4,g=por===8;
      dc(doc,[150,150,150]);doc.setLineWidth(0.2);if(doc.setLineDashPattern)doc.setLineDashPattern([1.2,1.2],0);doc.rect(cx,cy,w,cfg.h);if(doc.setLineDashPattern)doc.setLineDashPattern([],0);
      doc.setFont('helvetica','bold');tc(doc,NAVY);encolher(doc,e.nome.toUpperCase(),w-2*p,g?24:(cfg.c===3?12:16),g?12:8);doc.text(e.nome.toUpperCase(),cx+p,cy+(g?13:8.5));
      doc.setFontSize(g?20:(cfg.c===3?11:13));tc(doc,TXT);doc.text(e.qtd||'____________',cx+p,cy+(g?24:15));
      if(e.obs){doc.setFont('helvetica','normal');doc.setFontSize(g?9:7);tc(doc,ALERTA);doc.text(doc.splitTextToSize(e.obs,w-2*p)[0],cx+p,cy+(g?31:19.5))}
      var by=cy+cfg.h-(g?9:6.5);
      doc.setFont('helvetica','normal');doc.setFontSize(g?9:7);tc(doc,SOFT);doc.text(e.rotulo||'Envasado',cx+p,by-(g?6:4.4));doc.text('Validade',cx+w-p,by-(g?6:4.4),{align:'right'});
      doc.setFont('helvetica','bold');doc.setFontSize(g?16:(cfg.c===3?10:12.5));tc(doc,TXT);doc.text(e.data||branco(),cx+p,by+(g?3:1.6));doc.text(e.val||branco(),cx+w-p,by+(g?3:1.6),{align:'right'});
    });
    rodape(doc,d,true);return doc;
  }
  window.ftaArmPdf={relatorio:relatorio,etiquetas:etiquetas};
})();
