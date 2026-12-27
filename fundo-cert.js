/* Lê certificados de conclusão (PDF) dos cursos de autossuficiência e devolve nome, curso e data.
   ftaCert.ler(arquivo) -> Promise<[{nome, treinamento, curso, data}]>   (um item por página/certificado)
   A leitura é feita no navegador (pdf.js); o arquivo não é enviado a nenhum servidor. */
(function(){
  var URLS=['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js','https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js'];
  var WORKERS=['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js','https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'];
  var MESES={january:1,february:2,march:3,april:4,may:5,june:6,july:7,august:8,september:9,october:10,november:11,december:12,janeiro:1,fevereiro:2,'março':3,abril:4,maio:5,junho:6,julho:7,agosto:8,setembro:9,outubro:10,novembro:11,dezembro:12};
  function carregarLib(){
    if(window.pdfjsLib) return Promise.resolve();
    return new Promise(function(ok,er){ var i=0; (function t(){ if(i>=URLS.length) return er(new Error('não foi possível carregar o leitor de PDF')); var s=document.createElement('script'); var k=i++; s.src=URLS[k]; s.onload=function(){ try{ window.pdfjsLib.GlobalWorkerOptions.workerSrc=WORKERS[k]; }catch(e){} ok(); }; s.onerror=t; document.head.appendChild(s); })(); });
  }
  function limpa(t){ return String(t||'').replace(/[\u00AD\u200B]/g,'').replace(/\s+/g,' ').trim(); }
  /* junta os itens de texto em linhas (mesma altura), de cima para baixo */
  function linhas(itens,larg){
    var L=[]; itens.forEach(function(it){ var t=limpa(it.str); if(!t) return; var y=Math.round(it.transform[5]), x=it.transform[4];
      var l=L.filter(function(a){return Math.abs(a.y-y)<=3})[0]; if(!l){ l={y:y,p:[]}; L.push(l); } l.p.push({x:x,t:t}); });
    L.sort(function(a,b){return b.y-a.y});
    return L.map(function(l){ l.p.sort(function(a,b){return a.x-b.x}); return {y:l.y,p:l.p,xmin:l.p[0].x,t:limpa(l.p.map(function(p){return p.t}).join(' '))}; });
  }
  function dataIso(t){
    var m=/(\d{1,2})\s+(?:de\s+)?([A-Za-zçÇ]+)\s+(?:de\s+)?(20\d\d)/.exec(t); if(!m) return '';
    var mes=MESES[m[2].toLowerCase()]; if(!mes) return ''; return m[3]+'-'+String(mes).padStart(2,'0')+'-'+String(+m[1]).padStart(2,'0');
  }
  /* analisa as linhas de uma página */
  function certificado(L,larg){
    var meio=larg*0.25, iN=-1, iT=-1, i;
    for(i=0;i<L.length;i++){ if(/concedido a/i.test(L[i].t)&&iN<0) iN=i; if(/por ter conclu/i.test(L[i].t)&&iT<0) iT=i; }
    if(iN<0||iT<0||iT<=iN) return null;
    /* nome: linhas entre os dois marcadores, só a parte central (ignora a lista de logotipos "Ensign..." à direita) */
    var nome=[]; for(i=iN+1;i<iT;i++){ var cent=L[i].p.filter(function(p){return !/^Ensign/i.test(p.t)}).map(function(p){return p.t}); var t=limpa(cent.join(' ')); if(t) nome.push(t); }
    var nm=limpa(nome.join(' '));
    /* treinamento e data: depois de "por ter concluído...", até a data */
    var trein=[], data='', iD=-1; for(i=iT+1;i<L.length;i++){ var d=dataIso(L[i].t); if(d){ data=d; iD=i; break; }
      var c=L[i].p.filter(function(p){return !/^Ensign/i.test(p.t)&&p.x>meio}).map(function(p){return p.t}); var t2=limpa(c.join(' ')); if(t2) trein.push(t2); }
    /* nome do curso (programa): linhas logo depois da data, antes das assinaturas */
    var prog=[]; if(iD>=0){ for(i=iD+1;i<L.length&&prog.length<2;i++){ var c2=L[i].p.filter(function(p){return !/^Ensign/i.test(p.t)&&p.x>meio&&p.x<larg*0.62}).map(function(p){return p.t}); var t3=limpa(c2.join(' ')); if(!t3||/L[ií]der|Bispo|Reitor|Presidente/i.test(t3)) { if(prog.length) break; else continue; } prog.push(t3); } }
    if(!nm||nm.split(' ').length<2) return null;
    return {nome:nm,treinamento:limpa(trein.join(' ')),curso:limpa(prog.join(' ')),data:data};
  }
  async function ler(arq){
    if(!arq) throw new Error('nenhum arquivo');
    if(!/pdf$/i.test(arq.type||'')&&!/\.pdf$/i.test(arq.name||'')) throw new Error('envie o certificado em PDF');
    await carregarLib();
    var bytes=new Uint8Array(await arq.arrayBuffer()), pdf=await window.pdfjsLib.getDocument({data:bytes}).promise, out=[];
    for(var n=1;n<=pdf.numPages;n++){ var pg=await pdf.getPage(n), vp=pg.getViewport({scale:1}), tc=await pg.getTextContent();
      var c=certificado(linhas(tc.items,vp.width),vp.width); if(c) out.push(c); }
    return out;
  }
  window.ftaCert={ler:ler,_certificado:certificado,_linhas:linhas};
})();
