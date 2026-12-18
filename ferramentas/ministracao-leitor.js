/* Lê o PDF "Designações de ministração" (Homens ou Mulheres) do sistema da Igreja.
   Roda no aparelho do usuário; nada é enviado para fora.
   Estrutura do PDF: Distrito > blocos de dupla (coluna da esquerda: quem ministra)
   > famílias designadas (coluna do meio: família; coluna da direita: membros). */
(function(g){
'use strict';
var RE_FONE=/^[+(]?\d[\d\s()+\-\/]{6,}$/;
function nomeNatural(s){ s=(s||'').replace(/\s+/g,' ').trim(); var i=s.indexOf(','); if(i<0) return s; return (s.slice(i+1).trim()+' '+s.slice(0,i).trim()).trim(); }
function fmtFone(t){
  var d=String(t||'').replace(/\D/g,''); if(d.indexOf('55')===0&&d.length>=12) d=d.slice(2);
  if(d.length===11) return '('+d.slice(0,2)+') '+d.slice(2,7)+'-'+d.slice(7);
  if(d.length===10) return '('+d.slice(0,2)+') '+d.slice(2,6)+'-'+d.slice(6);
  if(d.length===9) return d.slice(0,5)+'-'+d.slice(5);
  if(d.length===8) return d.slice(0,4)+'-'+d.slice(4);
  return String(t||'').trim();
}
function linhas(itens,tol){ /* agrupa itens com o mesmo y (mesma linha), ordenados de cima para baixo */
  var o=itens.slice().sort(function(a,b){return a.y-b.y||a.x-b.x}), r=[];
  o.forEach(function(i){ var l=r[r.length-1]; if(l&&Math.abs(l.y-i.y)<=tol){ l.its.push(i); } else r.push({y:i.y,its:[i]}); });
  r.forEach(function(l){ l.its.sort(function(a,b){return a.x-b.x}); l.s=l.its.map(function(i){return i.s}).join(' '); l.bold=l.its[0].bold; });
  return r;
}
function lerPagina(it,W,H,estado,bold){
  /* it: itens {x,y,s,f}; devolve nada, atualiza estado.dist */
  var ev=[]; /* eventos ordenados por y: títulos de distrito e cabeçalhos de bloco */
  var lab=it.filter(function(i){return i.s==='Membro da presidência:'});
  var hd=it.filter(function(i){return /^Distrito\s+\d+$/.test(i.s)});
  lab.forEach(function(l){
    var linha=it.filter(function(i){return Math.abs(i.y-l.y)<=2&&i.x>l.x});
    var nome=linha.filter(function(i){return i.s.indexOf('|')<0}).map(function(i){return i.s}).join(' ').trim();
    var contato=linha.filter(function(i){return i.s.indexOf('|')>=0}).map(function(i){return i.s}).join(' ');
    var tel=(contato.split('|')[0]||'').trim();
    var ehTitulo=hd.some(function(h){return l.y>h.y&&l.y-h.y<30});
    ev.push({y:l.y,t:ehTitulo?'titulo':'bloco',nome:nome,tel:tel});
  });
  hd.forEach(function(h){ ev.push({y:h.y,t:'dist',n:+h.s.replace(/\D/g,'')}); });
  ev.sort(function(a,b){return a.y-b.y});
  var pontos=it.filter(function(i){return /^\. \./.test(i.s)}).map(function(i){return i.y}).sort(function(a,b){return a-b});
  var fimPag=H-42, blocos=ev.filter(function(e){return e.t==='bloco'});
  var x1=W*0.245, x2=W*0.47, x3=W*0.72, x4=W*0.82;
  ev.forEach(function(e){
    if(e.t==='dist'){ estado.atual={n:e.n,pres:'',tel:'',duplas:[]}; estado.dist.push(estado.atual); }
    else if(e.t==='titulo'&&estado.atual){ estado.atual.pres=nomeNatural(e.nome); }
  });
  /* se a página não tem "Distrito N" (continuação), usa o distrito anterior */
  blocos.forEach(function(b){
    if(!estado.atual) return;
    if(!estado.atual.pres&&b.nome){ estado.atual.pres=nomeNatural(b.nome); }
    if(!estado.atual.tel&&b.tel){ estado.atual.tel=fmtFone(b.tel); }
    var fim=fimPag; for(var k=0;k<pontos.length;k++){ if(pontos[k]>b.y+2){ fim=pontos[k]-1; break; } }
    var mem=it.filter(function(i){return i.y>b.y+3&&i.y<fim&&!/^\. \./.test(i.s)});
    var esq=mem.filter(function(i){return i.x<x1}), meio=mem.filter(function(i){return i.x>=x1&&i.x<x2}), dir=mem.filter(function(i){return i.x>=x2});
    /* quem ministra */
    var min=[]; linhas(esq,1.6).forEach(function(l){
      if(l.bold){ var u=min[min.length-1]; if(u&&!u.dados&&l.s.indexOf(',')<0){ u.nome+=' '+l.s; } else min.push({nome:l.s,tel:'',dados:false}); }
      else { var u2=min[min.length-1]; if(u2){ u2.dados=true; if(!u2.tel&&RE_FONE.test(l.s)) u2.tel=l.s; } }
    });
    /* famílias */
    var fams=[]; linhas(meio,1.6).forEach(function(l){
      if(l.bold){ var f=fams[fams.length-1]; if(f&&!f.dados&&l.s.indexOf(',')<0&&f.nome.indexOf(',')>=0&&f.y>l.y-12){ f.nome+=' '+l.s; } else fams.push({nome:l.s,y:l.y,dados:false,mem:[]}); }
      else { var f2=fams[fams.length-1]; if(f2) f2.dados=true; }
    });
    linhas(dir,1.6).forEach(function(l){
      var nomeIts=l.its.filter(function(i){return i.x<x3});
      if(!nomeIts.length) return;
      var nome=nomeIts.map(function(i){return i.s}).join(' ');
      var gen=l.its.filter(function(i){return i.x>=x3&&i.x<x4}).map(function(i){return i.s}).join('');
      if(!fams.length) fams.push({nome:'',y:l.y,dados:true,mem:[]});
      var alvo=fams[0]; fams.forEach(function(f){ if(f.y<=l.y+2) alvo=f; });
      alvo.mem.push({nome:nomeNatural(nome),sexo:/^F/i.test(gen)?'F':/^M/i.test(gen)?'M':''});
    });
    estado.atual.duplas.push({
      min:min.map(function(u){return {nome:nomeNatural(u.nome),tel:fmtFone(u.tel)}}),
      fam:fams.map(function(f){ return {nome:f.nome.indexOf(',')>=0?nomeNatural(f.nome):f.nome,pessoa:f.nome.indexOf(',')>=0,mem:f.mem}; })
    });
  });
}
async function ler(pdfjsLib,buf){
  var doc=await pdfjsLib.getDocument({data:new Uint8Array(buf)}).promise;
  var estado={dist:[],atual:null}, emitido='', ala='';
  for(var p=1;p<=doc.numPages;p++){
    var pg=await doc.getPage(p), vp=pg.getViewport({scale:1}), tc=await pg.getTextContent();
    var it=tc.items.filter(function(i){return i.str&&i.str.trim()}).map(function(i){return {x:i.transform[4],y:vp.height-i.transform[5],s:i.str.trim(),f:i.fontName}});
    /* fonte em negrito = fonte do nome do membro da presidência (texto à direita do rótulo) */
    var lab=it.filter(function(i){return i.s==='Membro da presidência:'})[0], bold=null;
    if(lab){ var nm=it.filter(function(i){return Math.abs(i.y-lab.y)<=2&&i.x>lab.x+5&&i.s.indexOf('|')<0})[0]; if(nm) bold=nm.f; }
    it.forEach(function(i){ i.bold=(i.f===bold); });
    if(!ala){ var a=it.filter(function(i){return i.y<45&&i.x>vp.width*0.55&&/\(\d+\)/.test(i.s)})[0]; if(a) ala=a.s.replace(/\s*\(\d+\)/,''); }
    if(!emitido){ var d=it.filter(function(i){return i.y>vp.height-45&&/^\d{1,2}\s+[A-Za-z]{3}\s+\d{4}$/.test(i.s)})[0]; if(d) emitido=d.s; }
    lerPagina(it,vp.width,vp.height,estado,bold);
  }
  var dist=estado.dist.filter(function(d){return d.duplas.length}).sort(function(a,b){return a.n-b.n});
  var duplas=0, fam=0; dist.forEach(function(d){ duplas+=d.duplas.length; d.duplas.forEach(function(x){ fam+=x.fam.length; }); });
  return {distritos:dist,duplas:duplas,familias:fam,ala:ala,emitido:emitido};
}
g.MinLeitor={ler:ler,nomeNatural:nomeNatural,fmtFone:fmtFone};
})(typeof window!=='undefined'?window:globalThis);
