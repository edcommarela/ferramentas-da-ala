/* Modelo de convite com a imagem da mão (formato de tela de celular, 9:16).
   Uso: const r = await ConviteModelo.render({ ala, rodape, blocos:[...] });  -> { jpg:Blob, dataUrl, W, H }
   Tipos de bloco: titulo, saudacao, texto, divisor, destaque, colunas, rotval, meta, linhas, lista, aviso, extra, final */
(function(){
  var BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^\/]*$/, '') : '';
  function carregar(src){ return new Promise(function(res){ var i = new Image(); i.onload = function(){ res(i); }; i.onerror = function(){ res(null); }; i.src = src; }); }
  async function render(cfg){
    var W = 899, K = 1080 / W, CX = 449.5, LARG = 700, NAVY = '#14224a', OURO = '#a1823a';
    var SERIF = '"Source Serif 4", "Cormorant Garamond", Georgia, "Times New Roman", serif';
    var TITLE = '"Playfair Display", "Cormorant Garamond", Georgia, serif', CORM = '"Cormorant Garamond", ' + SERIF;
    try{ await Promise.all(['italic 700 40px "Playfair Display"', '600 40px "Cormorant Garamond"', 'italic 600 30px "Cormorant Garamond"', '600 30px "Source Serif 4"'].map(function(f){ return document.fonts.load(f); })); }catch(e){}
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    function quebrar(txt, fonte, larg){ ctx.font = fonte; var pal = String(txt).split(/\s+/), L = [], at = ''; pal.forEach(function(p){ var t = at ? at + ' ' + p : p; if(ctx.measureText(t).width > larg && at){ L.push(at); at = p; } else at = t; }); if(at) L.push(at); return L; }
    function ajustar(txt, est, tam, min, larg, fam){ var s = tam; ctx.font = est + ' ' + s + 'px ' + fam; while(ctx.measureText(txt).width > larg && s > min){ s -= 2; ctx.font = est + ' ' + s + 'px ' + fam; } return s; }
    function divisor(y){ ctx.strokeStyle = '#e1d4b0'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(97, y); ctx.lineTo(802, y); ctx.stroke(); }
    function rr(x, y, w, h, r){ ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
    var B = [];
    (cfg.blocos || []).forEach(function(b){
      if(b.t === 'titulo'){ var s = ajustar(b.txt, 'italic 700', 78, 40, LARG, TITLE); B.push({ h: 96, d: function(y){ ctx.font = 'italic 700 ' + s + 'px ' + TITLE; ctx.fillStyle = NAVY; ctx.textAlign = 'center'; ctx.fillText(b.txt, CX, y + 72); } }); }
      else if(b.t === 'saudacao'){ var sN = ajustar(b.nome, '700', 46, 30, LARG, SERIF), nL = quebrar(b.nome, '700 ' + sN + 'px ' + SERIF, LARG); B.push({ h: 44 + nL.length * 56, d: function(y){ ctx.textAlign = 'center'; ctx.font = 'italic 600 28px ' + SERIF; ctx.fillStyle = OURO; ctx.fillText(b.rot, CX, y + 28); ctx.font = '700 ' + sN + 'px ' + SERIF; ctx.fillStyle = NAVY; nL.forEach(function(l, i){ ctx.fillText(l, CX, y + 30 + sN + i * 56); }); } }); }
      else if(b.t === 'texto'){ var L = quebrar(b.txt, '400 28px ' + SERIF, LARG); B.push({ h: L.length * 38 + 6, d: function(y){ ctx.textAlign = 'center'; ctx.font = '400 28px ' + SERIF; ctx.fillStyle = NAVY; L.forEach(function(l, i){ ctx.fillText(l, CX, y + 28 + i * 38); }); } }); }
      else if(b.t === 'divisor'){ B.push({ h: 2, d: divisor }); }
      else if(b.t === 'destaque'){ var sT = ajustar(b.txt, '700', 40, 28, LARG, SERIF), tL = quebrar(b.txt, '700 ' + sT + 'px ' + SERIF, LARG); B.push({ h: 40 + tL.length * 52, d: function(y){ ctx.textAlign = 'center'; ctx.font = '600 20px ' + SERIF; ctx.fillStyle = OURO; ctx.fillText(b.rot.toUpperCase().split('').join(' '), CX, y + 20); ctx.font = '700 ' + sT + 'px ' + SERIF; ctx.fillStyle = NAVY; tL.forEach(function(l, i){ ctx.fillText(l, CX, y + 64 + i * 52); }); } }); }
      else if(b.t === 'colunas'){
        var n = b.itens.length, cx = n === 1 ? [CX] : n === 2 ? [340, 644] : [225, CX, 674], lw = n === 1 ? LARG : n === 2 ? 400 : 230;
        var tam = 38; b.itens.forEach(function(it){ tam = Math.min(tam, ajustar(it.val, '700', 38, 22, lw, SERIF)); });
        B.push({ h: 80, d: function(y){ ctx.textAlign = 'center'; b.itens.forEach(function(it, i){ ctx.font = '400 26px ' + SERIF; ctx.fillStyle = '#333'; ctx.fillText(it.rot, cx[i], y + 24); ctx.font = '700 ' + tam + 'px ' + SERIF; ctx.fillStyle = NAVY; ctx.fillText(it.val, cx[i], y + 68); }); } });
      }
      else if(b.t === 'rotval'){ var sV = ajustar(b.val, '700', 34, 22, LARG, SERIF), vL = quebrar(b.val, '700 ' + sV + 'px ' + SERIF, LARG); B.push({ h: 34 + vL.length * 42, d: function(y){ ctx.textAlign = 'center'; ctx.font = '400 26px ' + SERIF; ctx.fillStyle = '#333'; ctx.fillText(b.rot, CX, y + 24); ctx.font = '700 ' + sV + 'px ' + SERIF; ctx.fillStyle = NAVY; vL.forEach(function(l, i){ ctx.fillText(l, CX, y + 62 + i * 42); }); } }); }
      else if(b.t === 'meta'){ var mL = quebrar(b.txt, '400 24px ' + SERIF, LARG); B.push({ h: mL.length * 32 + 4, d: function(y){ ctx.textAlign = 'center'; ctx.font = '400 24px ' + SERIF; ctx.fillStyle = '#444'; mL.forEach(function(l, i){ ctx.fillText(l, CX, y + 24 + i * 32); }); } }); }
      else if(b.t === 'linhas'){ var L2 = []; b.itens.forEach(function(x){ quebrar(x.t, x.e + ' 23px ' + SERIF, LARG).forEach(function(s){ L2.push({ t: s, e: x.e }); }); }); B.push({ h: L2.length * 32 + 4, d: function(y){ ctx.textAlign = 'center'; ctx.fillStyle = '#3a3a3a'; L2.forEach(function(x, i){ ctx.font = x.e + ' 23px ' + SERIF; ctx.fillText(x.t, CX, y + 24 + i * 32); }); } }); }
      else if(b.t === 'lista'){ var LL = []; b.itens.forEach(function(x){ quebrar(x, '400 26px ' + SERIF, 600).forEach(function(s, k){ LL.push({ t: s, p: k === 0 }); }); }); B.push({ h: 34 + LL.length * 36, d: function(y){ ctx.textAlign = 'center'; ctx.font = '600 20px ' + SERIF; ctx.fillStyle = OURO; ctx.fillText(b.rot.toUpperCase().split('').join(' '), CX, y + 20); ctx.textAlign = 'left'; LL.forEach(function(x, i){ if(x.p){ ctx.fillStyle = OURO; ctx.font = '700 26px ' + SERIF; ctx.fillText('•', 150, y + 60 + i * 36); } ctx.fillStyle = NAVY; ctx.font = '400 26px ' + SERIF; ctx.fillText(x.t, 178, y + 60 + i * 36); }); ctx.textAlign = 'center'; } }); }
      else if(b.t === 'aviso'){ var aL = quebrar(b.txt, '700 27px ' + SERIF, 620), ah = aL.length * 36 + 40; B.push({ h: ah, d: function(y){ ctx.fillStyle = NAVY; rr(97, y, 705, ah, 6); ctx.fill(); ctx.textAlign = 'center'; ctx.font = '700 27px ' + SERIF; ctx.fillStyle = '#f6f1e6'; aL.forEach(function(l, i){ ctx.fillText(l, CX, y + 42 + i * 36); }); } }); }
      else if(b.t === 'extra'){ var eL = []; b.itens.forEach(function(t){ quebrar(t, '400 22px ' + SERIF, LARG).forEach(function(s){ eL.push(s); }); }); if(eL.length) B.push({ h: eL.length * 30 + 4, d: function(y){ ctx.textAlign = 'center'; ctx.font = '400 22px ' + SERIF; ctx.fillStyle = '#444'; eL.forEach(function(l, i){ ctx.fillText(l, CX, y + 22 + i * 30); }); } }); }
      else if(b.t === 'final'){ var fL = b.msg ? quebrar(b.msg, 'italic 400 24px ' + SERIF, LARG) : [], aS = b.assina ? quebrar(b.assina, 'italic 600 27px ' + SERIF, LARG) : []; B.push({ h: fL.length * 32 + aS.length * 34 + 14, d: function(y){ ctx.textAlign = 'center'; ctx.font = 'italic 400 24px ' + SERIF; ctx.fillStyle = '#555'; fL.forEach(function(l, i){ ctx.fillText(l, CX, y + 22 + i * 32); }); ctx.font = 'italic 600 27px ' + SERIF; ctx.fillStyle = '#8a6d2b'; aS.forEach(function(l, i){ ctx.fillText(l, CX, y + fL.length * 32 + 30 + i * 34); }); } }); }
    });
    var CARD_Y = 645, PAD = 56, GAP0 = 22, n = B.length;
    var natural = B.reduce(function(s, b){ return s + b.h; }, 0) + GAP0 * (n - 1) + PAD * 2;
    var cardH = Math.max(natural, 855), extraEsp = Math.min((cardH - natural) / (n - 1 || 1), 26);
    var H = Math.max(1599, CARD_Y + cardH + 100);
    cv.width = Math.round(W * K); cv.height = Math.round(H * K); ctx.scale(K, K); ctx.textBaseline = 'alphabetic';
    var gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1d2a52'); gr.addColorStop(190 / H, '#6f7fa8'); gr.addColorStop(300 / H, '#dfe0e6'); gr.addColorStop(560 / H, '#d8d0c0'); gr.addColorStop(1, '#b3a894'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    var mao = await carregar(BASE + 'mao-convite.jpg');
    if(mao){ var hh = Math.round(mao.height * (W / mao.width)), off = document.createElement('canvas'); off.width = W; off.height = hh; var o = off.getContext('2d'); o.drawImage(mao, 0, 0, W, hh); o.globalCompositeOperation = 'destination-in'; var m = o.createLinearGradient(0, 0, 0, hh); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(70 / hh, 'rgba(0,0,0,1)'); m.addColorStop(1 - 40 / hh, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = m; o.fillRect(0, 0, W, hh); ctx.drawImage(off, 0, 214); }
    ctx.strokeStyle = '#13224a'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, W - 14, H - 14);
    var R = 34, X0 = 27, Y0 = 27, X1 = W - 27, Y1 = H - 27;
    ctx.strokeStyle = '#c8a95a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X0 + R, Y0); ctx.lineTo(X1 - R, Y0); ctx.arc(X1, Y0, R, Math.PI, Math.PI / 2, true); ctx.lineTo(X1, Y1 - R); ctx.arc(X1, Y1, R, 3 * Math.PI / 2, Math.PI, true); ctx.lineTo(X0 + R, Y1); ctx.arc(X0, Y1, R, 0, 3 * Math.PI / 2, true); ctx.lineTo(X0, Y0 + R); ctx.arc(X0, Y0, R, Math.PI / 2, 0, true); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = '#c8a95a'; [[CX, 27], [CX, H - 27]].forEach(function(p){ ctx.beginPath(); ctx.moveTo(p[0] - 26, p[1]); ctx.lineTo(p[0], p[1] - 9); ctx.lineTo(p[0] + 26, p[1]); ctx.lineTo(p[0], p[1] + 9); ctx.closePath(); ctx.fill(); });
    ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 8; ctx.fillStyle = '#f6f1e6';
    ctx.font = '600 41px ' + CORM; ctx.fillText('A Igreja de Jesus Cristo', CX, 98); ctx.fillText('dos Santos dos Últimos Dias', CX, 144);
    ctx.font = 'italic 600 34px ' + CORM; ctx.fillStyle = '#ead9a6'; ctx.fillText(cfg.ala || 'Ala', CX, 192); ctx.shadowBlur = 0;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 12; ctx.fillStyle = '#f6f1e6'; rr(53, CARD_Y, 793, cardH, 14); ctx.fill(); ctx.restore();
    ctx.strokeStyle = '#d9c9a0'; ctx.lineWidth = 1.5; rr(63, CARD_Y + 10, 773, cardH - 20, 8); ctx.stroke();
    var y = CARD_Y + PAD; B.forEach(function(b){ b.d(y); y += b.h + GAP0 + extraEsp; });
    ctx.textAlign = 'center'; ctx.font = '600 24px ' + SERIF; ctx.fillStyle = NAVY; ctx.fillText(cfg.rodape || '', CX, CARD_Y + cardH + 62);
    var jpg = await new Promise(function(res){ cv.toBlob(res, 'image/jpeg', 0.93); });
    return { jpg: jpg, dataUrl: cv.toDataURL('image/jpeg', 0.93), W: W, H: H };
  }
  window.ConviteModelo = { render: render };
})();
