/* Cache simples para uso offline: tenta a rede e, sem conexão, usa a cópia guardada. */
const V='fta-v191';
const BASE=['./','index.html','estilo.css','app.js','historico.js','ferramentas/quem.js','config.js','lib/supabase.js','ferramentas/cartoes.css','ferramentas/cartoes.js','ferramentas/saida.js','ferramentas/nomes.js','ferramentas/qr.js','ferramentas/salvos.js','ferramentas/mentores.html','mentoria.html','mentor.html','confirmar.html','ferramentas/participacao.js','ferramentas/lembre.html','ferramentas/ata.html','ferramentas/planly.html','ferramentas/cartas.html','ferramentas/jovens.html','ferramentas/ministracao-leitor.js','ferramentas/chamados-leitor.js','metas.html','inscricao.html','ferramentas/inscricoes.js','ferramentas/mao-convite.jpg','ferramentas/batismo-cena.jpg','ferramentas/convite-modelo.js','icones/icone-192.png','icones/icone-512.png','icones/favicon.png','icones/logo-classico.png','icones/convite-mentores.jpg','icones/logo-escuro.png','icones/logo-cinza.png','icones/logo-rosa.png','icones/logo-verde.png','icones/favicon-classico.png','icones/favicon-escuro.png','icones/favicon-cinza.png','icones/favicon-rosa.png','icones/favicon-verde.png','icones/apple-touch-icon.png','manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(BASE.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET') return;
  const u=new URL(r.url); if(u.origin!==location.origin) return; /* chamadas ao Supabase nunca são guardadas */
  e.respondWith(fetch(r).then(res=>{const cp=res.clone(); caches.open(V).then(c=>c.put(r,cp)); return res;}).catch(()=>caches.match(r).then(m=>m||caches.match('index.html'))));
});
