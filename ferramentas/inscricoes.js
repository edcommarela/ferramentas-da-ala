/* Inscrição para Conferência e Atividades Externas — parte da liderança (usado por jovens.html) */
(function(){
'use strict';
var CFG=window.FTA_CONFIG||{},sb=null,R=null,EVS=[],ATUAL=null,INS=[],SENS={},BISPO=false;
function $(i){return document.getElementById(i)}
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function dt(s){if(!s)return '';var p=String(s).slice(0,10).split('-');return p[2]+'/'+p[1]+'/'+p[0]}
function ls(k){try{return localStorage.getItem(k)||''}catch(e){return ''}}
function tok(){var c='abcdefghjkmnpqrstuvwxyz23456789',a=new Uint32Array(24),s='';crypto.getRandomValues(a);for(var i=0;i<24;i++)s+=c[a[i]%c.length];return s}
function link(t){return new URL('../inscricao.html',location.href).href.split('?')[0]+'?e='+t}
function msg(t,ok){var e=$('inE');if(e){e.style.color=ok?'var(--ok)':'';e.textContent=t||''}}
function lib(urls,teste){return new Promise(function(res,rej){if(teste()){return res()}var i=0;(function t(){if(i>=urls.length)return rej(new Error('biblioteca indisponível'));var s=document.createElement('script');s.src=urls[i++];s.onload=function(){res()};s.onerror=t;document.head.appendChild(s)})()})}
function libPdf(){return lib(['https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js','https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js'],function(){return window.html2canvas}).then(function(){return lib(['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js','https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js'],function(){return window.jspdf})})}
function libXlsx(){return lib(['https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js','https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'],function(){return window.XLSX})}
function relat(blob,nome,titulo,regen){if(window.ftaAbrirRelatorio){window.ftaAbrirRelatorio(nome,blob,titulo,regen);return true}baixar(blob,nome);return false}
function baixar(blob,nome){var u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000)}

async function ini(){
  R=$('insc');if(sb)return;
  R.innerHTML='<h1>Inscrição para Conferência e Atividades Externas</h1><p class="nota">Crie o evento, envie o link e acompanhe as inscrições, as autorizações e o pagamento.</p><div id="inE" class="erro" role="status"></div><div id="inC"></div>';
  if(!CFG.url||!CFG.chave||!window.supabase){$('inC').innerHTML='<div class="bloco"><p class="nota">Esta parte funciona quando o site está ligado ao banco de dados (Supabase).</p></div>';return}
  sb=window.supabase.createClient(CFG.url,CFG.chave,{auth:{persistSession:true,autoRefreshToken:false,detectSessionInUrl:false}});
  var s=await sb.auth.getSession();
  if(!s.data||!s.data.session){sb=null;$('inC').innerHTML='<div class="bloco"><p class="erro">Entre de novo no site para usar esta parte.</p></div>';return}
  var p=await sb.rpc('meu_papel');BISPO=p&&p.data==='bispado';
  lista();
}
async function lista(){
  ATUAL=null;var C=$('inC');msg('');
  var r=await sb.from('eventos_externos').select('id,nome,tipo,inicio,fim,ativo,prazo').order('criado_em',{ascending:false});
  if(r.error){C.innerHTML='<div class="bloco"><p class="erro">Falta rodar o arquivo supabase/inscricoes.sql no Supabase (uma vez).</p></div>';return}
  EVS=r.data||[];var c=await sb.from('inscricoes').select('evento_id'),n={};(c.data||[]).forEach(function(x){n[x.evento_id]=(n[x.evento_id]||0)+1});
  C.innerHTML='<div class="acoes"><button class="btn" id="inNovo">+ Novo evento</button></div>'+(EVS.length?EVS.map(function(e){return '<div class="bloco" style="cursor:pointer" data-ev="'+e.id+'" tabindex="0" role="button"><h2>'+esc(e.nome)+'</h2><p class="nota">'+esc(e.tipo)+(e.inicio?' · '+dt(e.inicio)+(e.fim&&e.fim!==e.inicio?' a '+dt(e.fim):''):'')+'</p><p class="nota"><b>'+(n[e.id]||0)+'</b> inscrito(s) · '+(e.ativo?'inscrições abertas':'inscrições fechadas')+'</p></div>'}).join(''):'<div class="bloco"><p class="nota">Nenhum evento ainda. Clique em "+ Novo evento".</p></div>');
  $('inNovo').onclick=function(){formEv(null)};
  [].forEach.call(C.querySelectorAll('[data-ev]'),function(b){b.onclick=function(){abrir(b.getAttribute('data-ev'))};b.onkeydown=function(k){if(k.key==='Enter')b.click()}});
}
function reduz(arq){return new Promise(function(res,rej){var r=new FileReader();r.onerror=rej;r.onload=function(){var im=new Image();im.onerror=rej;im.onload=function(){var s=Math.min(1,1100/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);var q=.8,d=c.toDataURL('image/jpeg',q);while(d.length>600000&&q>.4){q-=.1;d=c.toDataURL('image/jpeg',q)}res(d)};im.src=r.result};r.readAsDataURL(arq)})}
async function formEv(id){
  var e=id?(await sb.from('eventos_externos').select('*').eq('id',id).single()).data:{},C=$('inC'),cartaz=e.cartaz||null,tabImg=e.tabela_img||null;
  function f(i,r,t,v,ph){return '<label class="nota" style="display:block;margin-top:8px"><b>'+r+'</b><input type="'+(t||'text')+'" id="'+i+'" value="'+esc(v||'')+'" placeholder="'+(ph||'')+'" style="width:100%"></label>'}
  C.innerHTML='<div class="bloco"><h2>'+(id?'Editar evento':'Novo evento externo')+'</h2>'
   +'<label class="nota" style="display:block"><b>Tipo</b><select id="evT" style="width:100%">'+['FSY','Conferência','Atividade externa','Outro'].map(function(t){return '<option'+(e.tipo===t?' selected':'')+'>'+t+'</option>'}).join('')+'</select></label>'
   +f('evN','Nome do evento','text',e.nome,'Ex.: FSY 2027')+'<div class="filtros">'+f('evI','Início','date',e.inicio)+f('evF','Fim','date',e.fim)+'</div>'
   +'<div class="filtros">'+f('evSa','Saída da capela','time',e.saida&&e.saida.slice(0,5))+'</div>'
   +f('evL','Local','text',e.local,'Ex.: Acampamento Esperança')+f('evC','Cidade/UF','text',e.cidade_uf)+'<div class="filtros">'+f('evV','Valor','text',e.valor,'Ex.: R$ 450,00')+f('evP','Inscrições até','date',e.prazo)+'</div><div class="filtros">'+f('evPg','Pagamento até (último dia)','date',e.pag_ate)+'</div>'
   +'<div style="margin-top:8px"><b class="nota">Limite de inscritos</b><label class="nota" style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="checkbox" id="evLiS"'+(e.limite_insc?'':' checked')+'> Sem limite de inscritos</label><input type="number" id="evLi" min="1" max="5000" value="'+(e.limite_insc||'')+'" placeholder="Ex.: 46" style="width:100%"'+(e.limite_insc?'':' disabled')+'></div><span class="nota">Quando chegar no limite, o link avisa que esgotou.</span>'
   +'<div style="margin-top:10px"><b class="nota">Faixa etária</b> <span class="nota">(idade que o jovem completa no ano do evento; vazio = sem restrição)</span><div class="filtros">'+f('evI1','De','number',e.idade_min,'Ex.: 12')+f('evI2','Até','number',e.idade_max,'Ex.: 13')+'</div><span class="nota">Quem estiver fora da faixa não consegue se inscrever pelo link.</span></div>'
   +'<label class="nota" style="display:block;margin-top:8px"><b>Detalhes</b> (saída, o que levar, pagamento/PIX)<textarea id="evD" maxlength="3000" rows="5" style="width:100%;font:inherit;padding:8px;border:1px solid var(--line);border-radius:8px">'+esc(e.detalhes||'')+'</textarea></label>'
   +'<span class="nota" style="display:block;margin-top:10px"><b>Transporte</b></span>'
   +'<label class="nota" style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" id="evO"'+(e.onibus?' checked':'')+'> Tem ônibus alugado</label>'
   +'<label class="nota" style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" id="evCa"'+(e.carona?' checked':'')+'> Aceitar caronas (opcional: quem tem carro oferece lugares, quem precisa pede)</label>'
   +'<span class="nota" style="display:block;margin-top:10px"><b>Líder responsável</b> (opcional)</span><div id="evLs"></div><div class="acoes"><button type="button" class="btn claro" id="evLm">+ Adicionar líder</button></div>'
   +'<span class="nota" style="display:block;margin-top:10px"><b>Cartaz de divulgação</b></span><img id="evCI" alt="" style="max-width:220px;border-radius:8px;display:'+(cartaz?'block':'none')+';margin:6px 0" src="'+esc(cartaz||'')+'"><input type="file" id="evCF" accept="image/*">'
   +'<span class="nota" style="display:block;margin-top:14px"><b>Camiseta</b></span><label class="nota" style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" id="evCm"'+(e.camiseta?' checked':'')+'> Pedir o tamanho da camiseta no link</label>'
   +'<div id="evCmB" style="display:'+(e.camiseta?'block':'none')+'">'+f('evTm','Tamanhos (separados por vírgula)','text',e.tamanhos||'TPP, TP, TM, TG, TGG, TEXG')
   +'<span class="nota" style="display:block;margin-top:10px"><b>Tabela de medidas</b> (imagem separada do cartaz; aparece no link, junto da escolha do tamanho)</span><img id="evTI" alt="" style="max-width:220px;border-radius:8px;display:'+(tabImg?'block':'none')+';margin:6px 0" src="'+esc(tabImg||'')+'"><input type="file" id="evTF" accept="image/*" aria-label="Tabela de medidas"></div>'
   +'<div class="acoes"><button class="btn" id="evS">'+(id?'Salvar':'Criar evento e gerar link')+'</button><button class="btn claro" id="evX">Cancelar</button></div></div>';
  var LS=(e.lideres&&e.lideres.length?e.lideres:(e.adulto_resp?[{nome:e.adulto_resp,tel:e.adulto_tel||''}]:[])).map(function(x){return {nome:x.nome||'',tel:x.tel||''}});
  function dl(){$('evLs').innerHTML=LS.map(function(l,i){return '<div class="filtros" style="align-items:flex-end;margin-top:6px"><label>Nome<input type="text" data-ln="'+i+'" value="'+esc(l.nome)+'" maxlength="80" placeholder="Nome do líder"></label><label>Telefone<input type="tel" data-lt="'+i+'" value="'+esc(l.tel)+'" maxlength="30"></label><button type="button" class="btn claro" data-lx="'+i+'" style="flex:0 0 auto" aria-label="Remover líder">✕</button></div>'}).join('');
    [].forEach.call($('evLs').querySelectorAll('input'),function(x){x.oninput=function(){var i=+(x.getAttribute('data-ln')||x.getAttribute('data-lt'));LS[i][x.hasAttribute('data-ln')?'nome':'tel']=x.value}});
    [].forEach.call($('evLs').querySelectorAll('[data-lx]'),function(b){b.onclick=function(){LS.splice(+b.getAttribute('data-lx'),1);dl()}})}
  $('evLiS').onchange=function(){$('evLi').disabled=this.checked;if(this.checked)$('evLi').value='';else $('evLi').focus()};
  dl();$('evLm').onclick=function(){LS.push({nome:'',tel:''});dl()};
  $('evCF').onchange=async function(){var a=this.files[0];if(!a)return;try{cartaz=await reduz(a);$('evCI').src=cartaz;$('evCI').style.display='block'}catch(x){msg('Não foi possível ler a imagem do cartaz.')}};
  /* FSY: já sugere 14 a 17 anos (o líder pode mudar) */
  function idFsy(){var a=$('evI1'),b=$('evI2'),y=$('evT').value==='FSY';if(y&&!a.value&&!b.value){a.value=14;b.value=17}else if(!y&&a.value==='14'&&b.value==='17'){a.value='';b.value=''}}
  $('evT').onchange=idFsy;if(!id)idFsy();
  $('evCm').onchange=function(){$('evCmB').style.display=this.checked?'block':'none'};
  $('evTF').onchange=async function(){var a=this.files[0];if(!a)return;try{tabImg=await reduz(a);$('evTI').src=tabImg;$('evTI').style.display='block'}catch(x){msg('Não foi possível ler a imagem da tabela de medidas.')}};
  $('evX').onclick=function(){id?abrir(id):lista()};
  $('evS').onclick=async function(){
    var nome=$('evN').value.trim();if(nome.length<2){msg('Escreva o nome do evento.');return}
    var tms=$('evTm').value.split(',').map(function(t){return t.trim().slice(0,12)}).filter(Boolean).join(', '),querCam=$('evCm').checked;
    if(querCam&&!tms){msg('Escreva os tamanhos de camiseta, separados por vírgula.');return}
    var v={tipo:$('evT').value,nome:nome,inicio:$('evI').value||null,fim:$('evF').value||null,local:$('evL').value.trim(),cidade_uf:$('evC').value.trim(),valor:$('evV').value.trim(),prazo:$('evP').value||null,pag_ate:$('evPg').value||null,detalhes:$('evD').value.trim(),lideres:LS.filter(function(l){return l.nome.trim()}).map(function(l){return {nome:l.nome.trim(),tel:l.tel.trim()}}),adulto_resp:'',adulto_tel:'',cartaz:cartaz,onibus:$('evO').checked,carona:$('evCa').checked,saida:$('evSa').value||null,limite_insc:!$('evLiS').checked&&parseInt($('evLi').value,10)>0?Math.min(5000,parseInt($('evLi').value,10)):null};
    var i1=parseInt($('evI1').value,10)||null,i2=parseInt($('evI2').value,10)||null;
    if((i1&&(i1<1||i1>99))||(i2&&(i2<1||i2>99))||(i1&&i2&&i1>i2)){msg('Confira a faixa etária: a idade "De" não pode ser maior que a "Até".');return}
    if((i1||i2)&&!v.inicio){msg('Preencha a data de início: a faixa etária é calculada pelo ano do evento.');return}
    v.idade_min=i1;v.idade_max=i2;v.camiseta=querCam;v.tamanhos=tms;v.tabela_img=tabImg;if(!id)v.token=tok();
    function grava(){return id?sb.from('eventos_externos').update(v).eq('id',id).select('id').single():sb.from('eventos_externos').insert(v).select('id').single()}
    var x=await grava(),semCam=false,semId=false;
    if(x.error&&/idade_m/.test(x.error.message||'')){semId=!!(i1||i2);delete v.idade_min;delete v.idade_max;x=await grava()}
    if(x.error&&/camiseta|tamanhos|tabela_img/.test(x.error.message||'')){semCam=querCam;delete v.camiseta;delete v.tamanhos;delete v.tabela_img;x=await grava()}
    if(x.error){msg('Não foi possível salvar.');return}
    await abrir(x.data.id);
    if(semId)msg('Evento salvo, mas sem a faixa etária: falta rodar o arquivo supabase/faixa etaria.sql no Supabase (uma vez).');
    else if(semCam)msg('Evento salvo, mas sem a camiseta: falta rodar o arquivo supabase/camiseta.sql no Supabase (uma vez).');
  };
}
async function abrir(id){
  var C=$('inC');msg('');
  var e=(await sb.from('eventos_externos').select('*').eq('id',id).single()).data;if(!e){lista();return}
  var q=await sb.from('inscricoes').select('*').eq('evento_id',id).order('nome');INS=q.data||[];ATUAL=e;SENS={};
  if(BISPO&&INS.length){var s=await sb.from('inscricoes_sens').select('inscricao_id,dados').in('inscricao_id',INS.map(function(x){return x.id}));(s.data||[]).forEach(function(x){SENS[x.inscricao_id]=x.dados})}
  var L=link(e.token);
  C.innerHTML='<div class="acoes"><button class="btn claro" id="evVoltar">← Eventos</button></div>'
   +'<div class="bloco"><h2>'+esc(e.nome)+'</h2><p class="nota">'+esc(e.tipo)+(e.inicio?' · '+dt(e.inicio)+(e.fim&&e.fim!==e.inicio?' a '+dt(e.fim):''):'')+(e.valor?' · '+esc(e.valor):'')+(e.prazo?' · até '+dt(e.prazo):'')+'</p><p class="nota">'+[e.saida?'Saída da capela '+e.saida.slice(0,5):''].filter(Boolean).join(' · ')+'</p>'+(e.limite_insc?'<p class="nota"><b>'+INS.length+'</b> de '+e.limite_insc+' inscritos</p>':'<p class="nota">Sem limite de inscritos</p>')
   +'<input class="link" readonly id="inL" value="'+esc(L)+'" onfocus="this.select()"><div class="acoes"><button class="btn" id="inEnv">Enviar link com convite</button><button class="btn claro" id="inCp">Copiar link</button><button class="btn claro" id="inEd">Editar</button><button class="btn claro" id="inAt">'+(e.ativo?'Fechar inscrições':'Reabrir inscrições')+'</button></div>'
   +'<p class="nota">"Enviar link com convite" cria a imagem do convite com o cartaz e o link e abre o compartilhamento (WhatsApp, por exemplo).</p></div>'
   +'<div class="bloco"><h2>Relatórios</h2><div class="acoes"><button class="btn" id="rCk">Checklist (PDF)</button><button class="btn claro" id="rAu">Autorizações para assinar (PDF)</button><button class="btn claro" id="rIm">Uso de imagem de todos (PDF único)</button></div>'
   +(BISPO?'':'<p class="nota">As autorizações preenchidas, as fotos e os dados de saúde só aparecem para o Bispado.</p>')+'</div>'
   +'<div class="bloco"><h2>Inscritos ('+INS.length+')</h2><div class="acoes" style="margin:0 0 8px"><button class="btn claro" id="inWa">Compartilhar lista no WhatsApp</button></div><div id="inT"></div></div>'
   +'<div id="inCar"></div>'
   +'<div class="bloco"><h2>Depois do evento</h2><p class="nota">Apague os dados dos jovens (documentos, fotos e saúde) quando o evento terminar.</p><div class="acoes"><button class="btn claro" id="inAp">Apagar dados das inscrições</button><button class="btn claro" id="inEx">Excluir o evento</button></div></div>';
  $('evVoltar').onclick=lista;$('inEd').onclick=function(){formEv(id)};
  $('inCp').onclick=function(){var v=$('inL').value;(navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(function(){msg('Link copiado.',1)},function(){$('inL').select();msg('Selecione e copie o link acima.')})};
  $('inAt').onclick=async function(){await sb.from('eventos_externos').update({ativo:!e.ativo}).eq('id',id);abrir(id)};
  $('inEnv').onclick=function(){enviarConvite(e,L)};
  $('rCk').onclick=function(){pdfChecklist()};$('rAu').onclick=function(){pdfAut()};$('rIm').onclick=function(){pdfImagem()};
  $('inAp').onclick=async function(){if(!INS.length){msg('Não há inscrições.');return}if(!await ftaConfirmar('Apagar TODAS as inscrições deste evento (inclusive documentos e fotos)? Não dá para desfazer. Gere os relatórios antes.'))return;var x=await sb.from('inscricoes').delete().eq('evento_id',id);if(x.error){msg('Não foi possível apagar.');return}abrir(id)};
  $('inEx').onclick=async function(){if(!await ftaConfirmar('Excluir o evento e todas as inscrições? Não dá para desfazer.'))return;var x=await sb.from('eventos_externos').delete().eq('id',id);if(x.error){msg('Não foi possível excluir.');return}lista()};
  $('inWa').onclick=listaWa;tabela();blocoCar();
}
function listaWa(){
  if(!INS.length){msg('Não há inscritos.');return}
  var st=function(v){return v==='ok'||v==='na'},t='*'+ATUAL.nome+'* — inscritos ('+INS.length+')\n';
  INS.forEach(function(x,i){var c=x.ctrl||{},p=[];if(!x.aut_ok)p.push('autorização');if(!st(c.mae))p.push('assin. mãe');if(!st(c.pai))p.push('assin. pai');if(!st(c.img)&&x.img_ok)p.push('uso de imagem assinado');if(!x.tem_doc)p.push('RG jovem');if(!x.tem_docresp)p.push('RG responsável');if(!x.tem_med)p.push('inf. médicas');if(!st(c.pago))p.push('pagamento');if(temCam()&&!x.camiseta)p.push('tamanho da camiseta');
    t+='\n'+(i+1)+'. '+x.nome+' — '+(p.length?'falta: '+p.join(', '):'✅ tudo certo')});
  t+='\n\nSó nomes e pendências, sem documentos nem dados de saúde.';
  if(navigator.share){navigator.share({text:t}).catch(function(e){if(!e||e.name!=='AbortError')window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank')});return}
  window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank');
}
function foraFaixa(x){if(!x.nascimento||!ATUAL.inicio||(!ATUAL.idade_min&&!ATUAL.idade_max))return '';var i=+ATUAL.inicio.slice(0,4)-+x.nascimento.slice(0,4);return (ATUAL.idade_min&&i<ATUAL.idade_min)||(ATUAL.idade_max&&i>ATUAL.idade_max)?'Fora da faixa etária: faz '+i+' anos em '+ATUAL.inicio.slice(0,4):''}
/* não autorizou o uso de imagem no link (e o líder não marcou outra coisa depois) */
function semImg(x){var v=(x.ctrl||{}).img;return !x.img_ok&&v!=='ok'&&v!=='na'}
function listaSemImg(){return INS.filter(semImg).map(function(x){return x.nome}).join(', ')}
function temCam(){return !!ATUAL.camiseta}
function tamsEv(){return String(ATUAL.tamanhos||'').split(',').map(function(t){return t.trim()}).filter(Boolean)}
function resumoCam(){
  var T=tamsEv(),n={},s=0;INS.forEach(function(x){if(x.camiseta){n[x.camiseta]=(n[x.camiseta]||0)+1;if(T.indexOf(x.camiseta)<0)T.push(x.camiseta)}else s++});
  return T.filter(function(t){return n[t]}).map(function(t){return t+': '+n[t]}).concat(s?['sem tamanho: '+s]:[]).join(' · ');
}
function selCam(x){var T=tamsEv();if(x.camiseta&&T.indexOf(x.camiseta)<0)T.push(x.camiseta);return '<select data-cam="'+x.id+'" style="padding:5px;font-size:13px"><option value="">Escolha</option>'+T.map(function(t){return '<option'+(t===x.camiseta?' selected':'')+'>'+esc(t)+'</option>'}).join('')+'</select>'}
var ST=[['nok','NOkay'],['ok','Okay'],['na','Não se aplica']];
function tabela(){
  var T=$('inT');if(!INS.length){T.innerHTML='<p class="nota">Ainda não chegou nenhuma inscrição.</p>';return}
  function sel(x,k){var v=(x.ctrl||{})[k]||'nok';return '<select data-id="'+x.id+'" data-k="'+k+'" style="padding:5px;font-size:13px">'+ST.map(function(s){return '<option value="'+s[0]+'"'+(s[0]===v?' selected':'')+'>'+(k==='img'&&s[0]==='nok'&&!x.img_ok?'Não autorizou':s[1])+'</option>'}).join('')+'</select>'}
  if(!document.getElementById('ckcss')){var st=document.createElement('style');st.id='ckcss';st.textContent='@media(max-width:640px){table.ckt,table.ckt tbody{display:block;width:100%}table.ckt thead{display:none}table.ckt tr{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:12px;background:#fff}table.ckt td{display:block;padding:0;font-size:14px}table.ckt td[data-l]:before{content:attr(data-l);display:block;font-size:12px;color:#5B5548}table.ckt td.ck-n{grid-column:1/3;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;font-size:15px}table.ckt td.ck-p{grid-column:1/3}table.ckt td.ck-i{display:none}table.ckt td.ck-n{padding-right:84px}table.ckt td.ck-d{position:absolute;top:10px;right:10px}table.ckt select{width:100%}}';document.head.appendChild(st)}
  T.innerHTML=(temCam()?'<p class="nota" id="inCamR"><b>Camisetas:</b> '+esc(resumoCam())+'</p>':'')+'<div style="overflow:auto"><table class="ckt" style="border-collapse:collapse;font-size:13px;width:100%"><thead><tr style="text-align:left;border-bottom:2px solid var(--gold)"><th>#</th><th>Nome</th><th>Autoriz.</th><th>Assin. mãe</th><th>Assin. pai</th><th>Imagem assin.</th><th>RG partic.</th><th>RG respons.</th><th>Inf. méd.</th><th>Pago</th>'+(temCam()?'<th>Camiseta</th>':'')+'<th></th></tr></thead><tbody>'
   +INS.map(function(x,i){var ok=function(b){return b?'Okay':'NOkay'};var del='<button class="btn claro" data-del="'+x.id+'" style="padding:5px 9px;font-size:12px">Excluir</button>';return '<tr style="border-bottom:1px solid var(--line)"><td class="ck-i">'+(i+1)+'</td><td class="ck-n"><span><b>'+esc(x.nome)+'</b><br><small>'+esc(x.resp_nome)+' · '+esc(x.resp_tel)+'</small>'+(semImg(x)?'<br><small class="ck-ni" style="color:var(--danger,#9B4436);font-weight:700">Não autorizou o uso de imagem</small>':'')+(foraFaixa(x)?'<br><small style="color:var(--danger,#9B4436);font-weight:700">'+foraFaixa(x)+'</small>':'')+'</span></td><td data-l="Autorização">'+ok(x.aut_ok)+'</td><td data-l="Assin. mãe">'+sel(x,'mae')+'</td><td data-l="Assin. pai">'+sel(x,'pai')+'</td><td data-l="Uso de imagem assinado">'+sel(x,'img')+'</td><td data-l="RG participante">'+ok(x.tem_doc)+'</td><td data-l="RG responsável">'+ok(x.tem_docresp)+'</td><td data-l="Inf. médica">'+ok(x.tem_med)+'</td><td class="ck-p" data-l="Pago">'+sel(x,'pago')+'</td>'+(temCam()?'<td class="ck-p" data-l="Camiseta">'+selCam(x)+'</td>':'')+'<td class="ck-d">'+del+'</td></tr>'}).join('')+'</tbody></table></div>';
  [].forEach.call(T.querySelectorAll('select[data-k]'),function(s){s.onchange=async function(){var id=+s.getAttribute('data-id'),k=s.getAttribute('data-k'),x=INS.filter(function(y){return y.id===id})[0];x.ctrl=x.ctrl||{};x.ctrl[k]=s.value;var r=await sb.from('inscricoes').update({ctrl:x.ctrl}).eq('id',id);if(r.error)msg('Não foi possível salvar a marcação.');else{msg('');if(k==='img')tabela()}}});
  [].forEach.call(T.querySelectorAll('[data-cam]'),function(s){s.onchange=async function(){var id=+s.getAttribute('data-cam'),x=INS.filter(function(y){return y.id===id})[0],r=await sb.from('inscricoes').update({camiseta:s.value}).eq('id',id);if(r.error){s.value=x.camiseta||'';msg('Não foi possível salvar o tamanho.');return}x.camiseta=s.value;$('inCamR').innerHTML='<b>Camisetas:</b> '+esc(resumoCam());msg('')}});
  [].forEach.call(T.querySelectorAll('[data-del]'),function(b){b.onclick=async function(){if(!await ftaConfirmar('Excluir esta inscrição e os dados dela?'))return;await sb.from('inscricoes').delete().eq('id',+b.getAttribute('data-del'));abrir(ATUAL.id)}});
}
/* ---------- convite com o cartaz ---------- */
async function enviarConvite(e,L){
  msg('Criando o convite…',1);
  var texto=(e.nome+(e.inicio?'\n📅 '+dt(e.inicio)+(e.fim&&e.fim!==e.inicio?' a '+dt(e.fim):''):'')+(e.local?'\n📍 '+e.local+(e.cidade_uf?' · '+e.cidade_uf:''):'')+(e.valor?'\n💰 '+e.valor:'')+(e.prazo?'\n⏰ Inscrições até '+dt(e.prazo):'')+(e.pag_ate?'\n💳 Último dia para pagamento: '+dt(e.pag_ate):'')+'\n\nInscreva-se e preencha a autorização neste link:\n'+L);
  var blob=null;
  try{await libPdf();blob=await conviteImg(e,L)}catch(x){blob=null}
  try{
    if(blob&&navigator.canShare){var f=new File([blob],ftaNomeArq('Crianças e Jovens','Convite '+e.nome,'png'),{type:'image/png'});if(navigator.canShare({files:[f]})){await navigator.share({files:[f],text:texto});msg('Convite enviado para o compartilhamento.',1);return}}
    if(navigator.share&&!blob){await navigator.share({text:texto});return}
  }catch(x){if(x&&x.name==='AbortError'){msg('');return}}
  if(blob)baixar(blob,ftaNomeArq('Crianças e Jovens','Convite '+e.nome,'png'));
  try{await navigator.clipboard.writeText(texto)}catch(x){}
  msg(blob?'Convite baixado e texto com o link copiado. Cole na conversa e anexe a imagem.':'Texto com o link copiado. Cole na conversa.',1);
}
async function conviteImg(e,L){
  var host=$('inHost');if(!host){host=document.createElement('div');host.id='inHost';host.style.cssText='position:fixed;left:-10000px;top:0';document.body.appendChild(host)}
  host.innerHTML='<div id="cv" style="width:720px;background:#2C3A46;color:#FAF6EC;font-family:Inter,system-ui,sans-serif;padding:22px">'
   +'<div style="background:#FAF6EC;border-radius:16px;overflow:hidden;color:#242019">'+(e.cartaz?'<img id="cvI" src="'+e.cartaz+'" style="width:100%;display:block">':'')
   +'<div style="padding:20px 24px;font-size:20px;line-height:1.5"><div style="font-family:Georgia,serif;font-size:34px;font-weight:700;color:#2C3A46;line-height:1.1;margin-bottom:8px">'+esc(e.nome)+'</div>'
   +(e.inicio?'📅 '+dt(e.inicio)+(e.fim&&e.fim!==e.inicio?' a '+dt(e.fim):'')+'<br>':'')+(e.saida?'🚌 Saída da capela: '+e.saida.slice(0,5)+'<br>':'')+(e.local||e.cidade_uf?'📍 '+esc([e.local,e.cidade_uf].filter(Boolean).join(' · '))+'<br>':'')+(e.valor?'💰 '+esc(e.valor)+'<br>':'')+(e.prazo?'⏰ Inscrições até '+dt(e.prazo)+'<br>':'')
   +'<div style="margin-top:14px;padding:12px 14px;background:#F2ECDC;border-left:5px solid #A9812E;border-radius:6px;font-size:17px"><b>Inscreva-se e preencha a autorização:</b><br><span style="word-break:break-all">'+esc(L)+'</span></div>'
   +'<div style="margin-top:10px;font-size:13px;color:#5B5548">'+esc([ls('fta_ala'),ls('fta_estaca')].filter(Boolean).join(' · '))+'</div></div></div></div>';
  var im=$('cvI');if(im&&!im.complete)await new Promise(function(r){im.onload=im.onerror=r});
  var cv=await html2canvas($('cv'),{scale:1.5,backgroundColor:'#2C3A46',logging:false});
  return new Promise(function(r){cv.toBlob(r,'image/png')});
}
/* ---------- relatórios ---------- */
var CSSP='.pgx{width:794px;height:1123px;background:#fff;color:#242019;font-family:Inter,system-ui,sans-serif;position:relative;overflow:hidden;padding:34px 40px 0}.pgx h1{margin:0;font-size:24px;color:#2C3A46;font-family:Georgia,serif}.pgx .sub{font-size:11.5px;color:#5B5548;margin:2px 0 10px;border-bottom:3px solid #A9812E;padding-bottom:8px}.pgx table{border-collapse:collapse;width:100%;font-size:11px}.pgx th{background:#2C3A46;color:#fff;padding:5px 4px;text-align:center;font-size:9.5px}.pgx td{padding:5px 4px;border-bottom:1px solid #DCD2B6;text-align:center}.pgx td.n{text-align:left;font-weight:700}.pgx .no{color:#9B4436;font-weight:700}.pgx .okc{color:#2F6B4F;font-weight:700}.pgx .rod{position:absolute;left:40px;right:40px;bottom:14px;font-size:9px;color:#5B5548;border-top:1px solid #DCD2B6;padding-top:5px;display:flex;justify-content:space-between}';
function hostPg(){var h=$('inHost');if(!h){h=document.createElement('div');h.id='inHost';h.style.cssText='position:fixed;left:-10000px;top:0';document.body.appendChild(h)}h.innerHTML='<style>'+CSSP+'</style>';return h}
function cel(k,v){var x=v==='ok'?1:v==='na'?2:0;return '<td class="'+(x===1?'okc':x===0?'no':'')+'">'+(x===1?'Okay':x===0?'NOkay':'N/A')+'</td>'}
function bo(b){return cel('',b?'ok':'nok')}
function cabPg(tit){var e=ATUAL;return '<h1>'+esc(tit)+'</h1><div class="sub">'+esc(e.nome)+(e.inicio?' · '+dt(e.inicio)+(e.fim&&e.fim!==e.inicio?' a '+dt(e.fim):''):'')+' · '+esc([ls('fta_ala'),ls('fta_estaca')].filter(Boolean).join(' · '))+'</div>'}
var RG=null;
async function salvarPdf(pgs,nome){
  var pdf=new jspdf.jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
  for(var i=0;i<pgs.length;i++){var cv=await html2canvas(pgs[i],{scale:2.2,backgroundColor:'#ffffff',logging:false,width:794,height:1123,windowWidth:794});if(i>0)pdf.addPage('a4','portrait');pdf.addImage(cv.toDataURL('image/jpeg',.92),'JPEG',0,0,210,297,undefined,'FAST')}
  relat(pdf.output('blob'),nome,nome.replace(/\.pdf$/,'').replace(/ \d{4}-\d\d-\d\d \d\d-\d\d$/,''),RG);
}
async function pdfChecklist(){
  RG=pdfChecklist;
  if(!INS.length){msg('Não há inscritos.');return}
  msg('Gerando PDF…',1);
  try{await libPdf();var h=hostPg(),pgs=[],POR=30,tot=Math.ceil(INS.length/POR);
    for(var p=0;p<tot;p++){var d=document.createElement('div');d.className='pgx';
      d.innerHTML=cabPg('Checklist de documentação')+'<table><thead><tr><th>QTD</th><th style="text-align:left">NOME</th><th>AUTORIZ.</th><th>ASSIN. MÃE</th><th>ASSIN. PAI</th><th>IMAGEM ASSIN.</th><th>RG PARTIC.</th><th>RG RESPONS.</th><th>INF. MÉDICAS</th><th>PAGO</th>'+(temCam()?'<th>CAMISETA</th>':'')+'</tr></thead><tbody>'
       +INS.slice(p*POR,(p+1)*POR).map(function(x,i){var c=x.ctrl||{};return '<tr><td>'+(p*POR+i+1)+'</td><td class="n" style="text-align:left">'+esc(x.nome)+'</td>'+bo(x.aut_ok)+cel('',c.mae||'nok')+cel('',c.pai||'nok')+(semImg(x)?'<td class="no">Não autorizou</td>':cel('',c.img||'nok'))+bo(x.tem_doc)+bo(x.tem_docresp)+bo(x.tem_med)+cel('',c.pago||'nok')+(temCam()?'<td>'+esc(x.camiseta||'—')+'</td>':'')+'</tr>'}).join('')+'</tbody></table>'+(p===tot-1&&listaSemImg()?'<p style="font-size:12px;margin:10px 0 0"><b class="no">Não autorizaram o uso de imagem (não fotografar nem filmar):</b> '+esc(listaSemImg())+'</p>':'')+(temCam()&&p===tot-1?'<p style="font-size:12px;margin:10px 0 0"><b>Camisetas:</b> '+esc(resumoCam())+'</p>':'')+'<div class="rod"><span>Ferramentas da Ala · Desenvolvido por Commarela</span><span>Página '+(p+1)+' de '+tot+'</span></div>';
      h.appendChild(d);pgs.push(d)}
    await salvarPdf(pgs,ftaNomeArq('Crianças e Jovens','Checklist '+ATUAL.nome,'pdf'));msg('Checklist gerado.',1)}catch(x){msg('Erro ao gerar o PDF: '+(x&&x.message||x))}
}
function linha(r,v){return '<tr><td style="text-align:left;width:34%;color:#5B5548;font-size:10px">'+r+'</td><td style="text-align:left;font-weight:600">'+esc(v||'—')+'</td></tr>'}
async function pdfAut(){
  if(!BISPO){msg('As autorizações preenchidas só podem ser geradas pelo Bispado.');return}
  if(!INS.length){msg('Não há inscritos.');return}
  msg('Gerando autorizações…',1);
  try{await lib(['https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js','https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js'],function(){return window.PDFLib});
    var itens=INS.map(function(x){var s=SENS[x.id]||{};return s.jovem?{jovem:s.jovem,resp1:s.resp1,resp2:s.resp2,aut:s.aut}:null}).filter(Boolean);
    if(!itens.length){msg('Sem dados completos para gerar.');return}
    var bytes=await ftaAutorizacao.gerar({evento:ATUAL,itens:itens});
    relat(new Blob([bytes],{type:'application/pdf'}),ftaNomeArq('Crianças e Jovens','Autorizações '+ATUAL.nome,'pdf'),'Autorizações · '+ATUAL.nome,pdfAut);
    msg('Autorizações geradas ('+itens.length+'): autorização V.2 e uso de imagem de cada jovem, prontas para imprimir e assinar.',1)}catch(x){msg('Erro ao gerar o PDF: '+(x&&x.message||x))}
}
async function pdfImagem(){
  if(!BISPO){msg('O termo de uso de imagem só pode ser gerado pelo Bispado.');return}
  if(!INS.length){msg('Não há inscritos.');return}
  msg('Gerando o termo de uso de imagem…',1);
  try{await lib(['https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js','https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js'],function(){return window.PDFLib});
    var its=[],fora=[];INS.forEach(function(x){var s=SENS[x.id]||{};if(s.jovem&&s.aut&&s.aut.imagem)its.push({jovem:s.jovem,resp1:s.resp1,resp2:s.resp2,aut:s.aut});else fora.push(x.nome)});
    if(!its.length){msg('Nenhum responsável autorizou o uso de imagem neste evento.');return}
    var bytes=await ftaAutorizacao.gerar({evento:ATUAL,itens:its,imagemUnica:true});
    relat(new Blob([bytes],{type:'application/pdf'}),ftaNomeArq('Crianças e Jovens','Uso de imagem '+ATUAL.nome,'pdf'),'Uso de imagem · '+ATUAL.nome,pdfImagem);
    msg('Termo único gerado com '+its.length+(its.length>1?' jovens':' jovem')+'.'+(fora.length?' Fora do termo, sem autorização de imagem: '+fora.join(', ')+'.':''),1)}catch(x){msg('Erro ao gerar o PDF: '+(x&&x.message||x))}
}
/* ---------- Caronas ---------- */
function idade(n){if(!n)return '';var d=new Date(n+'T12:00:00'),h=new Date(),a=h.getFullYear()-d.getFullYear();if(h.getMonth()<d.getMonth()||(h.getMonth()===d.getMonth()&&h.getDate()<d.getDate()))a--;return a}
async function gravaCtrl(x,k,v){x.ctrl=x.ctrl||{};if(v===''||v==null)delete x.ctrl[k];else x.ctrl[k]=v;var r=await sb.from('inscricoes').update({ctrl:x.ctrl}).eq('id',x.id);if(r.error){msg('Não foi possível salvar.');return false}msg('');return true}
function calcCar(){
  var carros=INS.filter(function(x){return x.carona==='oferece'&&x.carona_vagas>0}),ids={};
  carros.forEach(function(c){ids[c.id]=1});
  var pas=INS.filter(function(x){return x.carona==='preciso'}),on={};
  carros.forEach(function(c){on[c.id]=[]});
  var sem=[];
  pas.forEach(function(x){var c=(x.ctrl||{}).carro;if(c&&on[c]&&on[c].length<carros.filter(function(k){return k.id==c})[0].carona_vagas)on[c].push(x);else sem.push(x)});
  var tot=carros.reduce(function(a,c){return a+c.carona_vagas},0);
  return {carros:carros,on:on,sem:sem,tot:tot,pas:pas}
}
function rotCarro(c){return (c.resp_nome||c.nome)}
function ofertas(){var m={};INS.filter(function(x){return x.carona==='oferece'&&x.carona_vagas>0}).forEach(function(x){var k=(x.resp_nome||x.nome)+'|'+(x.resp_tel||'');if(!m[k]||x.carona_vagas>m[k].vagas)m[k]={nome:x.resp_nome||x.nome,tel:x.resp_tel||'',vagas:x.carona_vagas,jovens:[]};m[k].jovens.push(x.nome)});return Object.keys(m).map(function(k){return m[k]})}
function blocoCar(){
  var H=$('inCar');if(!H)return;if(!ATUAL.carona){H.innerHTML='';return}
  var of=ofertas(),pe=INS.filter(function(x){return x.carona==='preciso'}),tot=of.reduce(function(a,c){return a+c.vagas},0);
  H.innerHTML='<div class="bloco"><h2>Caronas</h2><p class="nota"><b>'+of.length+'</b> ofereceram carona ('+tot+' lugares) · <b>'+pe.length+'</b> precisam de carona.</p>'
   +'<div class="acoes" style="margin:0 0 8px"><button class="btn claro" id="rCarP">Quem precisa de carona (PDF)</button><button class="btn claro" id="rCarO">Quem oferece carona (PDF)</button><button class="btn" id="cSugAb">Sugerir distribuição de caronas</button></div><div id="inDist"></div>'
   +'<h3 style="margin:12px 0 4px;font-size:15px">Quem oferece carona</h3>'+(of.length?of.map(function(c){return '<div style="border-top:1px solid var(--line);padding:6px 0"><b>'+esc(c.nome)+'</b> · '+c.vagas+' lugar'+(c.vagas===1?'':'es')+(c.tel?' · '+esc(c.tel):'')+'<br><small>Da família: '+esc(c.jovens.join(', '))+'</small></div>'}).join(''):'<p class="nota">Ninguém ofereceu carona ainda.</p>')
   +'<h3 style="margin:12px 0 4px;font-size:15px">Quem precisa de carona</h3>'+(pe.length?pe.map(function(x){return '<div style="border-top:1px solid var(--line);padding:6px 0"><b>'+esc(x.nome)+'</b>'+(x.resp_nome?' <small>· resp.: '+esc(x.resp_nome)+(x.resp_tel?' · '+esc(x.resp_tel):'')+'</small>':'')+'</div>'}).join(''):'<p class="nota">Ninguém pediu carona ainda.</p>')+'</div>';
  $('cSugAb').onclick=function(){var d=$('inDist');if(d.innerHTML){d.innerHTML='';this.textContent='Sugerir distribuição de caronas'}else{blocoDist();this.textContent='Ocultar distribuição'}};$('rCarP').onclick=function(){pdfCar('precisa')};$('rCarO').onclick=function(){pdfCar('oferece')};
}
function blocoDist(){
  var H=$('inDist');if(!H)return;
  var k=calcCar(),usados=k.pas.length-k.sem.length;
  H.innerHTML='<div class="bloco"><h2>Distribuição sugerida</h2><p class="nota"><b>'+k.carros.length+'</b> carros · '+k.tot+' lugares · <b>'+k.pas.length+'</b> pedem carona · '+(k.tot-usados)+' lugares livres · '+k.sem.length+' sem carona ainda.</p>'
   +'<div class="acoes" style="margin:0 0 8px"><button class="btn" id="cSug">Sugerir distribuição</button><button class="btn claro" id="cLim">Limpar distribuição</button><button class="btn claro" id="rDist">Lista de caronas (PDF)</button></div>'
   +(k.carros.length?k.carros.map(function(c){var p=k.on[c.id];return '<div style="border-top:1px solid var(--line);padding:6px 0"><b>'+esc(rotCarro(c))+'</b> · '+c.carona_vagas+' lugares'+(c.resp_tel?' · '+esc(c.resp_tel):'')+' <small>('+(c.carona_vagas-p.length)+' livres)</small><br><small>Da família: '+esc(INS.filter(function(y){return y.resp_nome===c.resp_nome&&y.resp_tel===c.resp_tel&&y.carona==='oferece'}).map(function(y){return y.nome}).join(', '))+'</small><br>'+(p.length?p.map(function(x){return esc(x.nome)}).join(', '):'<small>Nenhum passageiro ainda</small>')+'</div>'}).join(''):'<p class="nota">Ninguém ofereceu carona ainda.</p>')
   +(k.pas.length?'<h3 style="margin:12px 0 4px;font-size:15px">Quem pediu carona</h3>'+k.pas.map(function(x){var cur=(x.ctrl||{}).carro||'';return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid var(--line);padding:6px 0"><span><b>'+esc(x.nome)+'</b></span><select data-cr="'+x.id+'" style="padding:5px;font-size:13px;max-width:55%"><option value="">Sem carona</option>'+k.carros.map(function(c){return '<option value="'+c.id+'"'+(String(cur)===String(c.id)?' selected':'')+'>'+esc(rotCarro(c))+'</option>'}).join('')+'</select></div>'}).join(''):'')+'</div>';
  [].forEach.call(H.querySelectorAll('[data-cr]'),function(s){s.onchange=async function(){var x=INS.filter(function(y){return y.id===+s.getAttribute('data-cr')})[0],v=s.value;
    if(v){var c=INS.filter(function(y){return y.id===+v})[0],kk=calcCar();if((kk.on[c.id]||[]).filter(function(y){return y.id!==x.id}).length>=c.carona_vagas){msg('Este carro já está lotado.');blocoDist();return}}
    if(await gravaCtrl(x,'carro',v))blocoDist()}});
  $('cSug').onclick=async function(){
    var kk=calcCar(),livre={};kk.carros.forEach(function(c){livre[c.id]=c.carona_vagas-kk.on[c.id].length});
    var ord=kk.sem.slice().sort(function(a,b){return String(a.enviado_em).localeCompare(String(b.enviado_em))||a.id-b.id}),n=0,fal=0;
    for(var i=0;i<ord.length;i++){var x=ord[i],c=kk.carros.filter(function(c){return livre[c.id]>0})[0];if(!c){fal++;continue}livre[c.id]--;if(await gravaCtrl(x,'carro',String(c.id)))n++}
    blocoDist();msg(n+' pessoas encaixadas'+(fal?'; '+fal+(fal>1?' ficaram':' ficou')+' sem carona por falta de lugares':'')+'. Você pode ajustar cada uma.',1)};
  $('cLim').onclick=async function(){if(!await ftaConfirmar('Limpar a distribuição de todos os carros?'))return;for(var i=0;i<INS.length;i++){if((INS[i].ctrl||{}).carro)await gravaCtrl(INS[i],'carro','')}blocoDist()};
  $('rDist').onclick=pdfDist;
}
function tabPg(tit,cols,rows,nome,sub){
  return libPdf().then(async function(){var h=hostPg(),pgs=[],POR=30,tot=Math.max(1,Math.ceil(rows.length/POR));
    for(var p=0;p<tot;p++){var d=document.createElement('div');d.className='pgx';
      d.innerHTML=cabPg(tit)+(sub?'<p style="font-size:12px;margin:0 0 8px">'+sub+'</p>':'')+'<table><thead><tr>'+cols.map(function(c){return '<th'+(c[1]?' style="text-align:left"':'')+'>'+c[0]+'</th>'}).join('')+'</tr></thead><tbody>'
       +rows.slice(p*POR,(p+1)*POR).map(function(r){return '<tr>'+r.map(function(v,i){return '<td'+(cols[i][1]?' style="text-align:left"'+(i===1?' class="n"':''):'')+'>'+v+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table><div class="rod"><span>Ferramentas da Ala · Desenvolvido por Commarela</span><span>Página '+(p+1)+' de '+tot+'</span></div>';
      h.appendChild(d);pgs.push(d)}
    await salvarPdf(pgs,nome)})
}
async function pdfCar(tipo){
  RG=function(){return pdfCar(tipo)};
  var of=ofertas(),pe=INS.filter(function(x){return x.carona==='preciso'});
  if(tipo==='oferece'?!of.length:!pe.length){msg(tipo==='oferece'?'Ninguém ofereceu carona.':'Ninguém pediu carona.');return}
  msg('Gerando PDF…',1);
  try{if(tipo==='oferece'){var tot=of.reduce(function(a,c){return a+c.vagas},0);
      await tabPg('Quem oferece carona',[['Responsável',1],['Telefone'],['Lugares'],['Jovens da família',1]],of.map(function(c){return ['<b>'+esc(c.nome)+'</b>',esc(c.tel),c.vagas,esc(c.jovens.join(', '))]}),ftaNomeArq('Crianças e Jovens','Quem oferece carona '+ATUAL.nome,'pdf'),of.length+' pessoa'+(of.length===1?'':'s')+' · '+tot+' lugares no total')}
    else{await tabPg('Quem precisa de carona',[['Nome',1],['Responsável',1],['Telefone']],pe.map(function(x){return ['<b>'+esc(x.nome)+'</b>',esc(x.resp_nome||''),esc(x.resp_tel||'')]}),ftaNomeArq('Crianças e Jovens','Quem precisa de carona '+ATUAL.nome,'pdf'),pe.length+' pessoa'+(pe.length===1?'':'s'))}
    msg('Relatório gerado.',1)}catch(x){msg('Erro ao gerar o PDF: '+(x&&x.message||x))}
}
async function pdfDist(){
  RG=pdfDist;
  var k=calcCar();if(!k.carros.length&&!k.pas.length){msg('Ninguém usa carona.');return}
  msg('Gerando PDF…',1);
  try{var rows=[];
    k.carros.forEach(function(c){var p=k.on[c.id];rows.push(['<b>'+esc(rotCarro(c))+'</b>',esc(c.resp_tel),c.carona_vagas,p.length?esc(p.map(function(x){return x.nome}).join(', ')):'—'])});
    if(k.sem.length)rows.push(['<span class="no">Sem carona</span>','','',esc(k.sem.map(function(x){return x.nome}).join(', '))]);
    await tabPg('Lista de caronas',[['Carro',1],['Telefone'],['Lugares'],['Passageiros',1]],rows,ftaNomeArq('Crianças e Jovens','Lista de caronas '+ATUAL.nome,'pdf'),k.carros.length+' carros · '+k.tot+' lugares · '+k.pas.length+' pedem carona · '+k.sem.length+' sem carona');
    msg('Lista de caronas gerada.',1)}catch(x){msg('Erro ao gerar o PDF: '+(x&&x.message||x))}
}
window.FTAInsc={ini:ini};
})();
