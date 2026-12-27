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
      return {a:limpa(x.nome), b:limpa(x.inst), c:limpa(x.ano)}; });
    var idi=(d.idiomas||[]).filter(function(x){return limpa(x.nome)}).map(function(x){ return {a:limpa(x.nome)+(limpa(x.nivel)?' ('+limpa(x.nivel)+')':'')}; });
    var hab=lista(d.habilidades);
    if(tipo==='recolocacao'){
      if(limpa(d.resumo)) S('Resumo profissional',[{p:limpa(d.resumo)}]);
      S('Experiência profissional',(d.experiencias||[]).filter(function(x){return limpa(x.empresa)||limpa(x.cargo)}).map(function(x){
        return {a:limpa(x.cargo), b:limpa(x.empresa), c:per(x.inicio,x.fim), pts:linhas(x.realizacoes)}; }));
      S('Formação acadêmica',forma);
      S('Cursos e certificações',cursos);
      if(hab.length) S('Habilidades',[{p:hab.join(' · ')}]);
      S('Idiomas',idi.length?[{p:idi.map(function(x){return x.a}).join(' · ')}]:[]);
    }else{
      if(limpa(d.objetivo)) S('Objetivo',[{p:limpa(d.objetivo)}]);
      S('Formação',forma);
      S('Cursos',cursos);
      if(hab.length) S('Habilidades',[{p:hab.join(' · ')}]);
      S('Voluntariado e responsabilidades',(d.voluntariado||[]).filter(function(x){return limpa(x.funcao)}).map(function(x){
        return {a:limpa(x.funcao), b:limpa(x.local), c:limpa(x.periodo), pts:linhas(x.desc)}; }));
      S('Idiomas',idi.length?[{p:idi.map(function(x){return x.a}).join(' · ')}]:[]);
    }
    return B;
  }
  function desenhar(doc,tipo,d,fs){
    var W=210, M=16, LW=W-2*M, y=M+2, B=blocos(tipo,d), lh=function(s){return s*0.3528*1.32};
    doc.setFont('helvetica','bold'); doc.setFontSize(fs+9); doc.setTextColor.apply(doc,NAVY);
    var nome=limpa(d.nome)||'Seu nome';
    var nl=doc.splitTextToSize(nome,LW); nl.forEach(function(l){ y+=lh(fs+9)*0.95; doc.text(l,M,y); });
    var sub=tipo==='recolocacao'?limpa(d.objetivo):'';
    if(sub){ doc.setFont('helvetica','normal'); doc.setFontSize(fs+2); doc.setTextColor.apply(doc,OURO); doc.splitTextToSize(sub,LW).forEach(function(l){ y+=lh(fs+2); doc.text(l,M,y); }); }
    var ct=[limpa(d.cidade),limpa(d.tel),limpa(d.email),limpa(d.link)].filter(Boolean).join('  |  ');
    if(ct){ doc.setFont('helvetica','normal'); doc.setFontSize(fs); doc.setTextColor.apply(doc,SOFT); doc.splitTextToSize(ct,LW).forEach(function(l){ y+=lh(fs); doc.text(l,M,y); }); }
    y+=2.5; doc.setDrawColor.apply(doc,NAVY); doc.setLineWidth(0.7); doc.line(M,y,W-M,y); y+=1.5;
    B.forEach(function(b){
      y+=lh(fs)*0.9+1.2; doc.setFont('helvetica','bold'); doc.setFontSize(fs); doc.setTextColor.apply(doc,NAVY); doc.text(b.t.toUpperCase(),M,y);
      doc.setDrawColor.apply(doc,OURO); doc.setLineWidth(0.3); doc.line(M,y+1,W-M,y+1); y+=1.2;
      b.i.forEach(function(it){
        if(it.p){ doc.setFont('helvetica','normal'); doc.setFontSize(fs); doc.setTextColor.apply(doc,TEXTO); doc.splitTextToSize(it.p,LW).forEach(function(l){ y+=lh(fs); doc.text(l,M,y); }); return; }
        y+=lh(fs)+0.4; doc.setFont('helvetica','bold'); doc.setFontSize(fs); doc.setTextColor.apply(doc,TEXTO);
        var cab=it.a, resto=[it.b].filter(Boolean).join('');
        doc.text(cab,M,y); var wA=doc.getTextWidth(cab);
        doc.setFont('helvetica','normal'); doc.setTextColor.apply(doc,SOFT);
        if(resto){ var t=(cab?'  -  ':'')+resto; var cabW=LW-(it.c?doc.getTextWidth(it.c)+4:0)-wA; var tl=doc.splitTextToSize(t,Math.max(cabW,20)); doc.text(tl[0],M+wA,y); if(tl.length>1){ tl.slice(1).forEach(function(l){ y+=lh(fs); doc.text(l,M,y); }); } }
        if(it.c){ doc.setFont('helvetica','normal'); doc.setTextColor.apply(doc,SOFT); doc.text(it.c,W-M,y,{align:'right'}); }
        (it.pts||[]).forEach(function(p){
          doc.setFont('helvetica','normal'); doc.setFontSize(fs); doc.setTextColor.apply(doc,TEXTO);
          var pl=doc.splitTextToSize(p,LW-5);
          pl.forEach(function(l,k){ y+=lh(fs); if(k===0){ doc.setFillColor.apply(doc,OURO); doc.circle(M+1.6,y-1.1,0.55,'F'); } doc.text(l,M+4.5,y); });
        });
      });
      y+=1.2;
    });
    return y;
  }
  function gerar(tipo,d){
    if(tipo==='avancado') return window.ftaCurriculoAvancado(window.jspdf.jsPDF,d,limpa);
    var J=window.jspdf.jsPDF, limite=297-14, fs=10.5, y;
    for(;fs>=7.25;fs-=0.25){ var t=new J({unit:'mm',format:'a4'}); y=desenhar(t,tipo,d,fs); if(y<=limite) break; }
    var cabe=y<=limite; if(!cabe) fs=7.25;
    var doc=new J({unit:'mm',format:'a4',compress:true}); desenhar(doc,tipo,d,fs);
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
