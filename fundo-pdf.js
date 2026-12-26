/* Cartas do Fundo Perpétuo: usa os PDFs originais (pasta modelos/) e escreve só os nomes, em Courier 12, como nos modelos.
   ftaFundo.gerar(tipo, nomeParticipante, nomeFacilitador) -> Promise<Uint8Array>   (tipo: 'conclusao' | 'licao')
   Precisa do pdf-lib (window.PDFLib). ftaFundo.nomeArq(tipo, nome) -> nome do arquivo. */
(function(){
  var MODELOS={ conclusao:'modelos/fpe-carta-de-conclusao.pdf', licao:'modelos/fpe-carta-decima-terceira-licao.pdf' };
  var TITULO={ conclusao:'Carta de Conclusão', licao:'Carta da Décima Terceira Lição' };
  /* posições medidas nos PDFs originais: [xEsquerdo, xDireito, yBase]. O nome é alinhado à direita e encolhe só se não couber. */
  var POS={
    conclusao:{ eu:[143,260,646.8,'esq'], part:[58,238,427.5,'dir'], fac:[58,238,334.2,'dir'] },
    licao:{ eu:[82,555,677.3,'esq'], part:[31,218.7,357.2,'dir'], fac:[31,218.7,174.3,'dir'] }
  };
  function base(){ var s=(document.currentScript&&document.currentScript.src)||''; return s?s.replace(/[^\/]*$/,''):''; }
  var BASE=base();
  function limpa(t){ return String(t||'').replace(/\s+/g,' ').trim().replace(/[^\u0020-\u007E\u00A0-\u00FF]/g,''); }
  var MIN={de:1,da:1,do:1,dos:1,das:1,e:1};
  function bonito(t){ return limpa(t).toLowerCase().split(' ').map(function(p,i){ return (i>0&&MIN[p])?p:p.charAt(0).toUpperCase()+p.slice(1); }).join(' '); }
  function nomeCompleto(t){ var p=limpa(t).split(' ').filter(function(x){return x.replace(/[^A-Za-zÀ-ÿ]/g,'').length>0}); var reais=p.filter(function(x){return !MIN[x.toLowerCase()]&&x.length>=2}); return reais.length>=2; }
  async function carregar(url){ var r=await fetch(url); if(!r.ok) throw new Error('modelo não encontrado'); return new Uint8Array(await r.arrayBuffer()); }
  async function gerar(tipo,nome,fac,bytes){
    var L=window.PDFLib; if(!L) throw new Error('gerador de PDF indisponível');
    if(!bytes) bytes=await carregar(BASE+MODELOS[tipo]);
    var doc=await L.PDFDocument.load(bytes), pg=doc.getPages()[0], f=await doc.embedFont(L.StandardFonts.Courier), h=await doc.embedFont(L.StandardFonts.Helvetica);
    function escreve(p,txt){
      txt=limpa(txt); if(!txt) return;
      var tam=12, larg=p[1]-p[0], ft=f, w=ft.widthOfTextAtSize(txt,tam);
      if(w>larg){ tam=tam*larg/w; if(tam<6.5){ ft=h; tam=Math.min(12,12*larg/h.widthOfTextAtSize(txt,12)); } w=ft.widthOfTextAtSize(txt,tam); }
      var x=p[3]==='dir'?p[1]-w:p[0];
      pg.drawText(txt,{x:x,y:p[2],size:tam,font:ft,color:L.rgb(0,0,0)});
    }
    var P=POS[tipo]; escreve(P.eu,nome); escreve(P.part,nome); escreve(P.fac,fac);
    doc.setTitle(TITULO[tipo]+' - '+limpa(nome)); doc.setCreator('Ferramentas da Ala');
    return await doc.save();
  }
  function nomeArq(tipo,nome){
    var n=new Date(),p=function(x){return String(x).padStart(2,'0')};
    var s=n.getFullYear()+'-'+p(n.getMonth()+1)+'-'+p(n.getDate())+' '+p(n.getHours())+'-'+p(n.getMinutes());
    return 'Autossuficiência - '+TITULO[tipo]+' '+limpa(nome).replace(/[\\\/:*?"<>|_]+/g,' ').slice(0,60)+' '+s+'.pdf';
  }
  window.ftaFundo={gerar:gerar,nomeArq:nomeArq,bonito:bonito,nomeCompleto:nomeCompleto,limpa:limpa,TITULO:TITULO,POS:POS};
})();
