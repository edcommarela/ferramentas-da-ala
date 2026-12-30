/* Plano de Autossuficiência: usa o PDF original (modelos/plano-de-autossuficiencia.pdf, sem os campos) e escreve os textos por cima,
   nas mesmas posições do modelo preenchido pelo Bispado. Precisa do pdf-lib (window.PDFLib).
   ftaPlano.gerar(dados) -> Promise<Uint8Array>;  ftaPlano.analisa(texto) -> {tipo,total,txt};  ftaPlano.totais(dados);  ftaPlano.nomeArq(nome) */
(function(){
  function base(){ var s=(document.currentScript&&document.currentScript.src)||''; return s?s.replace(/[^\/]*$/,''):''; }
  var BASE=base(), MODELO='modelos/plano-de-autossuficiencia.pdf';

  /* ---------- valores e somas ---------- */
  function numTok(t){
    t=String(t).replace(/R\$/gi,'').replace(/\s+/g,'');
    if(!t) return null;
    var v;
    if(/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) v=t.replace(/\./g,'').replace(',','.');
    else if(/^\d+,\d{1,2}$/.test(t)) v=t.replace(',','.');
    else if(/^\d+(\.\d{1,2})?$/.test(t)) v=t;
    else return NaN;
    return Math.round(parseFloat(v)*100);
  }
  /* tipo 'num' = só valores e "+" (entra na soma); 'txt' = texto livre (SUS, FPE, Avaliar: não soma); 'vazio' */
  function analisa(s){
    s=String(s==null?'':s).trim();
    if(!s) return {tipo:'vazio',total:0,txt:''};
    if(!/^[\sR$\d.,+]*$/i.test(s)||!/\d/.test(s)) return {tipo:'txt',total:0,txt:s};
    var partes=s.split('+').map(numTok).filter(function(x){return x!==null});
    if(!partes.length||partes.some(function(x){return isNaN(x)})) return {tipo:'txt',total:0,txt:s};
    var tot=partes.reduce(function(a,b){return a+b},0);
    return {tipo:'num',total:tot,txt:partes.map(function(c){return fmt(c)}).join(' + ')};
  }
  function cent(c){ return String(Math.floor(c/100))+','+String(c%100).padStart(2,'0'); }
  function fmt(c){ var neg=c<0; c=Math.abs(c); var r=Math.floor(c/100),f=String(c%100).padStart(2,'0'); return (neg?'-':'')+'R$ '+String(r).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+f; }
  var ESQ=['diz','jej','ali','mor','agu','med','tra','edu'], DIR=['div','rou','ele','comb'];
  function totais(d){
    var s=function(v){return analisa(v).total}, r=0,x=0,red=0,i;
    (d.renda||[]).forEach(function(l){r+=s(l.v)});
    ESQ.concat(DIR).forEach(function(k){x+=s((d.desp||{})[k])});
    (d.extras||[]).forEach(function(l){x+=s(l.v)});
    (d.red||[]).forEach(function(l){red+=s(l.v)});
    return {renda:r,desp:x,red:red,saldo:r-x,depois:x-red,saldoDepois:r-(x-red)};
  }

  /* ---------- PDF ---------- */
  function limpa(t){ return String(t==null?'':t).replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D]/g,'"').replace(/[\u2013\u2014]/g,'-').replace(/\u2026/g,'...').replace(/[\u2022\u25CF]/g,'-').replace(/\t/g,' ').replace(/[^\n\u0020-\u007E\u00A0-\u00FF]/g,''); }
  var MESES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  function dataExt(iso){ var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(iso||''); return m?m[3]+'/'+MESES[+m[2]-1]+'/'+m[1]:''; }
  function dataCur(iso){ var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(iso||''); return m?m[3]+'/'+m[2]+'/'+m[1]:''; }
  async function carregar(url){ var r=await fetch(url); if(!r.ok) throw new Error('modelo não encontrado'); return new Uint8Array(await r.arrayBuffer()); }

  async function gerar(d,bytes){
    var L=window.PDFLib; if(!L) throw new Error('gerador de PDF indisponível');
    if(!bytes) bytes=await carregar(BASE+MODELO);
    var doc=await L.PDFDocument.load(bytes), pgs=doc.getPages();
    var H=await doc.embedFont(L.StandardFonts.Helvetica), C=await doc.embedFont(L.StandardFonts.Courier), T=await doc.embedFont(L.StandardFonts.TimesRomanBold);
    var preto=L.rgb(0,0,0), tot=totais(d);

    /* uma linha dentro de um retângulo [x0,y0,x1,y1]; encolhe se não couber */
    function linha(p,r,txt){
      txt=limpa(txt).replace(/\s+/g,' ').trim(); if(!txt) return;
      var tam=12,larg=r[2]-r[0]-4,w=H.widthOfTextAtSize(txt,tam);
      if(w>larg){ tam=Math.max(6,tam*larg/w); }
      p.drawText(txt,{x:r[0]+2,y:r[1]+7.5,size:tam,font:H,color:preto});
    }
    function valor(p,r,v){ var a=analisa(v); if(a.tipo!=='vazio') linha(p,r,a.txt); }
    /* texto de várias linhas, quebra por palavras; reduz a letra até caber */
    function caixa(p,r,txt){
      txt=limpa(txt).replace(/[ ]+$/gm,''); if(!txt.trim()) return;
      var larg=r[2]-r[0]-4, alt=r[3]-r[1], tam=12, ls;
      function quebra(t){
        var out=[]; t.split('\n').forEach(function(par){
          if(!par.trim()){ out.push(''); return; }
          var cur='';
          par.split(' ').forEach(function(w){
            var tent=cur?cur+' '+w:w;
            if(H.widthOfTextAtSize(tent,tam)<=larg||!cur) cur=tent; else { out.push(cur); cur=w; }
          });
          out.push(cur);
        });
        return out;
      }
      for(;;){ ls=quebra(txt); if((1.35*tam+(ls.length-1)*tam*1.16)<=alt-1||tam<=7) break; tam-=0.5; }
      ls.forEach(function(s,i){ if(s) p.drawText(s,{x:r[0]+2,y:r[3]-1.35*tam-i*tam*1.16,size:tam,font:H,color:preto}); });
    }
    /* texto em Courier (as anotações do modelo), começa em x, linha de base y */
    function cour(p,x,y,maxx,txt){
      txt=limpa(txt).replace(/\s+/g,' ').trim(); if(!txt) return;
      var tam=12,w=C.widthOfTextAtSize(txt,tam); if(w>maxx-x) tam=Math.max(6,tam*(maxx-x)/w);
      p.drawText(txt,{x:x,y:y,size:tam,font:C,color:preto});
    }
    var p1=pgs[0], p2=pgs[1], de=d.desp||{}, R=d.renda||[{},{},{}], RD=d.red||[{},{},{}];

    /* página 1 */
    linha(p1,[64,631,575,654],d.nome);
    caixa(p1,[36,523,575,596],d.nec);
    var ini=dataExt(d.ini), ter=dataExt(d.ter);
    if(ini) p1.drawText('Previsão de Início: '+ini,{x:35.5,y:513.3,size:9,font:T,color:preto});
    if(ter) p1.drawText('Previsão de Término: '+ter,{x:280.2,y:513.3,size:9,font:T,color:preto});
    cour(p1,188,462.5,438,R[0].d); cour(p1,188.6,438.8,438,R[1].d);
    valor(p1,[441,453,576,477],R[0].v); valor(p1,[441,430,576,453],R[1].v); valor(p1,[441,405,575,429],R[2].v);
    var tem=function(a){return a.some(function(v){return analisa(v).tipo!=='vazio'})};
    if(tem(R.map(function(l){return l.v}))) linha(p1,[441,382,576,405],fmt(tot.renda));
    var LE={diz:[171,343,305,366],ali:[171,318,305,342],mor:[171,294,306,318],agu:[171,271,306,294],med:[171,246,305,270],tra:[171,222,305,245],edu:[170,198,305,222]};
    var LD={div:[441,342,576,366],rou:[441,319,575,342],ele:[441,295,576,318]};
    var dz=de.diz; if(analisa(de.jej).tipo==='num') dz=cent(analisa(de.diz).total+analisa(de.jej).total);
    Object.keys(LE).forEach(function(k){ valor(p1,LE[k],k==='diz'?dz:de[k]); });
    var el=de.ele; if(analisa(de.comb).tipo==='num') el=cent(analisa(de.ele).total+analisa(de.comb).total);
    Object.keys(LD).forEach(function(k){ valor(p1,LD[k],k==='ele'?el:de[k]); });
    cour(p1,309,362.5,439,d.divobs);
    /* "Outra (especifique)": 4 lugares no modelo (páginas 1 e 2 iguais ao modelo). Se houver mais, a 4ª vira "Outras (ver página 3)" e uma página extra lista todas */
    var EX=(d.extras||[]).filter(function(e){return String(e.l||'').trim()||analisa(e.v).tipo!=='vazio'}); if(d.naoX) EX=[{l:'Outras despesas',v:'Não se aplica'}];
    var SL=[[[441,270,575,294],273.4],[[441,246,575,270],250.6],[[441,223,576,246],227.3],[[441,198,576,222],203.9]], mais=EX.length>4;
    SL.forEach(function(sl,i){
      if(mais&&i===3){ var rest=EX.slice(3).reduce(function(a,e){return a+analisa(e.v).total},0); cour(p1,309.4,sl[1],439,'Outras (ver página 3)'); linha(p1,sl[0],fmt(rest)); return; }
      var e=EX[i]; if(!e) return; cour(p1,309.4,sl[1],439,e.l); valor(p1,sl[0],e.v); });
    if(tem(Object.keys(LE).concat(Object.keys(LD)).concat(['jej','comb']).map(function(k){return de[k]}).concat(EX.map(function(e){return e.v})))) linha(p1,[441,175,575,198],fmt(tot.desp));
    var RR=[[38,135,441,158,440,135,575,158],[38,111,441,134,440,112,575,135],[37,88,441,111,441,88,575,111]];
    var RDf=RD.filter(function(e){return String(e.d||'').trim()||analisa(e.v).tipo!=='vazio'}), maisR=RDf.length>3, pagR=(EX.length>4?4:3);
    RR.forEach(function(r,i){ if(maisR&&i===2){ var restR=RDf.slice(2).reduce(function(s2,e){return s2+analisa(e.v).total},0); linha(p1,r.slice(0,4),'Outras (ver página '+pagR+')'); valor(p1,r.slice(4),cent(restR)); return; } linha(p1,r.slice(0,4),(RDf[i]||{}).d); valor(p1,r.slice(4),(RDf[i]||{}).v); });
    if(tem(RD.map(function(l){return l.v}))) linha(p1,[441,64,576,88],fmt(d.redModo==='depois'?tot.depois:tot.red));

    /* página 2 */
    linha(p2,[63,721,575,744],d.nome);
    caixa(p2,[36,620,575,695],d.rec1); caixa(p2,[37,538,576,609],d.rec2); caixa(p2,[37,454,576,526],d.rec3);
    var bases=[381,357,334,310,286,262], P=d.plano||[];
    bases.forEach(function(b,i){ var l=P[i]||{};
      linha(p2,[37,b,306,b+24],l.r); linha(p2,[306,b,441,b+24],l.a); linha(p2,[441,b,576,b+24],l.q); });
    caixa(p2,[36,177,576,237],d.ideias); caixa(p2,[36,107,575,167],d.designado);
    var dR=dataCur(d.reuniao); linha(p2,[460,64,577,86],dR||dataCur(d.dataM)); linha(p2,[460,40,577,62],dR||dataCur(d.dataC));

    if(EX.length>4){
      var p3=doc.addPage([612,792]), y=730, tt=0;
      p3.drawText('Plano de Autossuficiência - Detalhamento das outras despesas mensais',{x:36,y:y,size:13,font:T,color:preto}); y-=20;
      p3.drawText(limpa(d.nome),{x:36,y:y,size:12,font:H,color:preto}); y-=28;
      EX.forEach(function(e){ var a=analisa(e.v); tt+=a.total;
        var lab=limpa(e.l||'').replace(/\s+/g,' ').trim(), tam=12, mx=380; while(H.widthOfTextAtSize(lab,tam)>mx&&tam>7) tam-=0.5;
        p3.drawText(lab,{x:36,y:y,size:tam,font:H,color:preto});
        var vt=a.tipo==='vazio'?'':a.txt, w=H.widthOfTextAtSize(vt,12); p3.drawText(vt,{x:576-w,y:y,size:12,font:H,color:preto});
        p3.drawLine({start:{x:36,y:y-5},end:{x:576,y:y-5},thickness:0.5,color:L.rgb(.75,.75,.75)}); y-=22; });
      var tv=fmt(tt), w2=T.widthOfTextAtSize(tv,12); p3.drawText('Total das outras despesas',{x:36,y:y-4,size:12,font:T,color:preto}); p3.drawText(tv,{x:576-w2,y:y-4,size:12,font:T,color:preto});
    }
    if(maisR){
      var p4=doc.addPage([612,792]), y4=730, t4=0;
      p4.drawText('Plano de Autossuficiência - Detalhamento das despesas a reduzir ou eliminar',{x:36,y:y4,size:13,font:T,color:preto}); y4-=20;
      p4.drawText(limpa(d.nome),{x:36,y:y4,size:12,font:H,color:preto}); y4-=28;
      RDf.forEach(function(e){ var a=analisa(e.v); t4+=a.total;
        var lab=limpa(e.d||'').replace(/\s+/g,' ').trim(), tam=12, mx=380; while(H.widthOfTextAtSize(lab,tam)>mx&&tam>7) tam-=0.5;
        p4.drawText(lab,{x:36,y:y4,size:tam,font:H,color:preto});
        var vt=a.tipo==='vazio'?'':a.txt, w=H.widthOfTextAtSize(vt,12); p4.drawText(vt,{x:576-w,y:y4,size:12,font:H,color:preto});
        p4.drawLine({start:{x:36,y:y4-5},end:{x:576,y:y4-5},thickness:0.5,color:L.rgb(.75,.75,.75)}); y4-=22; });
      var tv4=fmt(t4), w4=T.widthOfTextAtSize(tv4,12); p4.drawText('Total das despesas a reduzir ou eliminar',{x:36,y:y4-4,size:12,font:T,color:preto}); p4.drawText(tv4,{x:576-w4,y:y4-4,size:12,font:T,color:preto});
    }
    doc.setTitle('Plano de Autossuficiência - '+limpa(d.nome)); doc.setCreator('Ferramentas da Ala');
    return await doc.save();
  }
  function nomeArq(nome){
    var n=new Date(),p=function(x){return String(x).padStart(2,'0')};
    var s=n.getFullYear()+'-'+p(n.getMonth()+1)+'-'+p(n.getDate())+' '+p(n.getHours())+'-'+p(n.getMinutes());
    return 'Autossuficiência - Plano de Autossuficiência '+limpa(nome).replace(/[\\\/:*?"<>|_\n]+/g,' ').trim().slice(0,60)+' '+s+'.pdf';
  }
  window.ftaPlano={gerar:gerar,analisa:analisa,totais:totais,fmt:fmt,nomeArq:nomeArq,ESQ:ESQ,DIR:DIR};
})();
