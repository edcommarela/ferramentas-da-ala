/* Autorização dos Pais ou Responsáveis (V.2) e Autorização para Uso de Imagem: escreve os dados sobre os PDFs originais (pasta modelos/).
   ftaAutorizacao.gerar({evento, itens:[{jovem,resp1,resp2,aut}]}) -> Promise<Uint8Array>
   Cada jovem gera: 1 página da autorização + (se o responsável autorizou) 2 páginas de uso de imagem. Precisa do pdf-lib (window.PDFLib). */
(function(){
  var AUT='modelos/autorizacao-pais-responsaveis-v2.pdf', IMG='modelos/uso-de-imagem.pdf';
  function base(){ var s=(document.currentScript&&document.currentScript.src)||''; return s?s.replace(/[^\/]*$/,''):''; }
  var BASE=base();
  function limpa(t){ return String(t==null?'':t).replace(/\s+/g,' ').trim().replace(/[^\u0020-\u007E\u00A0-\u00FF\u2014\u2013\u2022]/g,'').replace(/\u2022/g,'-'); }
  function dt(s){ if(!s) return ''; var p=String(s).slice(0,10).split('-'); return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:String(s); }
  function junta(a,sep){ return a.map(limpa).filter(Boolean).join(sep||' · '); }
  function nenhum(v){ v=limpa(v).toLowerCase().replace(/[().]/g,''); return !v||/^(nenhum|nenhuma|nenhum ?a|nao|não|n\/a|na|—|-|nada|sem .*)$/.test(v); }
  async function carregar(url){ var r=await fetch(url); if(!r.ok) throw new Error('modelo não encontrado'); return new Uint8Array(await r.arrayBuffer()); }
  async function gerar(d,bytes){
    var L=window.PDFLib; if(!L) throw new Error('gerador de PDF indisponível');
    var A=await L.PDFDocument.load((bytes&&bytes.aut)||await carregar(BASE+AUT)), I=await L.PDFDocument.load((bytes&&bytes.img)||await carregar(BASE+IMG));
    var out=await L.PDFDocument.create(), f=await out.embedFont(L.StandardFonts.Helvetica), fb=await out.embedFont(L.StandardFonts.HelveticaBold), preto=L.rgb(0,0,0), e=d.evento||{};
    function esc(pg,x,yTop,txt,max,tam,ft,cor){ /* yTop = linha de base medida do topo da página */
      txt=limpa(txt); if(!txt) return; tam=tam||8; ft=ft||f;
      while(max&&ft.widthOfTextAtSize(txt,tam)>max&&tam>5.2) tam-=0.25;
      if(max&&ft.widthOfTextAtSize(txt,tam)>max){ while(txt.length>3&&ft.widthOfTextAtSize(txt+'…',tam)>max) txt=txt.slice(0,-1); txt=txt.trim()+'…'; }
      pg.drawText(txt,{x:x,y:pg.getHeight()-yTop,size:tam,font:ft,color:cor||preto});
    }
    function X(pg,x,yTop){ pg.drawText('X',{x:x+0.8,y:pg.getHeight()-yTop-1.6,size:9,font:fb,color:preto}); }
    function quebra(txt,max,tam,ft){ var ps=limpa(txt).split(' '),ls=[],c=''; ps.forEach(function(p){ var t=c?c+' '+p:p; if(ft.widthOfTextAtSize(t,tam)>max&&c){ ls.push(c); c=p; } else c=t; }); if(c) ls.push(c); return ls; }
    function idade(nasc,ref){ if(!nasc) return ''; var n=new Date(nasc),r=ref?new Date(ref):new Date(); if(isNaN(n)||isNaN(r)) return ''; var i=r.getFullYear()-n.getFullYear(); if(r.getMonth()<n.getMonth()||(r.getMonth()===n.getMonth()&&r.getDate()<n.getDate())) i--; return i>=0&&i<120?i+' anos':''; }
    function anexoMedico(pg,f,fb,e,j,r1,r2,a,det,sem,periodo){
      var H=pg.getHeight(), M=40, W=515, y=34, cin=L.rgb(0.36,0.33,0.28), ouro=L.rgb(0.663,0.506,0.18), azul=L.rgb(0.173,0.227,0.275), borda=L.rgb(0.863,0.824,0.714), verm=L.rgb(0.69,0.22,0.17), vfundo=L.rgb(0.984,0.914,0.898), vbord=L.rgb(0.89,0.70,0.66);
      function T(x,yt,t,tam,ft,cor){ pg.drawText(limpa(t),{x:x,y:H-yt,size:tam,font:ft||f,color:cor||preto}); }
      function R(x,yt,w,h,o){ pg.drawRectangle(Object.assign({x:x,y:H-yt-h,width:w,height:h},o)); }
      T(M,y+17,'Informações médicas',20,fb,azul); y+=26;
      var sub=quebra('Anexo da Autorização dos Pais ou Responsáveis · '+limpa(e.nome)+(periodo?' · '+periodo:'')+(a.ala?'':''),W,8.5,f); sub.forEach(function(l){ T(M,y+8,l,8.5,f,cin); y+=11; });
      pg.drawLine({start:{x:M,y:H-y-3},end:{x:M+W,y:H-y-3},thickness:2.4,color:ouro}); y+=16;
      /* cartão do participante */
      var r=(r1&&r1.nome)?r1:r2, outro=(r===r1)?r2:r1, cont=r&&r.nome?limpa(r.nome)+(r.parentesco?' ('+limpa(r.parentesco).toLowerCase()+')':'')+(r.telefone?' · '+limpa(r.telefone):''):'';
      var seg=outro&&outro.nome?limpa(outro.nome)+(outro.parentesco?' ('+limpa(outro.parentesco).toLowerCase()+')':'')+(outro.telefone?' · '+limpa(outro.telefone):''):'';
      var nasc=dt(j.nascimento)+(idade(j.nascimento,e.inicio)?' · '+idade(j.nascimento,e.inicio):'');
      var ch=seg?96:66; R(M,y,W,ch,{borderColor:borda,borderWidth:1,color:L.rgb(1,1,1)});
      function campo(x,yt,rot,val,max){ T(x,yt+6,rot.toUpperCase(),6.8,f,cin); var t=limpa(val),tam=10.5; while(fb.widthOfTextAtSize(t,tam)>max&&tam>7) tam-=0.5; T(x,yt+19,t,tam,fb); }
      campo(M+12,y+8,'Participante',j.nome,230); campo(M+270,y+8,'Nascimento / idade',nasc,230);
      campo(M+12,y+36,'Tipo sanguíneo',j.sangue||'—',230); campo(M+270,y+36,'Contato de emergência',cont||'—',235);
      if(seg) campo(M+12,y+64,'Segundo responsável',seg,480);
      y+=ch+14;
      /* alergias em destaque */
      var al=det.filter(function(c){return c[0]==='Alergias'})[0], outros=det.filter(function(c){return c[0]!=='Alergias'});
      if(al){ var lw=fb.widthOfTextAtSize('ATENÇÃO - ALERGIAS:',10.5)+8, ls=quebra(al[1],W-30-lw,10.5,f), h=14+Math.max(1,ls.length)*13;
        R(M,y,W,h,{borderColor:vbord,borderWidth:1,color:vfundo}); R(M,y,6,h,{color:verm});
        T(M+16,y+17,'ATENÇÃO - ALERGIAS:',10.5,fb,verm); ls.forEach(function(l,i){ T(M+16+lw,y+17+i*13,l,10.5,f); }); y+=h+10; }
      /* demais itens */
      outros.forEach(function(c){ var ls=quebra(c[1],W-30,10.5,f), h=22+ls.length*13;
        R(M,y,W,h,{borderColor:borda,borderWidth:1,color:L.rgb(1,1,1)}); R(M,y,6,h,{color:ouro});
        T(M+16,y+13,c[0].toUpperCase(),7.2,fb,cin); ls.forEach(function(l,i){ T(M+16,y+28+i*13-2,l,10.5,f); }); y+=h+8; });
      if(sem.length){ y+=6; T(M,y+9,'Sem informações a relatar:',9,f,L.rgb(0.18,0.42,0.31)); y+=16; var x=M;
        sem.forEach(function(t){ var w=f.widthOfTextAtSize(t,8.5)+16; if(x+w>M+W){ x=M; y+=18; } R(x,y,w,14,{color:L.rgb(0.894,0.941,0.91)}); T(x+8,y+10.3,t,8.5,f,L.rgb(0.18,0.42,0.31)); x+=w+6; }); y+=26; }
      var nota=quebra('Informações preenchidas pelo responsável no formulário de inscrição'+(a.em?', em '+dt(a.em):'')+'. Em caso de emergência, os líderes entram em contato com o responsável acima.',W,8.5,f);
      y+=6; nota.forEach(function(l){ T(M,y+8,l,8.5,f,cin); y+=11; }); y+=36;
      [[M,'Ciente - responsável 01'],[M+W/2+15,'Ciente - responsável 02']].forEach(function(c){ var w=W/2-15; pg.drawLine({start:{x:c[0],y:H-y},end:{x:c[0]+w,y:H-y},thickness:0.8,color:preto}); var tw=f.widthOfTextAtSize(c[1],8); T(c[0]+(w-tw)/2,y+11,c[1],8,f); });
      pg.drawLine({start:{x:M,y:28},end:{x:M+W,y:28},thickness:0.6,color:borda});
      T(M,H-20,'Ferramentas da Ala · Desenvolvido por Commarela',7,f,cin); var nm=limpa(j.nome); T(M+W-f.widthOfTextAtSize(nm,7),H-20,nm,7,f,cin);
    }
    var lideres=(e.lideres&&e.lideres.length?e.lideres:(e.adulto_resp?[{nome:e.adulto_resp,tel:e.adulto_tel}]:[]));
    var periodo=e.inicio?dt(e.inicio)+(e.fim&&e.fim!==e.inicio?' a '+dt(e.fim):''):'';
    var itens=d.itens||[], n=0;
    if(d.imagemUnica){ await imagemUnica(itens); return out.save(); }
    /* ---- termo único de uso de imagem: 1º jovem nas págs. 1 e 2, os demais em "Cedentes Adicionais" (6 na pág. 2 e 8 em cada continuação) ---- */
    async function imagemUnica(its){
      its=its.filter(function(it){return it.jovem&&it.jovem.nome&&it.aut&&it.aut.imagem});
      if(!its.length) throw new Error('nenhum responsável autorizou o uso de imagem');
      function rs(it){ return (it.resp1&&it.resp1.nome)?it.resp1:(it.resp2||{}); }
      function par(r){ return limpa(r.nome)+(r.parentesco?' ('+limpa(r.parentesco).toLowerCase()+')':''); }
      var resto=its.slice(1), tot=2+Math.max(0,Math.ceil((resto.length-6)/8)), ini=[0,1]; for(var i=2;i<tot;i++) ini.push(2);
      var pgs=(await out.copyPages(I,ini)).map(function(p){return out.addPage(p)}), j=its[0].jovem, r=rs(its[0]);
      esc(pgs[0],530,65.6,String(tot),16,8.5,fb);
      esc(pgs[0],36,169,j.nome,205,9); esc(pgs[0],259,169,j.cpf,85,9); esc(pgs[0],353,169,limpa(j.telefone)||r.telefone,100,9); esc(pgs[0],36,193,junta([j.endereco,j.cidade]),215,9);
      var ds=quebra('Fotos e vídeos - '+limpa(e.nome),142,8,f).slice(0,2); ds.forEach(function(l,k){ esc(pgs[0],259,ds.length===1?193:189+k*9,l,145,ds.length===1?8.5:7.5); });
      esc(pgs[1],36,72,j.nome,370,9); esc(pgs[1],36,172,par(r),205,9); esc(pgs[1],36,192,junta([r.endereco,r.cidade]),400,9); esc(pgs[1],458,192,r.telefone,115,9);
      for(i=2;i<tot;i++){ esc(pgs[i],36,73,j.nome,370,9); esc(pgs[i],556,40,String(i+1),20,9,fb); }
      resto.forEach(function(it,k){
        var p=k<6?1:2+Math.floor((k-6)/8), y=p===1?259.1+72*k:168.8+72*((k-6)%8), pg=pgs[p], q=it.jovem, g=rs(it), eq=junta([q.endereco,q.cidade]), eg=junta([g.endereco,g.cidade]), tq=limpa(q.telefone), tg=limpa(g.telefone);
        esc(pg,36,y+21,q.nome,188,9); esc(pg,231,y+21,q.cpf,100,9); esc(pg,337,y+21,par(g),154,9);
        esc(pg,36,y+45,eq,188,8.5); esc(pg,231,y+45,tq||tg,100,9); if(eg&&eg.toLowerCase()!==eq.toLowerCase()) esc(pg,337,y+45,eg,154,8.5);
        if(tg&&tq&&tg.replace(/\D/g,'')!==tq.replace(/\D/g,'')) esc(pg,497,y+43,tg,77,9);
      });
    }
    for(var k=0;k<itens.length;k++){
      var it=itens[k], j=it.jovem||{}, r1=it.resp1||{}, r2=it.resp2||{}, m=j.medico||{}, a=it.aut||{}; if(!j.nome) continue;
      /* ---- autorização (V.2) ---- */
      var pg=out.addPage((await out.copyPages(A,[0]))[0]); n++;
      function V(x,yl,t,max){ esc(pg,x,yl+17.2,t,max,8.2); }
      V(40,160,e.nome,370); V(427,160,periodo,140);
      V(40,182,e.local,370); V(427,182,e.cidade_uf,140);
      V(40,208,lideres.map(function(l){return l.nome}).join(' | '),370); V(427,208,lideres.map(function(l){return l.tel}).filter(Boolean).join(' | '),135);
      V(40,288,j.nome,370); V(427,288,dt(j.nascimento),140);
      V(40,308,j.naturalidade,125); V(169,308,j.rg,125); V(298,308,j.orgao,125); V(427,308,dt(j.expedicao),140);
      V(169,330,j.outro_doc,125); V(427,330,j.telefone,140);
      V(40,352,j.endereco,370); V(427,352,j.cidade,140);
      V(40,374,j.sangue,125); V(169,374,j.ala,190); V(362,374,j.estaca,200);
      var sx=limpa(j.sexo).toLowerCase(); if(sx.indexOf('fem')===0||sx==='f') X(pg,112.3,347.5); else if(sx) X(pg,42.3,347.5);
      [[r1,406.5],[r2,486.5]].forEach(function(rr){ var r=rr[0],y=rr[1]; if(!r.nome) return; var pa=limpa(r.parentesco).toLowerCase();
        var xs=/^pai/.test(pa)?208.3:/^m[aã]e/.test(pa)?252.3:/^tutor/.test(pa)?302.3:pa?356.3:0; if(xs) X(pg,xs,y); });
      [[r1,410],[r2,492]].forEach(function(rr){ var r=rr[0],y=rr[1]; if(!r.nome) return;
        V(40,y,r.nome,370); V(427,y,r.telefone,140);
        V(40,y+22,r.rg,125); V(169,y+22,r.orgao,125); V(298,y+22,dt(r.expedicao),125); V(427,y+22,r.cpf,140);
        V(40,y+44,r.endereco,315); V(362,y+44,r.cidade,200); });
      /* informações médicas */
      var campos=[['Dieta especial',m.dieta,40,584],['Alergias',m.alergias,117.6,584],['Medicação regular',m.medicacao,177.6,584],['Doença crônica',m.cronica,272.6,584],['Outros',m.outros,357.6,584],['Cirurgia/doença grave (12 meses)',m.cirurgia,41.6,608],['Limitações físicas',m.limites,281.6,608]];
      var det=[], sem=[]; campos.forEach(function(c){ if(!nenhum(c[1])){ X(pg,c[2]+1.6,c[3]+10.3); det.push([c[0],limpa(c[1])]); } else sem.push(c[0]); });
      var anexo=false;
      if(det.length){ var tx=det.map(function(c){return c[0]+': '+c[1]}).join('; ');
        if(f.widthOfTextAtSize(tx,5.8)<=272) esc(pg,285,632.6,tx,272,6.2);
        else { esc(pg,285,632.6,'Detalhes na página anexa',272,6.2,fb); anexo=true; } }
      if(!a.imagem) esc(pg,40,121,'ATENÇÃO: o responsável NÃO autorizou o uso de imagem (item 04).',515,8.5,fb,L.rgb(0.75,0.1,0.1));
      if(anexo) anexoMedico(out.addPage([595.32,841.92]),f,fb,e,j,r1,r2,a,det,sem,periodo);
      /* ---- uso de imagem ---- */
      if(a.imagem){
        var cp=await out.copyPages(I,[0,1]); var p1=out.addPage(cp[0]), p2=out.addPage(cp[1]);
        var resp=(r1&&r1.nome)?r1:r2, end=junta([j.endereco,j.cidade]), tel=limpa(j.telefone)||limpa(resp.telefone);
        esc(p1,36,169,j.nome,205,9); esc(p1,259,169,j.cpf,85,9); esc(p1,353,169,tel,100,9);
        esc(p1,36,193,end,215,9);
        var desc='Fotos e vídeos - '+limpa(e.nome), ls=quebra(desc,142,8,f).slice(0,2);
        if(ls.length===1) esc(p1,259,193,ls[0],145,8.5); else { esc(p1,259,189,ls[0],145,7.5); esc(p1,259,198,ls[1],145,7.5); }
        esc(p2,36,72,j.nome,300,9);
        esc(p2,36,172,limpa(resp.nome)+(resp.parentesco?' ('+limpa(resp.parentesco).toLowerCase()+')':''),205,9);
        esc(p2,36,192,junta([resp.endereco,resp.cidade]),400,9); esc(p2,458,192,resp.telefone,120,9);
      }
    }
    if(!n) throw new Error('sem dados completos para gerar');
    return out.save();
  }
  function nomeArq(nome){ return 'Autorizações '+limpa(nome)+'.pdf'; }
  window.ftaAutorizacao={gerar:gerar,nomeArq:nomeArq};
})();
