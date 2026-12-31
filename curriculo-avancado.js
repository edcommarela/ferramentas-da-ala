/* Currículo "Avançado": várias páginas A4, em caixas de seção com linha do tempo (modelo do currículo "Report" do Ezequiel).
   window.ftaCurriculoAvancado(jsPDF, dados, limpa) -> { doc, cabe:true, paginas } */
(function(){
  var MES=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'], MESX=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  var INK=[25,25,25], CINZA=[95,95,95], AZUL=[38,70,102], CHK=[60,85,110];
  var EST='caixas', MX=10, BW=190, TOP=12, BOT=284, TL=MX+34, TLX=MX+29, LW=BW-34-4;
  function ym(s){ var m=/^(\d{4})-(\d{2})/.exec(s||''); return m?{y:+m[1],m:+m[2]}:null; }
  function fd(o){ return MES[o.m-1]+' '+o.y; }
  function dur(a,b){ var n=(b.y-a.y)*12+(b.m-a.m)+1; if(n<1) return ''; var y=Math.floor(n/12),m=n%12; return '('+[y?y+' a':'',m?m+' m':''].filter(Boolean).join(', ')+')'; }
  function datas(ini,fim){
    var a=ym(ini), b=ym(fim), h=new Date(), agora={y:h.getFullYear(),m:h.getMonth()+1};
    if(!a) return b?{l:[fd(b)],d:''}:null;
    return {l:[b?fd(b):'Atual',fd(a)], d:dur(a,b||agora)};
  }
  function gerar(J,d,limpa){
    EST=window.ftaAvEstilo||d.estilo||'fio'; var doc=new J({unit:'mm',format:'a4',compress:true}), y=TOP, lhf=function(s){return s*0.3528*1.28};
    var linhas=function(t){ return String(t||'').split(/\n+/).map(limpa).filter(Boolean); };
    function quebra(txt,tam,estilo,larg){ doc.setFont('helvetica',estilo); doc.setFontSize(tam); return doc.splitTextToSize(txt,larg); }
    function check(x,yy){ doc.setDrawColor.apply(doc,CHK); doc.setLineWidth(0.4); doc.line(x,yy-1.1,x+0.9,yy-0.2); doc.line(x+0.9,yy-0.2,x+2.3,yy-2.3); }
    function seta(x,yy){ doc.setFillColor.apply(doc,INK); doc.triangle(x,yy-2.3,x,yy-0.5,x+1.6,yy-1.4,'F'); }
    function nova(){ doc.addPage(); y=TOP; }
    var HH=8;
    function secao(titulo,rows){
      if(!rows.length) return;
      var total=rows.reduce(function(a,r){return a+r.h},0);
      if(y+HH+rows[0].h+3>BOT||(total+HH+6<=BOT-TOP&&y+HH+total+4>BOT)) nova();
      var ini;
      function cabeca(){
        if(EST==='caixas'){ doc.setDrawColor(0); doc.setLineWidth(0.4); doc.rect(MX,y,BW,HH); doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.setTextColor.apply(doc,INK); doc.text(titulo.toUpperCase(),MX+4,y+5.5); y+=HH; ini=y; return; }
        var T=titulo.toUpperCase(); doc.setFont('helvetica','bold'); doc.setFontSize(11.5); doc.setTextColor.apply(doc,AZUL);
        if(EST==='fio'){ doc.text(T,MX,y+5); doc.setDrawColor.apply(doc,AZUL); doc.setLineWidth(0.5); doc.line(MX,y+6.8,MX+BW,y+6.8); }
        else if(EST==='barra'){ doc.setFillColor(185,150,70); doc.rect(MX,y+0.8,1.8,5.6,'F'); doc.text(T,MX+4.5,y+5.2); }
        else { var w=doc.getTextWidth(T); doc.text(T,105,y+5,{align:'center'}); doc.setDrawColor(185,150,70); doc.setLineWidth(0.4); doc.line(MX,y+3.7,105-w/2-4,y+3.7); doc.line(105+w/2+4,y+3.7,MX+BW,y+3.7); }
        y+=HH+(EST==='fio'?1:0); ini=y; }
      cabeca();
      rows.forEach(function(r,i){
        if(y+r.h+2>BOT){ if(EST==='caixas'){ doc.setDrawColor(0); doc.setLineWidth(0.4); doc.rect(MX,ini,BW,y-ini+2); } nova(); cabeca(); }
        r.draw(y,i===0,i===rows.length-1); y+=r.h;
      });
      if(EST==='caixas'){ doc.setDrawColor(0); doc.setLineWidth(0.4); doc.rect(MX,ini,BW,y-ini+2); } y+=2+5;
    }
    /* ---- cabeçalho ---- */
    var nome=limpa(d.nome)||'Seu nome', pn=nome.toUpperCase().split(' '), ult=pn.pop(), prim=pn.join(' ');
    doc.setFont('helvetica','bold'); doc.setFontSize(24);
    var w1=prim?doc.getTextWidth(prim+' '):0, w2=doc.getTextWidth(ult), x0=105-(w1+w2)/2; y+=7;
    if(prim){ doc.setTextColor.apply(doc,CINZA); doc.text(prim+' ',x0,y); }
    doc.setTextColor.apply(doc,INK); doc.text(ult,x0+w1,y);
    var c1=[limpa(d.tel)?'Celular: '+limpa(d.tel):'',limpa(d.email)?'E-mail: '+limpa(d.email):'',limpa(d.link)].filter(Boolean).join('  |  ');
    var c2=[limpa(d.estadoCivil)?'Estado Civil: '+limpa(d.estadoCivil):'',limpa(d.idade)?'Idade: '+limpa(d.idade):'',limpa(d.cidade)?'Residência: '+limpa(d.cidade):''].filter(Boolean).join('  |  ');
    doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor.apply(doc,CINZA);
    [c1,c2].forEach(function(t){ if(t){ y+=4.6; doc.text(t,105,y,{align:'center'}); } });
    y+=5;
    /* ---- objetivo ---- */
    if(limpa(d.objetivo)){
      var ob=quebra(limpa(d.objetivo),14,'bold',BW-10);
      secao('Objetivo pessoal',[{h:ob.length*lhf(14)+5,draw:function(yy){ doc.setFont('helvetica','bold'); doc.setFontSize(14); doc.setTextColor.apply(doc,CINZA); ob.forEach(function(l,i){ doc.text(l,105,yy+2.5+(i+1)*lhf(14)-1,{align:'center'}); }); }}]);
    }
    /* ---- sumário executivo ---- */
    var rs=[];
    if(d.sumarioModo==='texto'){
      var paras=String(d.sumario||'').split(/\n\s*\n/).map(function(p){return limpa(p.replace(/\n/g,' '))}).filter(Boolean);
      paras.forEach(function(t,i){ var ls=quebra(t,9.2,'normal',BW-10); rs.push({h:ls.length*lhf(9.2)+(i===0?3.4:1.6)+(i===paras.length-1?1.5:0),draw:function(yy){ doc.setFont('helvetica','normal'); doc.setFontSize(9.2); doc.setTextColor.apply(doc,INK); var b=yy+(i===0?2.4:0.6); ls.forEach(function(l,k){ var ly=b+(k+1)*lhf(9.2)-0.8; doc.text(l,MX+5,ly); }); }}); });
    }else{
    var su=linhas(d.sumario);
    su.forEach(function(t,i){ var ls=quebra(t,9,'normal',BW-14); rs.push({h:ls.length*lhf(9)+(i===0?3.4:1.1)+(i===su.length-1?1.5:0),draw:function(yy){ doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor.apply(doc,INK); var b=yy+(i===0?2.4:0.4); ls.forEach(function(l,k){ var ly=b+(k+1)*lhf(9)-0.8; if(k===0) seta(MX+4,ly); doc.text(l,MX+8,ly); }); }}); });
    }
    secao('Sumário executivo',rs);
    /* ---- linha do tempo ---- */
    function linhaTempo(arr,tit){
      var it=arr.filter(function(x){return limpa(x.cargo)||limpa(x.empresa)||limpa(x.curso)||limpa(x.inst)}), rows=[];
      it.forEach(function(x,i){
        var t1=limpa(x.cargo||x.curso), t2=limpa(x.empresa||x.inst), t3=limpa(x.loc), pts=linhas(x.realizacoes);
        var L1=t1?quebra(t1,10.5,'bold',LW):[], L2=t2?quebra(t2,9,'bold',LW):[], L3=t3?quebra(t3,8,'normal',LW):[];
        var P=pts.map(function(p){ return quebra(p,8.8,'normal',LW-5); });
        var hd=L1.length*lhf(10.5)+L2.length*lhf(9)+L3.length*lhf(8)+P.reduce(function(a,b){return a+b.length*lhf(8.8)},0)+(P.length?0.8:0);
        var dt=datas(x.inicio,x.fim), hl=dt?(dt.l.length*lhf(9)+(dt.d?lhf(7.5):0)):0, h=Math.max(hd,hl)+(i===0?5:4);
        rows.push({h:h,draw:function(yy,primeira,ultima){
          var top=yy+(i===0?2.5:1.5), dot=top+lhf(10.5)*0.62;
          doc.setDrawColor(0); doc.setLineWidth(0.5);
          var y1=i===0?dot:yy, y2=i===it.length-1?dot:yy+h; if(it.length>1) doc.line(TLX,y1,TLX,y2);
          doc.setFillColor(0,0,0); doc.circle(TLX,dot,1.1,'F');
          if(dt){ var cy=top; doc.setFont('helvetica','bold'); doc.setFontSize(9); doc.setTextColor.apply(doc,INK);
            dt.l.forEach(function(l){ cy+=lhf(9); doc.text(l,MX+14.5,cy-0.6,{align:'center'}); });
            if(dt.d){ cy+=lhf(7.5); doc.setFont('helvetica','normal'); doc.setFontSize(7.5); doc.setTextColor.apply(doc,CINZA); doc.text(dt.d,MX+14.5,cy-0.6,{align:'center'}); } }
          var cy2=top; doc.setTextColor.apply(doc,INK);
          doc.setFont('helvetica','bold'); doc.setFontSize(10.5); L1.forEach(function(l){ cy2+=lhf(10.5); doc.text(l,TL,cy2-0.7); });
          doc.setFontSize(9); doc.setTextColor.apply(doc,AZUL); L2.forEach(function(l){ cy2+=lhf(9); doc.text(l,TL,cy2-0.6); });
          doc.setFont('helvetica','normal'); doc.setFontSize(8); doc.setTextColor.apply(doc,CINZA); L3.forEach(function(l){ cy2+=lhf(8); doc.text(l,TL,cy2-0.5); });
          cy2+=P.length?0.8:0; doc.setFontSize(8.8); doc.setTextColor.apply(doc,INK);
          P.forEach(function(ls){ ls.forEach(function(l,k){ cy2+=lhf(8.8); if(k===0) check(TL,cy2-0.4); doc.text(l,TL+4.2,cy2-0.6); }); });
        }});
      });
      secao(tit,rows);
    }
    linhaTempo(d.exps||[],'Experiência profissional');
    linhaTempo(d.academica||[],'Formação acadêmica');
    linhaTempo(d.espec||[],'Especializações');
    /* ---- colunas (treinamentos e habilidades sociais) ---- */
    function entradas(g,larg){ var e=[]; var t=limpa(g.titulo); if(t) quebra(t,9.5,'bold',larg).forEach(function(l,k){ e.push({t:l,b:1,h:lhf(9.5)+(k===0?0.6:0)}); });
      linhas(g.itens).forEach(function(it){ quebra(it,8.6,'normal',larg-4.5).forEach(function(l,k){ e.push({t:l,c:k===0,h:lhf(8.6)}); }); }); e.push({t:'',h:1.6}); return e; }
    function colunas(grupos,ncol,tit,porGrupo){
      var gs=grupos.filter(function(g){return limpa(g.titulo)||linhas(g.itens).length}); if(!gs.length) return;
      var n=porGrupo?Math.min(gs.length,4):ncol, cw=(BW-8)/n-2, cols=[]; for(var i=0;i<n;i++) cols.push([]);
      var ents=gs.map(function(g){return entradas(g,cw)});
      if(porGrupo){ ents.forEach(function(e,i){ cols[i%n]=cols[i%n].concat(e); }); }
      else{ var alt=[0,0]; ents.forEach(function(e){ var ci=alt[0]<=alt[1]?0:1; cols[ci]=cols[ci].concat(e); alt[ci]+=e.length; }); }
      cols.forEach(function(c){ while(c.length&&!c[c.length-1].t) c.pop(); });
      var nl=Math.max.apply(null,cols.map(function(c){return c.length})), rows=[];
      for(var k=0;k<nl;k++){ (function(k){ var h=0; cols.forEach(function(c){ if(c[k]) h=Math.max(h,c[k].h); }); h=h||1.6;
        rows.push({h:h+(k===0?2.5:0)+(k===nl-1?1.5:0),draw:function(yy){ var by=yy+(k===0?2.5:0);
          cols.forEach(function(c,ci){ var e=c[k]; if(!e||!e.t) return; var x=MX+4+ci*(cw+2)+(porGrupo?0:0);
            if(e.b){ doc.setFont('helvetica','bold'); doc.setFontSize(9.5); doc.setTextColor.apply(doc,porGrupo?INK:INK); doc.text(e.t,x,by+e.h-0.9); if(porGrupo){ } }
            else{ doc.setFont('helvetica','normal'); doc.setFontSize(8.6); doc.setTextColor.apply(doc,INK); if(e.c) check(x,by+e.h-0.4); doc.text(e.t,x+4.2,by+e.h-0.7); } }); }}); })(k); }
      secao(tit,rows);
    }
    colunas(d.trein||[],2,'Treinamentos complementares',false);
    colunas(d.sociais||[],4,'Habilidades sociais',true);
    var rf=quebra(limpa(d.referencias),9,'normal',BW-10);
    if(limpa(d.referencias)) secao('Referências',[{h:rf.length*lhf(9)+5,draw:function(yy){ doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor.apply(doc,INK); rf.forEach(function(l,i){ doc.text(l,MX+4,yy+2.5+(i+1)*lhf(9)-0.8); }); }}]);
    /* ---- rodapé ---- */
    var n=doc.getNumberOfPages(), h=new Date();
    for(var p=1;p<=n;p++){ doc.setPage(p); doc.setFont('helvetica','normal'); doc.setFontSize(7); doc.setTextColor(140,140,140);
      doc.text('CURRÍCULO ATUALIZADO EM '+MESX[h.getMonth()].toUpperCase()+' DE '+h.getFullYear(),MX,291); doc.text('Página '+p+' de '+n,200,291,{align:'right'}); }
    try{ doc.setProperties({title:'Currículo - '+nome, creator:'Ferramentas da Ala'}); }catch(e){}
    return {doc:doc,cabe:true,paginas:n};
  }
  window.ftaCurriculoAvancado=gerar;
})();
