/* Link individual (líderes): criar, buscar, copiar link, WhatsApp, abrir e apagar.
   window.ftaListaLinks(cfg) desenha dentro de cfg.el. Usada no Estoque da Família e no Planejamento Financeiro. */
(function(){
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function sem(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
  function ld(src){return new Promise(function(ok,er){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=function(){er(new Error('falha ao carregar '+src))};document.head.appendChild(s)})}
  function copia(t){if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t).then(function(){return true},function(){prompt('Copie o link:',t)});prompt('Copie o link:',t);return Promise.resolve(false)}
  function quando(t){var d=Math.floor((Date.now()-new Date(t))/86400000);return d<=0?'hoje':d===1?'ontem':'há '+d+' dias'}
  function estilo(){if(document.getElementById('llCss'))return;var s=document.createElement('style');s.id='llCss';s.textContent='.ll .bloco{background:#fff;border:1px solid var(--line,#DCD2B6);border-radius:12px;padding:12px 14px;margin-top:12px}.ll input{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px;border:1px solid var(--line,#DCD2B6);border-radius:8px;background:#fff}.ll .ac{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.ll button,.ll a.bt{font:inherit;font-weight:600;font-size:14px;padding:8px 13px;border:0;border-radius:9px;background:var(--navy,#2C3A46);color:#FAF6EC;cursor:pointer;text-decoration:none;display:inline-block}.ll button.cl,.ll a.bt.cl{background:#fff;color:var(--navy,#2C3A46);border:1px solid var(--gold,#A9812E)}.ll button.pe{background:#fff;color:var(--danger,#9B4436);border:1px solid #cdbf94}.ll .l{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.ll .l b{color:var(--navy,#2C3A46);font-size:16px}.ll .nota{font-size:13px;color:var(--soft,#5B5548);margin:4px 0}.ll .erro{color:var(--danger,#9B4436);font-size:14px}.ll .barra{height:10px;background:#F2ECDC;border-radius:8px;overflow:hidden;margin-top:6px}.ll .barra i{display:block;height:100%;background:var(--gold,#A9812E)}.ll .barra i.ok{background:var(--ok,#2F6B4F)}.ll .tag{display:inline-block;font-size:11.5px;padding:2px 8px;border-radius:9px;background:#FBEFD0;color:#8A6A12;font-weight:600;margin:6px 6px 0 0}.ll .tag.r{background:#F6DDD8;color:var(--danger,#9B4436)}.ll .tag.v{background:#E3F1E9;color:var(--ok,#2F6B4F)}';document.head.appendChild(s)}
  window.ftaListaLinks=async function(cfg){
    estilo();var el=cfg.el,L=[],sb,Q=function(s){return el.querySelector(s)};
    el.classList.add('ll');
    el.innerHTML='<div class="bloco"><b style="color:var(--navy,#2C3A46)">'+esc(cfg.tNovo)+'</b><p class="nota">'+esc(cfg.nNovo)+'</p><input data-r="nn" maxlength="100" placeholder="'+esc(cfg.phNome)+'" aria-label="'+esc(cfg.rotNome)+'"><input data-r="nt" type="tel" maxlength="30" placeholder="Telefone ou WhatsApp (opcional)" aria-label="Telefone" style="margin-top:8px"><div class="ac"><button data-r="nc" type="button">Criar e gerar link</button></div><div data-r="nl"></div></div><input data-r="bs" placeholder="'+esc(cfg.phBusca)+'" aria-label="Buscar" style="margin-top:12px"><div data-r="n" class="nota"></div><div data-r="c"></div>';
    var c=Q('[data-r=c]'),n=Q('[data-r=n]');
    function wa(nome,tk){return 'https://wa.me/?text='+encodeURIComponent(cfg.waTexto(nome,tk))}
    async function enviado(x){if(!x||!x.reenvio_em)return;var r=await sb.rpc(cfg.rpcEnviado,{p_id:x.id});if(!r.error){x.reenvio_em=null;x.reenvio_contato='';setTimeout(desenha,1500)}}
    var SEL='id,nome,tel,atualizado_em,atualizado_por,token,resumo,reenvio_em,reenvio_contato';
    function desenha(){
      var q=sem(Q('[data-r=bs]').value),v=L.filter(function(x){return !q||sem(x.nome).indexOf(q)>=0}).sort(function(a,b){return (b.reenvio_em?1:0)-(a.reenvio_em?1:0)});
      n.textContent=L.length+' '+(L.length===1?cfg.um:cfg.varios)+(q?' · '+v.length+' na busca':'');
      if(!v.length){c.innerHTML='<div class="bloco"><p class="nota">'+(L.length?'Nada encontrado.':esc(cfg.vazio))+'</p></div>';return}
      c.innerHTML=v.map(function(x){var dias=Math.floor((Date.now()-new Date(x.atualizado_em))/86400000);
        return '<div class="bloco"><div class="l"><b>'+esc(x.nome)+'</b><span class="nota">'+quando(x.atualizado_em)+(x.atualizado_por==='bispado'?' · líder':'')+'</span></div>'
         +(x.reenvio_em?'<div class="tag r" style="display:block;margin:8px 0 0;padding:6px 10px">Pediu o link de novo '+quando(x.reenvio_em)+(x.reenvio_contato?' · '+esc(x.reenvio_contato):'')+'. Reenvie abaixo.</div>':'')
         +cfg.resumo(x,dias)
         +'<div class="ac"><a class="bt" href="'+esc(cfg.abrir(x.token))+'">Abrir e editar</a><button class="cl" data-ed="'+x.id+'">Editar nome</button><button class="cl" data-cp="'+x.id+'">Copiar link</button><a class="bt cl" target="_blank" rel="noopener" data-wa="'+x.id+'" href="'+wa(x.nome,x.token)+'">WhatsApp</a>'+(x.tel?'<span class="nota" style="align-self:center">'+esc(x.tel)+'</span>':'')+'<button class="pe" data-del="'+x.id+'" style="margin-left:auto">Apagar</button></div></div>'}).join('');
      var por=function(id){return L.filter(function(y){return y.id===id})[0]};
      [].forEach.call(c.querySelectorAll('[data-cp]'),function(b){b.onclick=function(){var x=por(b.getAttribute('data-cp'));copia(cfg.link(x.token)).then(function(){b.textContent='Link copiado';enviado(x)})}});
      [].forEach.call(c.querySelectorAll('[data-wa]'),function(a){a.addEventListener('click',function(){enviado(por(a.getAttribute('data-wa')))})});
      [].forEach.call(c.querySelectorAll('[data-ed]'),function(b){b.onclick=async function(){var x=por(b.getAttribute('data-ed'));if(!x)return;var nn=prompt('Nome:',x.nome);if(nn===null)return;nn=nn.trim();if(nn.length<2){alert('Escreva o nome.');return}var tt=prompt('Telefone ou WhatsApp (pode deixar em branco):',x.tel||'');if(tt===null)return;var r=await sb.rpc(cfg.rpcEditar,{p_id:x.id,p_nome:nn,p_tel:tt.trim()});if(r.error){n.innerHTML='<span class="erro">Não foi possível editar. Se for a primeira vez, rode o arquivo "editar nome e telefone.sql" no Supabase.</span>';return}x.nome=nn;x.tel=tt.trim();desenha()}});
      [].forEach.call(c.querySelectorAll('[data-del]'),function(b){b.onclick=async function(){var x=por(b.getAttribute('data-del'));if(!x||!confirm(cfg.apagar(x.nome)))return;var r=await sb.from(cfg.tabela).delete().eq('id',x.id);if(r.error){n.innerHTML='<span class="erro">Não foi possível apagar.</span>';return}L=L.filter(function(y){return y.id!==x.id});desenha()}});
    }
    function recarrega(){return sb.from(cfg.tabela).select(SEL).order('atualizado_em',{ascending:false})}
    var C=window.FTA_CONFIG;
    try{if(!C)await ld('../config.js');if(!window.supabase)await ld('../lib/supabase.js')}catch(e){}
    C=window.FTA_CONFIG||{};
    if(!C.url||!C.chave||!window.supabase){c.innerHTML='<div class="bloco"><p class="nota">Esta parte funciona quando o site está ligado ao banco de dados (Supabase).</p></div>';return}
    sb=window.supabase.createClient(C.url,C.chave,{auth:{persistSession:true,autoRefreshToken:false,detectSessionInUrl:false}});
    var s=await sb.auth.getSession();if(!s.data||!s.data.session){c.innerHTML='<div class="bloco"><p class="erro">Entre de novo no site para usar esta parte.</p></div>';return}
    var p=await sb.rpc('pode_acessar',{p_app:'mentores'});if(!p||p.data!==true){c.innerHTML='<div class="bloco"><p class="nota">Você não tem acesso a esta parte.</p></div>';return}
    if(cfg.soBispado){var pp=await sb.rpc('meu_papel');if(!pp.error&&pp.data!=='bispado'){el.innerHTML='<div class="bloco"><p class="nota">Esta lista é só do Bispado, porque tem dados financeiros das pessoas.</p></div>';return}}
    var r=await recarrega();
    if(r.error){c.innerHTML='<div class="bloco"><p class="erro">'+esc(r.error.message||'Erro ao carregar.')+' Se for a primeira vez, rode o arquivo "'+esc(cfg.sql)+'" no Supabase.</p></div>';return}
    L=r.data||[];desenha();Q('[data-r=bs]').oninput=desenha;
    Q('[data-r=nc]').onclick=async function(){var nome=Q('[data-r=nn]').value.trim(),t=Q('[data-r=nt]').value.trim(),nl=Q('[data-r=nl]');if(nome.length<2){nl.innerHTML='<p class="erro">Escreva o nome.</p>';return}
      var b=Q('[data-r=nc]');b.disabled=true;var k=await sb.rpc(cfg.rpcCriar,{p_nome:nome,p_tel:t});b.disabled=false;
      if(k.error||!k.data){nl.innerHTML='<p class="erro">Não foi possível criar. Se for a primeira vez, rode o arquivo "'+esc(cfg.sql)+'" no Supabase.</p>';return}
      var lk=cfg.link(k.data);nl.innerHTML='<p class="nota" style="margin-top:10px">Link individual de <b>'+esc(nome)+'</b>:</p><input readonly value="'+esc(lk)+'" onclick="this.select()"><div class="ac"><button data-r="c1" type="button">Copiar link</button><a class="bt cl" target="_blank" rel="noopener" href="'+wa(nome,k.data)+'">Enviar pelo WhatsApp</a></div>';
      Q('[data-r=c1]').onclick=function(){copia(lk).then(function(){Q('[data-r=c1]').textContent='Link copiado'})};Q('[data-r=nn]').value='';Q('[data-r=nt]').value='';
      var r2=await recarrega();if(!r2.error){L=r2.data||[];desenha()}};
  };
})();
