/* Gerador do currículo em PDF (uma página A4). Usado pelo formulário público e pela tela do Bispado.
   ftaCurriculo.gerar(tipo, dados) -> { doc, cabe, fonte }   (precisa do jsPDF carregado)
   ftaCurriculo.nomeArq(nome) -> "Autossuficiência - Currículo Nome AAAA-MM-DD HH-MM.pdf" */
(function(){
  var NAVY=[44,58,70], OURO=[169,129,46], TEXTO=[34,32,28], SOFT=[90,85,72];
  function limpa(t){ return String(t==null?'':t).replace(/[\r\t]+/g,' ').replace(/[^\u0000-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u20AC]/g,'').replace(/ {2,}/g,' ').trim(); }
  function linhas(t){ return String(t||'').split(/\n+/).map(limpa).filter(Boolean); }
  function lista(t){ return String(t||'').split(/[,;\n]+/).map(limpa).filter(Boolean); }
  function per(a,b){ a=limpa(a); b=limpa(b); return a&&b?a+' a '+b:(a||b); }
  function blocos(tipo,d){
    var B=[], S=function(titulo,itens){ if(itens.length) B.push({t:titulo,i:itens}); };
    var forma=(d.formacao||[]).filter(function(x){return limpa(x.curso)}).map(function(x){
      return {a:limpa(x.curso), b:limpa(x.inst), c:limpa(x.ano)}; });
    var cursos=(d.cursos||[]).filter(function(x){return limpa(x.nome)}).map(function(x){
      return {a:limpa(x.nome), b:limpa(x.inst), c:limpa(x.ano), bul:1}; });
    var idi=(d.idiomas||[]).filter(function(x){return limpa(x.nome)}).map(function(x){ return {a:limpa(x.nome)+(limpa(x.nivel)?' ('+limpa(x.nivel)+')':'')}; });
    var hab=lista(d.habilidades);
    if(tipo==='recolocacao'){
      if(limpa(d.resumo)) S('Resumo profissional',[{p:limpa(d.resumo)}]);
      S('Experiência profissional',(d.experiencias||[]).filter(function(x){return limpa(x.empresa)||limpa(x.cargo)}).map(function(x){
        return {a:limpa(x.cargo), b:limpa(x.empresa), c:per(x.inicio,x.fim), pts:linhas(x.realizacoes)}; }));
      S('Formação acadêmica',forma);
      S('Cursos e certificações',cursos);
      if(hab.length) B.push({t:'Habilidades',chips:hab,i:[]});
      S('Idiomas',idi.length?[{p:idi.map(function(x){return x.a}).join(' · ')}]:[]);
    }else{
      if(limpa(d.objetivo)) S('Objetivo',[{p:limpa(d.objetivo)}]);
      S('Formação',forma);
      S('Cursos',cursos);
      if(hab.length) B.push({t:'Habilidades',chips:hab,i:[]});
      S('Voluntariado e responsabilidades',(d.voluntariado||[]).filter(function(x){return limpa(x.funcao)}).map(function(x){
        return {a:limpa(x.funcao), b:limpa(x.local), c:limpa(x.periodo), pts:linhas(x.desc)}; }));
      S('Idiomas',idi.length?[{p:idi.map(function(x){return x.a}).join(' · ')}]:[]);
    }
    return B;
  }
  function desenhar(doc,tipo,d,fs,ex,topo){
    ex=ex||0; topo=topo||0; var W=210, M=18, LW=W-2*M, y=M+8+topo, B=blocos(tipo,d), lh=function(s){return s*0.3528*1.32}, CLARO=[227,216,181];
    doc.setFont('helvetica','bold'); doc.setFontSize(fs+11); doc.setTextColor.apply(doc,NAVY);
    var nome=limpa(d.nome)||'Seu nome';
    doc.splitTextToSize(nome,LW).forEach(function(l){ y+=lh(fs+11)*0.95; doc.text(l,M,y); });
    var sub=tipo==='recolocacao'?limpa(d.objetivo):'';
    if(sub){ doc.setFont('helvetica','bold'); doc.setFontSize(fs+1.5); doc.setTextColor.apply(doc,OURO); doc.splitTextToSize(sub,LW).forEach(function(l){ y+=lh(fs+1.5)+0.6; doc.text(l,M,y); }); }
    var ct=[limpa(d.cidade),limpa(d.tel),limpa(d.email),limpa(d.link)].filter(Boolean).join('  ·  ');
    if(ct){ doc.setFont('helvetica','normal'); doc.setFontSize(fs-1); doc.setTextColor.apply(doc,SOFT); doc.splitTextToSize(ct,LW).forEach(function(l){ y+=lh(fs-1)+0.6; doc.text(l,M,y); }); }
    y+=3; doc.setDrawColor(216,196,140); doc.setLineWidth(0.8); doc.line(M,y,W-M,y); y+=1;
    B.forEach(function(b){
      y+=lh(fs)+3.2+ex; doc.setFillColor(201,178,122); doc.rect(M,y-3.1,1.2,3.8,'F');
      doc.setFont('helvetica','bold'); doc.setFontSize(fs); doc.setTextColor.apply(doc,NAVY); var tt=b.t.toUpperCase(); doc.text(tt,M+3.4,y);
      doc.setDrawColor.apply(doc,CLARO); doc.setLineWidth(0.3); doc.line(M+3.4+doc.getTextWidth(tt)+2.5,y-1,W-M,y-1); y+=0.8;
      if(b.chips){ var cx=M, cw; doc.setFont('helvetica','normal'); doc.setFontSize(fs-0.5);
        b.chips.forEach(function(c){ cw=doc.getTextWidth(c)+5; if(cx+cw>W-M){ cx=M; y+=lh(fs)+2.4; } if(cx===M&&b.chips[0]===c) y+=lh(fs)+1.2;
          doc.setFillColor(250,246,236); doc.setDrawColor.apply(doc,CLARO); doc.setLineWidth(0.25); doc.roundedRect(cx,y-lh(fs)*0.8-0.4,cw,lh(fs)+0.9,2,2,'FD');
          doc.setTextColor.apply(doc,TEXTO); doc.text(c,cx+2.5,y); cx+=cw+2; });
        y+=1.6; return; }
      b.i.forEach(function(it,ii){
        if(ii) y+=ex*0.45;
        if(it.p){ doc.setFont('helvetica','normal'); doc.setFontSize(fs); doc.setTextColor.apply(doc,TEXTO); doc.splitTextToSize(it.p,LW).forEach(function(l){ y+=lh(fs)+0.5; doc.text(l,M,y); }); return; }
        if(it.bul){ y+=lh(fs)+0.5; doc.setFillColor.apply(doc,OURO); doc.circle(M+1.6,y-1.1,0.55,'F'); doc.setFont('helvetica','normal'); doc.setFontSize(fs); doc.setTextColor.apply(doc,TEXTO);
          var tx=[it.a,it.b,it.c].filter(Boolean).join('  ·  '); doc.splitTextToSize(tx,LW-5).forEach(function(l,k){ if(k) y+=lh(fs); doc.text(l,M+4.5,y); }); return; }
        y+=lh(fs+0.5)+1.2; doc.setFont('helvetica','bold'); doc.setFontSize(fs+0.5); doc.setTextColor.apply(doc,TEXTO);
        var cw2=LW-(it.c?doc.getTextWidth(it.c)+8:0); doc.splitTextToSize(it.a||'',Math.max(cw2,40)).forEach(function(l,k){ if(k) y+=lh(fs+0.5); doc.text(l,M,y); });
        if(it.c){ doc.setFont('helvetica','bold'); doc.setFontSize(fs-1); doc.setTextColor.apply(doc,OURO); doc.text(it.c,W-M,y,{align:'right'}); }
        if(it.b){ y+=lh(fs)+0.2; doc.setFont('helvetica','bold'); doc.setFontSize(fs); doc.setTextColor.apply(doc,NAVY); doc.splitTextToSize(it.b,LW).forEach(function(l,k){ if(k) y+=lh(fs); doc.text(l,M,y); }); }
        (it.pts||[]).forEach(function(p){
          doc.setFont('helvetica','normal'); doc.setFontSize(fs); doc.setTextColor.apply(doc,TEXTO);
          doc.splitTextToSize(p,LW-8).forEach(function(l,k){ y+=lh(fs)+0.2; if(k===0){ doc.setFillColor.apply(doc,OURO); doc.circle(M+4.1,y-1.1,0.55,'F'); } doc.text(l,M+7,y); });
        });
      });
      y+=1.2;
    });
    return y;
  }
  function gerar(tipo,d){
    if(tipo==='avancado') return window.ftaCurriculoAvancado(window.jspdf.jsPDF,d,limpa);
    var J=window.jspdf.jsPDF, limite=297-24, fs=12.5, y, t;
    for(;fs>=7.25;fs-=0.25){ t=new J({unit:'mm',format:'a4'}); y=desenhar(t,tipo,d,fs,0,0); if(y<=limite) break; }
    var cabe=y<=limite; if(!cabe) fs=7.25;
    var ex=0, topo=0;
    if(cabe){ var sobra=limite-y; t=new J({unit:'mm',format:'a4'}); var y1=desenhar(t,tipo,d,fs,1,0), por=Math.max(y1-y,0.01);
      ex=Math.min(sobra/por,16); var usado=por*ex; topo=Math.max(0,Math.min((sobra-usado)/2,20)); }
    var doc=new J({unit:'mm',format:'a4',compress:true}); desenhar(doc,tipo,d,fs,ex,topo);
    var MESX=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'], hj=new Date();
    doc.setFont('helvetica','italic'); doc.setFontSize(7); doc.setTextColor(140,140,140);
    doc.text('CURRÍCULO ATUALIZADO EM '+MESX[hj.getMonth()].toUpperCase()+' DE '+hj.getFullYear(),18,288); doc.text('Página 1 de 1',192,288,{align:'right'});
    try{ doc.setProperties({title:'Currículo - '+limpa(d.nome), creator:'Ferramentas da Ala'}); }catch(e){}
    return {doc:doc,cabe:cabe,fonte:fs};
  }
  function nomeArq(nome){
    var n=new Date(),p=function(x){return String(x).padStart(2,'0')};
    var s=n.getFullYear()+'-'+p(n.getMonth()+1)+'-'+p(n.getDate())+' '+p(n.getHours())+'-'+p(n.getMinutes());
    return 'Autossuficiência - Currículo '+limpa(nome).replace(/[\\\/:*?"<>|_]+/g,' ').slice(0,50)+' '+s+'.pdf';
  }
  window.ftaCurriculo={gerar:gerar,nomeArq:nomeArq,limpa:limpa};
})();
