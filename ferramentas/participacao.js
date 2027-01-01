/* Confirmação de participação por link (Ata da Atividade e Lista para Caravana, dentro de Planejamento).
   Cria o link, mostra quem confirmou e passa os nomes para a lista do formulário. */
(function(){
'use strict';
var CFG=window.FTA_CONFIG||{},sb=null,TIPO={ati:'atividade',car:'caravana'},CART={};
function $(i){return document.getElementById(i)}
(function(){var st=document.createElement('style');st.textContent='#pc_ati,#pc_car{color:#242019!important;font-size:15px}#pc_ati *,#pc_car *{color:#242019;text-shadow:none}#pc_ati b,#pc_car b,#pc_ati th,#pc_car th{color:#242019!important}#pc_ati p,#pc_car p,#pc_ati label,#pc_car label{color:#4A4436!important}#pc_ati input,#pc_car input{background:#fff!important;color:#242019!important;border:2px solid #8C8468;border-radius:8px;padding:9px;font-size:16px;box-sizing:border-box}#pc_ati input::placeholder,#pc_car input::placeholder{color:#6F6850!important}#pc_ati .pcb,#pc_car .pcb{font:inherit;font-weight:700;font-size:16px;background:#fff!important;color:#2C3A46!important;border:2px solid #2C3A46!important;border-radius:10px;padding:11px 16px;min-height:46px;margin:0 8px 8px 0;cursor:pointer;opacity:1!important}#pc_ati .pcb.pri,#pc_car .pcb.pri{background:#2C3A46!important;color:#fff!important}#pc_ati td,#pc_car td{color:#242019!important;padding:6px 4px}#pc_ati td button,#pc_car td button{background:#fff!important;color:#2C3A46!important;border:1px solid #2C3A46;border-radius:6px;padding:6px 10px;font-size:14px}';document.head.appendChild(st)})();
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function cli(){if(sb)return sb;if(!CFG.url||!CFG.chave||!window.supabase)return null;sb=window.supabase.createClient(CFG.url,CFG.chave,{auth:{persistSession:true,autoRefreshToken:false,detectSessionInUrl:false}});return sb}
function tok(){var a=new Uint8Array(15);crypto.getRandomValues(a);return btoa(String.fromCharCode.apply(null,a)).replace(/\+/g,'a').replace(/\//g,'b').replace(/=/g,'')}
function link(t){return new URL('../confirmar.html?a='+encodeURIComponent(t),location.href).href}
function chave(m){return MODELOS_ATA[m].pref+'link'}
function lerLink(m){try{return JSON.parse(localStorage.getItem(chave(m))||'null')}catch(e){return null}}
function gravaLink(m,o){try{if(o)localStorage.setItem(chave(m),JSON.stringify(o));else localStorage.removeItem(chave(m))}catch(e){}}
function busVal(m){var n=parseInt(v(m,'onibus'),10);return n>0?Math.min(500,n):null}
function gratis(m){return v(m,'cobr')==='Gratuito'}
function v(m,k){var e=$('a_'+m+'_'+k);return e?e.value.trim():''}
function msg(m,t,erro){var e=$('pc_'+m+'_s');if(e){e.textContent=t||'';e.style.color=erro?'#9B4436':'#2F6B4F'}}
function textoLink(m,t){var d=v(m,'data'),dt=d?d.split('-').reverse().join('/'):'';
  return (m==='car'?'🚌 ':'📌 ')+v(m,'nome')+(dt?' — '+dt:'')+(v(m,'hora')?' das '+v(m,'hora')+(v(m,'fim')?' às '+v(m,'fim'):''):'')+(v(m,'obs')?'\n\n📝 '+v(m,'obs'):'')+'\n\n👉 Toque no link abaixo para confirmar a sua participação e ver quem já vai:\n'+link(t)}
function reduz(arq){return new Promise(function(res,rej){var r=new FileReader();r.onerror=rej;r.onload=function(){var im=new Image();im.onerror=rej;im.onload=function(){var k=Math.min(1,1100/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.82))};im.src=r.result};r.readAsDataURL(arq)})}
function extrasHTML(m){return extrasCar(m)+'<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end;margin:0 0 10px">'
  +'<div style="flex:1 1 240px"><label style="font-weight:600;font-size:13px">Cartaz para enviar junto (imagem)</label><input type="file" id="pc_'+m+'_cf" accept="image/*" style="width:100%"><img id="pc_'+m+'_cp" alt="Cartaz" style="display:none;max-height:90px;margin-top:6px;border-radius:6px;border:1px solid #DCD2B6"></div>'
  +'<div style="flex:0 0 190px"><label for="pc_'+m+'_vg" style="font-weight:600;font-size:13px">Limite total de inscritos</label><label style="display:flex;gap:8px;align-items:center;margin:4px 0;font-weight:600"><input type="checkbox" id="pc_'+m+'_vs" checked style="width:20px;height:20px"> Sem limite de inscritos</label><input type="number" id="pc_'+m+'_vg" min="1" max="1000" inputmode="numeric" placeholder="Ex.: 46" style="width:100%" disabled></div></div>'}
function extrasCar(m){if(m!=='car')return '';
  return '<div style="margin:0 0 12px;padding:10px;border:1px dashed #D8C48C;border-radius:8px;background:#fff">'
  +'<label style="font-weight:600;font-size:13px">Horário da sessão</label><input type="time" id="pc_car_ses" style="width:100%">'
  +'<label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-weight:600"><input type="checkbox" id="pc_car_cr" style="width:20px;height:20px"> Aceitar caronas (quem tem carro oferece lugares, quem precisa pede)</label>'
  +'<label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-weight:600"><input type="checkbox" id="pc_car_sb" style="width:20px;height:20px"> Sem ônibus alugado (só carros)</label>'
  +'<p style="font-size:12px;margin:2px 0 0">Ônibus é opcional: deixe "Lugares no ônibus" vazio se não houver ônibus alugado. Pode ter ônibus e caronas juntos.</p>'
  +'<label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-weight:600"><input type="checkbox" id="pc_car_bt" style="width:20px;height:20px"> Tem Batistério (o membro marca e escolhe a ordenança)</label>'
  +'<div id="pc_car_btx" style="display:none"><label style="font-weight:600;font-size:13px">Vagas no Batistério</label><label style="display:flex;gap:8px;align-items:center;margin:4px 0;font-weight:600"><input type="checkbox" id="pc_car_bvs" style="width:20px;height:20px"> Sem limite de vagas</label><input type="number" id="pc_car_bv" value="15" min="1" max="500" inputmode="numeric" placeholder="Ex.: 15" style="width:100%">'
  +'<label style="font-weight:600;font-size:13px;display:block;margin-top:8px">Site para agendamento (opcional)</label><input type="url" id="pc_car_ag" value="https://tos.churchofjesuschrist.org/?lang=por" placeholder="https://..." style="width:100%"></div></div>'}
function lerExtrasCar(){var g=function(i){var e=$(i);return e?e:null};
  var bv=(g('pc_car_bvs')&&g('pc_car_bvs').checked)||!(g('pc_car_bv')&&g('pc_car_bv').value)?null:Math.max(1,Math.min(500,+g('pc_car_bv').value));
  return {sessao:g('pc_car_ses')?g('pc_car_ses').value:'',carona:!!(g('pc_car_cr')&&g('pc_car_cr').checked),batisterio:!!(g('pc_car_bt')&&g('pc_car_bt').checked),bat_vagas:bv,link_agenda:g('pc_car_ag')?g('pc_car_ag').value.trim():''}}
function ligaExtrasCar(m){if(m!=='car')return;
  var sb0=$('pc_car_sb'),ob0=$('a_car_onibus');
  if(sb0&&ob0){var sync=function(){ob0.disabled=sb0.checked};
    sb0.checked=!(parseInt(ob0.value,10)>0);sync();
    sb0.onchange=function(){if(sb0.checked){ob0.value='';ob0.dispatchEvent(new Event('input',{bubbles:true}))}sync();ob0.dispatchEvent(new Event('change',{bubbles:true}))};
    ob0.addEventListener('input',function(){if(parseInt(ob0.value,10)>0&&sb0.checked){sb0.checked=false;sync()}})}
  var bt=$('pc_car_bt'),x=$('pc_car_btx');function mostra(){x.style.display=bt.checked?'block':'none';$('pc_car_bv').disabled=$('pc_car_bvs').checked}
  ['pc_car_ses','pc_car_cr','pc_car_bt','pc_car_bvs','pc_car_bv','pc_car_ag'].forEach(function(id){$(id).onchange=async function(){mostra();var k=lerLink(m);if(!k)return;var r=await cli().from('atividade_links').update(lerExtrasCar()).eq('id',k.id);msg(m,r.error?'Não foi possível guardar. Rode o SQL "caravana carona e batisterio" no Supabase.':'Atualizado no link.',!!r.error)}});
  mostra();var k=lerLink(m);if(k&&cli()){cli().from('atividade_links').select('sessao,carona,batisterio,bat_vagas,link_agenda').eq('id',k.id).single().then(function(r){if(r.data){$('pc_car_ses').value=r.data.sessao||'';$('pc_car_cr').checked=!!r.data.carona;$('pc_car_bt').checked=!!r.data.batisterio;$('pc_car_bvs').checked=!r.data.bat_vagas;$('pc_car_bv').value=r.data.bat_vagas||'15';$('pc_car_ag').value=r.data.link_agenda||'';mostra()}})}}
function ligaExtras(m){ligaExtrasCar(m);
  var f=$('pc_'+m+'_cf'),vg=$('pc_'+m+'_vg');
  function mostra(){var im=$('pc_'+m+'_cp');if(CART[m]){im.src=CART[m];im.style.display='block'}else im.style.display='none'}
  mostra();
  f.onchange=function(){var x=f.files&&f.files[0];if(!x)return;reduz(x).then(async function(d){CART[m]=d;mostra();var k=lerLink(m);if(k){var r=await cli().from('atividade_links').update({cartaz:d}).eq('id',k.id);msg(m,r.error?'Não foi possível guardar o cartaz.':'Cartaz guardado no link.',!!r.error)}else msg(m,'Cartaz pronto. Ele vai junto quando você criar o link.')},function(){msg(m,'Não foi possível ler essa imagem.',1)})};
  var vs=$('pc_'+m+'_vs');function vagasVal(){return (vs.checked||!vg.value)?null:Math.max(1,Math.min(1000,+vg.value))}
  vs.onchange=function(){vg.disabled=vs.checked;if(vs.checked)vg.value='';else vg.focus();vg.onchange()};
  vg.onchange=async function(){var k=lerLink(m);if(!k)return;var n=vagasVal();var r=await cli().from('atividade_links').update({vagas:n}).eq('id',k.id);msg(m,r.error?'Não foi possível guardar as vagas.':'Vagas atualizadas.',!!r.error)};
  var ob=$('a_'+m+'_onibus');if(ob&&!ob._pc){ob._pc=1;ob.addEventListener('change',async function(){var k=lerLink(m);if(!k)return;var n=busVal(m);var r=await cli().from('atividade_links').update({onibus_vagas:n}).eq('id',k.id);msg(m,r.error?'Não foi possível guardar o limite do ônibus.':'Limite de lugares no ônibus atualizado no link.',!!r.error)})}
  var k=lerLink(m);if(k&&cli()){cli().from('atividade_links').select('cartaz,vagas,onibus_vagas').eq('id',k.id).single().then(function(r){if(r.data){if(r.data.onibus_vagas&&!busVal(m)&&$('a_'+m+'_onibus')){cli().from('atividade_links').update({onibus_vagas:null}).eq('id',k.id).then(function(){msg(m,'Ônibus desligado no link (sem lugares no ônibus).')})}if(r.data.cartaz&&!CART[m]){CART[m]=r.data.cartaz;mostra()}if(r.data.vagas&&!vg.value){vg.value=r.data.vagas;vs.checked=false;vg.disabled=false}}})}
}
function montar(m){
  var sec=$('form_'+m);if(!sec||$('pc_'+m))return;
  var box=document.createElement('div');box.id='pc_'+m;box.style.cssText='margin:6px 0 16px;padding:12px 14px;border:1px solid #D8C48C;border-radius:10px;background:#FFF9E8';
  box.innerHTML='<b style="font-size:18px">Confirmação de participação por link</b>'
   +'<p style="margin:6px 0 10px;font-size:13px;color:#5B5548">Gere o link, envie aos membros e acompanhe quem confirmou. Cada pessoa informa nome completo, idade e documento; menores de 18 anos enviam a foto da autorização assinada pelos responsáveis.</p>'
   +'<div id="pc_'+m+'_a"></div><div id="pc_'+m+'_s" role="status" style="font-size:13px;margin-top:8px;font-weight:600"></div><div id="pc_'+m+'_l"></div>';
  var alvo=sec.querySelector('.actions');alvo.parentNode.insertBefore(box,alvo);
  desenhar(m)
}
function desenhar(m){
  var a=$('pc_'+m+'_a'),k=lerLink(m),b='class="pcb"';
  if(!k){a.innerHTML=extrasHTML(m)+'<button type="button" class="pcb pri" id="pc_'+m+'_criar">Criar link de confirmação</button>';$('pc_'+m+'_l').innerHTML='';ligaExtras(m);$('pc_'+m+'_criar').onclick=function(){criar(m)};return}
  a.innerHTML=extrasHTML(m)+'<input type="text" readonly id="pc_'+m+'_u" value="'+esc(link(k.token))+'" style="width:100%;margin-bottom:8px;font-size:13px">'
   +'<button type="button" '+b+' id="pc_'+m+'_c">Copiar link</button><button type="button" '+b+' id="pc_'+m+'_w">Enviar</button><button type="button" '+b+' id="pc_'+m+'_r">Atualizar lista</button><button type="button" '+b+' id="pc_'+m+'_tp">Aviso de transporte</button><button type="button" '+b+' id="pc_'+m+'_ad">Adicionar pessoa</button><button type="button" '+b+' id="pc_'+m+'_rg">Relatório geral (PDF)</button><button type="button" '+b+' id="pc_'+m+'_ro">Relatório do ônibus (PDF)</button><button type="button" '+b+' id="pc_'+m+'_e">'+(k.ativo===false?'Reabrir confirmações':'Encerrar confirmações')+'</button><button type="button" '+b+' id="pc_'+m+'_n">Novo link</button>';
  ligaExtras(m);$('pc_'+m+'_c').onclick=function(){copiar(m)};$('pc_'+m+'_w').onclick=function(){enviar(m)};$('pc_'+m+'_r').onclick=function(){atualizar(m)};$('pc_'+m+'_tp').onclick=function(){avisoTransp(m)};
  $('pc_'+m+'_ad').onclick=function(){adicionar(m)};$('pc_'+m+'_rg').onclick=function(){relatorio(m,'geral')};$('pc_'+m+'_ro').onclick=function(){relatorio(m,'onibus')};$('pc_'+m+'_e').onclick=function(){alternar(m)};$('pc_'+m+'_n').onclick=async function(){if(await ftaConfirmar('Criar um novo link? O link atual continua funcionando, mas esta tela passa a acompanhar o novo.')){gravaLink(m,null);ataRascunho(m);LISTA[m]=[];desenhar(m)}};
  atualizar(m)
}
var LISTA={},ESPL={};
async function criar(m){
  var c=cli();if(!c){msg(m,'Sem conexão com o servidor.',1);return}
  if(!v(m,'nome')||!v(m,'data')){msg(m,'Preencha o nome e a data antes de criar o link.',1);return}
  var o={token:tok(),tipo:TIPO[m],nome:v(m,'nome'),data:v(m,'data'),hora:v(m,'hora'),local:v(m,'local'),org:v(m,'org'),retorno:v(m,'fim'),valor:v(m,'valor'),detalhes:v(m,'obs'),cartaz:CART[m]||null,onibus_vagas:busVal(m),vagas:($('pc_'+m+'_vs')&&$('pc_'+m+'_vs').checked)||!($('pc_'+m+'_vg')&&$('pc_'+m+'_vg').value)?null:Math.max(1,Math.min(1000,+$('pc_'+m+'_vg').value))};
  if(m==='car')Object.assign(o,lerExtrasCar());
  var r=await c.from('atividade_links').insert(o).select('id,token,ativo').single();
  if(r.error||!r.data){msg(m,'Não foi possível criar o link. Verifique se você entrou no sistema e se o Supabase foi atualizado.',1);return}
  gravaLink(m,{id:r.data.id,token:r.data.token,ativo:true});ataRascunho(m);if(window.ftaSaida)ftaSaida.marcar();msg(m,'Link criado. Clique em Salvar para guardar junto com esta ata.');desenhar(m)
}
async function sincroniza(m){var k=lerLink(m),c=cli();if(!k||!c)return;
  await c.from('atividade_links').update({nome:v(m,'nome'),data:v(m,'data')||null,hora:v(m,'hora'),local:v(m,'local'),org:v(m,'org'),retorno:v(m,'fim'),valor:v(m,'valor'),detalhes:v(m,'obs'),onibus_vagas:busVal(m)}).eq('id',k.id)}
async function copiar(m){await sincroniza(m);var k=lerLink(m),t=textoLink(m,k.token);try{await navigator.clipboard.writeText(t);msg(m,'Texto com o link copiado.')}catch(e){var u=$('pc_'+m+'_u');u.select();msg(m,'Selecione e copie o link acima.')}}
async function enviar(m){
  await sincroniza(m);var k=lerLink(m),t=textoLink(m,k.token),arq=null;
  if(CART[m]){try{var b=await (await fetch(CART[m])).blob();arq=new File([b],'Cartaz '+(v(m,'nome')||'atividade')+'.jpg',{type:'image/jpeg'})}catch(e){}}
  if(navigator.share){
    try{
      if(arq&&navigator.canShare&&navigator.canShare({files:[arq]})){await navigator.share({files:[arq],text:t});return}
      await navigator.share({text:t});if(arq)msg(m,'Dica: seu aparelho não enviou o cartaz junto. Use "Baixar cartaz" e anexe no WhatsApp.');return
    }catch(e){if(e&&e.name==='AbortError')return}
  }
  if(arq){var a=document.createElement('a');a.href=CART[m];a.download=arq.name;document.body.appendChild(a);a.click();a.remove()}
  try{await navigator.clipboard.writeText(t)}catch(e){}
  msg(m,arq?'Cartaz baixado e texto copiado. No WhatsApp, anexe o cartaz e cole o texto.':'Texto copiado. Cole no WhatsApp.')
}
async function alternar(m){var k=lerLink(m),c=cli(),n=!(k.ativo===false);var r=await c.from('atividade_links').update({ativo:!n}).eq('id',k.id);if(r.error){msg(m,'Não foi possível alterar.',1);return}k.ativo=!n;gravaLink(m,k);ataRascunho(m);msg(m,k.ativo?'Confirmações reabertas.':'Confirmações encerradas.');desenhar(m)}
function desfazer(m,x,foto){
  var e=$('pc_'+m+'_s');if(!e)return;e.style.color='#2F6B4F';e.innerHTML='Excluído: '+esc(x.nome)+'. <button type="button" id="pc_'+m+'_u" style="font:inherit;font-weight:700;margin-left:6px">Desfazer</button>';
  var t=setTimeout(function(){if(e.querySelector('#pc_'+m+'_u'))e.textContent=''},12000);
  $('pc_'+m+'_u').onclick=async function(){clearTimeout(t);var k=lerLink(m),c=cli();if(!k||!c)return;
    var r=await c.rpc('atividade_adicionar',{p_link:k.id,p_nome:x.nome,p_idade:+x.idade,p_doc:x.documento,p_onibus:!!x.onibus,p_acompanhado:!!x.acompanhado,p_foto:foto});
    if(r.error){msg(m,/lotado/.test(r.error.message||'')?'Não deu para desfazer: as vagas foram ocupadas.':'Não foi possível desfazer.',1);return}
    if(x.pago){var q=await c.from('atividade_confirmacoes').select('id').eq('link_id',k.id).eq('nome',x.nome).order('criado_em',{ascending:false}).limit(1);if(q.data&&q.data[0])await c.from('atividade_confirmacoes').update({pago:true}).eq('id',q.data[0].id)}
    msg(m,'Inscrição de '+x.nome+' restaurada.');atualizar(m)}
}
function avisoTransp(m){
  var k=lerLink(m);if(!k)return;var d=v(m,'data'),dt=d?d.split('-').reverse().join('/'):'',L=(LISTA[m]||[]),nb=L.filter(function(x){return x.onibus}).length,lim=v(m,'onibus');
  var t='🚌 Aviso de transporte — '+(v(m,'nome')||'atividade')+(dt?' ('+dt+')':'')+'\n\n'
   +(v(m,'hora')?'⏰ Saída/horário: '+v(m,'hora')+'\n':'')+(v(m,'local')?'📍 Local: '+v(m,'local')+'\n':'')+(v(m,'fim')?'🔙 Retorno previsto: '+v(m,'fim')+'\n':'')
   +(nb?'\n🚌 Quem reservou lugar no ônibus ('+nb+(lim?' de '+lim:'')+'): chegue 15 minutos antes e traga o documento.\n':'')
   +'🚗 Quem vai com transporte próprio: combine a chegada com a liderança.\n\n👉 Para conferir ou corrigir a sua inscrição:\n'+link(k.token);
  var box=$('pc_'+m+'_tpb');if(!box){box=document.createElement('div');box.id='pc_'+m+'_tpb';$('pc_'+m+'_l').parentNode.insertBefore(box,$('pc_'+m+'_l'))}
  box.style.cssText='margin:10px 0;padding:12px;border:2px solid #2C3A46;border-radius:10px;background:#fff';
  box.innerHTML='<b>Aviso de transporte</b><p style="font-size:13px;margin:4px 0 8px">Edite o texto se quiser e envie ao grupo de quem já se inscreveu.</p><textarea id="pc_'+m+'_tpt" rows="9" style="width:100%;font:inherit;font-size:14px"></textarea><div style="margin-top:8px"><button type="button" class="pcb pri" id="pc_'+m+'_tpe">Enviar</button><button type="button" class="pcb" id="pc_'+m+'_tpc">Copiar</button><button type="button" class="pcb" id="pc_'+m+'_tpx">Fechar</button></div>';
  $('pc_'+m+'_tpt').value=t;
  $('pc_'+m+'_tpx').onclick=function(){box.remove()};
  $('pc_'+m+'_tpc').onclick=async function(){try{await navigator.clipboard.writeText($('pc_'+m+'_tpt').value);msg(m,'Aviso copiado. Cole no WhatsApp.')}catch(e){$('pc_'+m+'_tpt').select();msg(m,'Selecione e copie o texto.')}};
  $('pc_'+m+'_tpe').onclick=async function(){var x=$('pc_'+m+'_tpt').value;if(navigator.share){try{await navigator.share({text:x});return}catch(e){if(e&&e.name==='AbortError')return}}try{await navigator.clipboard.writeText(x)}catch(e){}msg(m,'Aviso copiado. Cole no WhatsApp.')}
}
async function atualizar(m){
  var k=lerLink(m),c=cli();if(!k||!c)return;
  var r=await c.from('atividade_confirmacoes').select('*').eq('link_id',k.id).order('criado_em');
  if(r.error){msg(m,'Não foi possível ler as confirmações.',1);return}
  var TD=r.data||[],L=TD.filter(function(x){return !x.espera}),W=TD.filter(function(x){return x.espera}),sens={};
  var s=await c.from('atividade_conf_sens').select('conf_id,documento').in('conf_id',TD.map(function(x){return x.id}));
  if(!s.error&&s.data)s.data.forEach(function(x){sens[x.conf_id]=x.documento});
  TD.forEach(function(x){x.documento=sens[x.id]||''});LISTA[m]=L;ESPL[m]=W;
  var vis=L.length&&Object.keys(sens).length;
  var TR=function(x){return x.onibus?'Ônibus':x.carona==='preciso'?'Precisa de carona':x.carona==='oferece'?'Oferece carona ('+x.carona_vagas+' lugares)':x.carona==='proprio'?'Próprio':(v(m,'onibus')?'Próprio':'—')},npg=L.filter(function(x){return x.pago}).length;
  $('pc_'+m+'_l').innerHTML='<div style="margin-top:10px;font-weight:700">'+L.length+' confirmaç'+(L.length===1?'ão':'ões')+(L.filter(function(x){return x.menor}).length?' · '+L.filter(function(x){return x.menor}).length+' menor(es)':'')+' · '+L.filter(function(x){return x.onibus}).length+' no ônibus'+(v(m,'onibus')?' (limite '+v(m,'onibus')+')':'')+(gratis(m)?' · ônibus gratuito':' · '+npg+' pagaram'+(L.length-npg?', '+(L.length-npg)+' faltam':''))+(W.length?' · '+W.length+' na espera':'')+'</div>'
   +(L.length?L.map(function(x,i){var au=x.menor?(x.acompanhado?'Menor, com responsável':x.tem_aut?'Menor, <button type="button" data-f="'+x.id+'" style="font:inherit;font-size:12.5px">ver autorização</button>':'Menor, autorização pendente'):'';
    return '<div style="border-top:1px solid #DCD2B6;padding:9px 0"><div style="font-weight:700;font-size:15px">'+(i+1)+'. '+esc(x.nome)+'</div>'
     +'<div style="font-size:13.5px;margin-top:2px">'+x.idade+' anos · '+TR(x)+(x.bat?' · Batistério: '+esc(x.ordenanca):'')+(vis&&x.documento?' · Doc. '+esc(x.documento):'')+(au?' · '+au:'')+'</div>'
     +'<div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:10px;align-items:center">'+(gratis(m)?'':'<label style="display:flex;gap:6px;align-items:center;font-weight:700"><input type="checkbox" data-p="'+x.id+'"'+(x.pago?' checked':'')+' style="width:20px;height:20px"> Pagou</label>')+''
     +'<button type="button" data-e="'+x.id+'" style="font:inherit;font-size:12.5px">Editar</button><button type="button" data-d="'+x.id+'" aria-label="Excluir" style="font:inherit;font-size:12.5px">Excluir</button></div></div>'}).join(''):'<p style="font-size:13px;color:#5B5548">Ninguém confirmou ainda.</p>')
   +(W.length?'<div style="margin-top:14px;font-weight:700">Lista de espera</div>'+W.map(function(x,i){return '<div style="border-top:1px solid #DCD2B6;padding:8px 0;display:flex;justify-content:space-between;align-items:center;gap:8px"><span>'+(i+1)+'º '+esc(x.nome)+' · '+x.idade+' anos'+(vis&&x.documento?' · Doc. '+esc(x.documento):'')+'</span><span style="display:flex;gap:6px"><button type="button" data-w="'+x.id+'" style="font:inherit;font-size:12.5px">Chamar</button><button type="button" data-d="'+x.id+'" aria-label="Excluir" style="font:inherit;font-size:12.5px">Excluir</button></span></div>'}).join(''):'');
  [].forEach.call($('pc_'+m+'_l').querySelectorAll('[data-p]'),function(b){b.onchange=async function(){var x=await c.from('atividade_confirmacoes').update({pago:b.checked}).eq('id',b.getAttribute('data-p'));if(x.error){msg(m,'Não foi possível marcar o pagamento. Rode o participacao.sql atualizado no Supabase.',1);b.checked=!b.checked;return}atualizar(m)}});
  [].forEach.call($('pc_'+m+'_l').querySelectorAll('[data-w]'),function(b){b.onclick=async function(){var x=await c.rpc('atividade_chamar',{p_id:b.getAttribute('data-w')});if(x.error){msg(m,/lotado/.test(x.error.message||'')?'Sem vaga livre. Exclua alguém ou aumente o limite de vagas antes.':'Não foi possível chamar. Rode o participacao.sql atualizado no Supabase.',1);return}msg(m,'Pessoa chamada para os confirmados.');atualizar(m)}});
  [].forEach.call($('pc_'+m+'_l').querySelectorAll('[data-e]'),function(b){b.onclick=function(){editar(m,L.filter(function(x){return x.id===b.getAttribute('data-e')})[0],vis)}});
  [].forEach.call($('pc_'+m+'_l').querySelectorAll('[data-d]'),function(b){b.onclick=async function(){var id=b.getAttribute('data-d'),p0=TD.filter(function(y){return y.id===id})[0];if(!p0)return;var pode=!!p0.documento;if(!await ftaConfirmar('Excluir esta confirmação?'+(pode?'':' (Não será possível desfazer.)')))return;
    var foto=null;if(pode&&p0.menor&&!p0.acompanhado){var fs=await c.from('atividade_conf_sens').select('foto_aut').eq('conf_id',id).single();foto=fs&&fs.data?fs.data.foto_aut:null}
    var x=await c.from('atividade_confirmacoes').delete().eq('id',id);if(x.error){msg(m,'Não foi possível excluir.',1);return}
    atualizar(m);if(pode)desfazer(m,p0,foto)}});
  [].forEach.call($('pc_'+m+'_l').querySelectorAll('[data-f]'),function(b){b.onclick=async function(){var x=await c.from('atividade_conf_sens').select('foto_aut').eq('conf_id',b.getAttribute('data-f')).single();if(x.error||!x.data||!x.data.foto_aut){msg(m,'A foto da autorização só aparece para o Bispado.',1);return}var w=window.open('','_blank');if(w){w.document.write('<img src="'+x.data.foto_aut+'" style="max-width:100%">');w.document.close()}}})
  if(m==='car')blocosCar(m,c,k,L)
}
/* ---------- Batistério e caronas (Caravanas ao Templo) ---------- */
function idadeTxt(x){return x.idade==null?'':x.idade}
function calcBat(L,V){
  var B=L.filter(function(x){return x.bat}).sort(function(a,b){return String(a.criado_em).localeCompare(String(b.criado_em))}),conf=[],esp=[];
  V=V==null?Infinity:V;
  B.forEach(function(x){if(x.bat_ctrl==='conf')conf.push(x)});
  B.forEach(function(x){if(x.bat_ctrl==='espera')esp.push(x);else if(x.bat_ctrl!=='conf'){if(conf.length<V)conf.push(x);else esp.push(x)}});
  return {B:B,conf:B.filter(function(x){return conf.indexOf(x)>=0}),esp:B.filter(function(x){return conf.indexOf(x)<0}),V:V}
}
function calcCar(L){
  var carros=L.filter(function(x){return x.carona==='oferece'&&x.carona_vagas>0}),pas=L.filter(function(x){return x.carona==='preciso'}),on={},sem=[];
  carros.forEach(function(c){on[c.id]=[]});
  pas.forEach(function(x){var c=carros.filter(function(k){return k.id===x.carro})[0];if(c&&on[c.id].length<c.carona_vagas)on[c.id].push(x);else sem.push(x)});
  return {carros:carros,pas:pas,on:on,sem:sem,tot:carros.reduce(function(a,c){return a+c.carona_vagas},0)}
}
var DIST={};
function htmlDist(m,L){
  var q=calcCar(L),usados=q.pas.length-q.sem.length;
  return '<div style="margin-top:16px;padding:10px;border:1px solid #D8C48C;border-radius:8px;background:#fff"><b style="font-size:17px">Distribuição sugerida</b><p style="font-size:13px;margin:4px 0">'+q.carros.length+' carros · '+q.tot+' lugares · '+q.pas.length+' pedem carona · '+(q.tot-usados)+' lugares livres · '+q.sem.length+' sem carona ainda.</p>'
     +'<button type="button" class="pcb pri" id="pc_'+m+'_cs">Sugerir distribuição</button><button type="button" class="pcb" id="pc_'+m+'_cl">Limpar distribuição</button><button type="button" class="pcb" id="pc_'+m+'_rd">Lista de caronas (PDF)</button>'
     +(q.carros.length?q.carros.map(function(cr){var p=q.on[cr.id];return '<div style="border-top:1px solid #DCD2B6;padding:6px 0"><b>Carro de '+esc(cr.nome)+'</b> · '+cr.carona_vagas+' lugares <small>('+(cr.carona_vagas-p.length)+' livres)</small><br>'+(p.length?p.map(function(x){return esc(x.nome)}).join(', '):'<small>Nenhum passageiro ainda</small>')+'</div>'}).join(''):'<p style="font-size:13px">Ninguém ofereceu carona ainda.</p>')
     +(q.pas.length?'<div style="margin-top:8px;font-weight:700">Quem pediu carona</div>'+q.pas.map(function(x){return '<div style="border-top:1px solid #DCD2B6;padding:6px 0;display:flex;justify-content:space-between;gap:8px;align-items:center"><span>'+esc(x.nome)+'</span><select data-cr="'+x.id+'" style="font-size:14px;padding:5px;max-width:55%"><option value="">Sem carona</option>'+q.carros.map(function(cr){return '<option value="'+cr.id+'"'+(x.carro===cr.id?' selected':'')+'>Carro de '+esc(cr.nome)+'</option>'}).join('')+'</select></div>'}).join(''):'')+'</div>'
}
async function blocosCar(m,c,k,L){
  var lk=await c.from('atividade_links').select('carona,batisterio,bat_vagas,link_agenda').eq('id',k.id).single(),D=lk.data||{};
  var X=$('pc_'+m+'_x');if(!X){X=document.createElement('div');X.id='pc_'+m+'_x';$('pc_'+m+'_l').parentNode.appendChild(X)}
  var h='';
  if(D.batisterio){var b=calcBat(L,D.bat_vagas),livres=b.V===Infinity?'sem limite de vagas':(Math.max(0,b.V-b.conf.length)+' vagas livres');
    var por={};b.B.forEach(function(x){if(x.ordenanca)por[x.ordenanca]=(por[x.ordenanca]||0)+1});
    h+='<div style="margin-top:16px;padding:10px;border:1px solid #D8C48C;border-radius:8px;background:#fff"><b style="font-size:17px">Batistério</b><p style="font-size:13px;margin:4px 0">'+b.conf.length+' confirmados'+(b.V===Infinity?' (sem limite de vagas)':' de '+b.V+' vagas · '+livres)+' · '+b.esp.length+' na lista de espera. Vale a ordem de inscrição; você pode mudar cada um.'+(Object.keys(por).length?'<br>Ordenanças: '+Object.keys(por).map(function(o){return por[o]+' '+o}).join(' · '):'')+'</p>'
     +(b.B.length?b.B.map(function(x){var cf=b.conf.indexOf(x)>=0;return '<div style="border-top:1px solid #DCD2B6;padding:6px 0"><div><b>'+esc(x.nome)+'</b> <small>'+esc(x.ordenanca)+' · '+(cf?'confirmado':'lista de espera')+'</small></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px"><select data-bt="'+x.id+'" style="font-size:14px;padding:5px"><option value=""'+(x.bat_ctrl===''?' selected':'')+'>Automático</option><option value="conf"'+(x.bat_ctrl==='conf'?' selected':'')+'>Confirmar</option><option value="espera"'+(x.bat_ctrl==='espera'?' selected':'')+'>Lista de espera</option></select>'+(x.ordenanca&&x.ordenanca!=='Batismo'?'<select data-ag="'+x.id+'" style="font-size:14px;padding:5px"><option value="0"'+(x.agenda?'':' selected')+'>Agendamento: não feito</option><option value="1"'+(x.agenda?' selected':'')+'>Agendamento: feito</option></select>':'')+'</div></div>'}).join(''):'<p style="font-size:13px">Ninguém marcou o Batistério ainda.</p>')
     +'<button type="button" class="pcb" id="pc_'+m+'_rb" style="margin-top:8px">Lista do Batistério (PDF)</button></div>'}
  if(D.carona){var q=calcCar(L),pe=L.filter(function(x){return x.carona==='preciso'}),of=L.filter(function(x){return x.carona==='oferece'&&x.carona_vagas>0}),tot=of.reduce(function(a,x){return a+x.carona_vagas},0);
    h+='<div style="margin-top:16px;padding:10px;border:1px solid #D8C48C;border-radius:8px;background:#fff"><b style="font-size:17px">Caronas</b><p style="font-size:13px;margin:4px 0">'+of.length+' ofereceram carona ('+tot+' lugares) · '+pe.length+' precisam de carona.</p>'
     +'<button type="button" class="pcb" id="pc_'+m+'_rc">Quem precisa de carona (PDF)</button><button type="button" class="pcb" id="pc_'+m+'_rf">Quem oferece carona (PDF)</button><button type="button" class="pcb pri" id="pc_'+m+'_sg">'+(DIST[m]?'Ocultar distribuição':'Sugerir distribuição de caronas')+'</button>'
     +'<div style="margin-top:8px;font-weight:700">Quem oferece carona</div>'+(of.length?of.map(function(x){return '<div style="border-top:1px solid #DCD2B6;padding:6px 0"><b>'+esc(x.nome)+'</b> · '+x.carona_vagas+' lugar'+(x.carona_vagas===1?'':'es')+'</div>'}).join(''):'<p style="font-size:13px">Ninguém ofereceu carona ainda.</p>')
     +'<div style="margin-top:8px;font-weight:700">Quem precisa de carona</div>'+(pe.length?pe.map(function(x){return '<div style="border-top:1px solid #DCD2B6;padding:6px 0">'+esc(x.nome)+'</div>'}).join(''):'<p style="font-size:13px">Ninguém pediu carona ainda.</p>')+'</div>'+(DIST[m]?htmlDist(m,L):'')}
  X.innerHTML=h;
  var pos=function(){return window.scrollY};
  function upd(id,o,fn){return c.from('atividade_confirmacoes').update(o).eq('id',id).then(function(r){if(r.error){msg(m,'Não foi possível salvar. Rode o SQL "caravana carona e batisterio" no Supabase.',1);return}fn&&fn();atualizar(m)})}
  [].forEach.call(X.querySelectorAll('[data-bt]'),function(e){e.onchange=function(){upd(e.getAttribute('data-bt'),{bat_ctrl:e.value})}});
  [].forEach.call(X.querySelectorAll('[data-ag]'),function(e){e.onchange=function(){upd(e.getAttribute('data-ag'),{agenda:e.value==='1'})}});
  [].forEach.call(X.querySelectorAll('[data-cr]'),function(e){e.onchange=function(){var q2=calcCar(L),cr=e.value;if(cr&&(q2.on[cr]||[]).filter(function(y){return y.id!==e.getAttribute('data-cr')}).length>=q2.carros.filter(function(y){return y.id===cr})[0].carona_vagas){msg(m,'Este carro já está lotado.',1);atualizar(m);return}upd(e.getAttribute('data-cr'),{carro:cr||null})}});
  if($('pc_'+m+'_cs'))$('pc_'+m+'_cs').onclick=async function(){var q2=calcCar(L),livre={};q2.carros.forEach(function(cr){livre[cr.id]=cr.carona_vagas-q2.on[cr.id].length});var n=0,fal=0;
    for(var i=0;i<q2.sem.length;i++){var x=q2.sem[i],cr=q2.carros.filter(function(y){return livre[y.id]>0})[0];if(!cr){fal++;continue}livre[cr.id]--;await c.from('atividade_confirmacoes').update({carro:cr.id}).eq('id',x.id);n++}
    await atualizar(m);msg(m,n+' pessoa(s) encaixada(s)'+(fal?'; '+fal+' ficou(aram) sem carona por falta de lugares':'')+'. Você pode ajustar cada uma.')};
  if($('pc_'+m+'_cl'))$('pc_'+m+'_cl').onclick=async function(){if(!await ftaConfirmar('Limpar a distribuição de todos os carros?'))return;await c.from('atividade_confirmacoes').update({carro:null}).eq('link_id',k.id);atualizar(m)};
  if($('pc_'+m+'_sg'))$('pc_'+m+'_sg').onclick=function(){DIST[m]=!DIST[m];atualizar(m)};
  if($('pc_'+m+'_rd'))$('pc_'+m+'_rd').onclick=function(){pdfDist(m,L)};
  if($('pc_'+m+'_rb'))$('pc_'+m+'_rb').onclick=function(){pdfBat(m,L,D)};
  if($('pc_'+m+'_rc'))$('pc_'+m+'_rc').onclick=function(){pdfCar(m,L,'precisa')};if($('pc_'+m+'_rf'))$('pc_'+m+'_rf').onclick=function(){pdfCar(m,L,'oferece')};
}
async function pdfTabela(m,titulo,sub,cols,rows,nomeArq){
  try{if(typeof garantirBibliotecas==='function')await garantirBibliotecas()}catch(e){}
  if(!window.jspdf){msg(m,'Não foi possível carregar a biblioteca de PDF.',1);return}
  var doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'}),y=0,ML=16,MR=194,nome=v(m,'nome')||'Caravana',d=v(m,'data'),dt=d?d.split('-').reverse().join('/'):'';
  function cab(){y=18;doc.setFont('helvetica','bold');doc.setFontSize(15);doc.setTextColor(44,58,70);doc.text(titulo,105,y,{align:'center'});y+=6;doc.setFontSize(11);doc.text(nome+(dt?' · '+dt:''),105,y,{align:'center'});y+=5;doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(90,85,72);if(sub){doc.text(sub,105,y,{align:'center'});y+=4}doc.setDrawColor(216,196,140);doc.line(ML,y,MR,y);y+=6;
    doc.setFont('helvetica','bold');doc.setFontSize(9.5);doc.setTextColor(44,58,70);cols.forEach(function(c){doc.text(c.t,c.x,y)});y+=2;doc.line(ML,y,MR,y);y+=5;doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(30,30,30)}
  cab();
  rows.forEach(function(r){var lin=cols.map(function(c,i){return doc.splitTextToSize(String(r[i]==null?'':r[i]),c.w)}),h=Math.max.apply(null,lin.map(function(a){return a.length}))*4.6+2;
    if(y+h>284){doc.addPage();cab()}cols.forEach(function(c,i){doc.text(lin[i],c.x,y)});y+=h;doc.setDrawColor(235,228,208);doc.line(ML,y-3,MR,y-3)});
  var blob=doc.output('blob'),arq=(typeof ftaNomeArq==='function'?ftaNomeArq('Lista para Caravana',titulo+' '+nome,'pdf'):titulo+' '+nome+'.pdf');
  if(window.ftaAbrirRelatorio){window.ftaAbrirRelatorio(arq,blob,titulo+' · '+nome,function(){return pdfTabela(m,titulo,sub,cols,rows,nomeArq)});msg(m,titulo+' aberta na prévia abaixo.');return}
  if(typeof salvarArquivo==='function'){var r=await salvarArquivo(arq,blob);msg(m,r&&r.ok?titulo+' gerada: '+arq:'Falha ao salvar o PDF.',!(r&&r.ok))}
  else{var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=arq;document.body.appendChild(a);a.click();a.remove();msg(m,titulo+' gerada: '+arq)}
}
function pdfBat(m,L,D){var b=calcBat(L,D.bat_vagas);if(!b.B.length){msg(m,'Ninguém marcou o Batistério.',1);return}
  var rows=[],n=0;b.conf.concat(b.esp).forEach(function(x){var cf=b.conf.indexOf(x)>=0;rows.push([cf?++n:'—',x.nome,idadeTxt(x),x.ordenanca+((x.ordenanca&&x.ordenanca!=='Batismo')?(x.agenda?' (agendado)':' (agendar no site)'):''),cf?'Confirmado':'Lista de espera'])});
  pdfTabela(m,'Lista do Batistério',b.conf.length+' confirmados'+(b.V===Infinity?' (sem limite de vagas)':' de '+b.V+' vagas')+' · '+b.esp.length+' na lista de espera',[{t:'Nº',x:16,w:10},{t:'Nome',x:28,w:80},{t:'Idade',x:112,w:12},{t:'Ordenança',x:128,w:40},{t:'Situação',x:170,w:24}],rows,'')}
function pdfDist(m,L){var q=calcCar(L);if(!q.carros.length&&!q.pas.length){msg(m,'Ninguém usa carona.',1);return}
  var rows=[];q.carros.forEach(function(cr){var p=q.on[cr.id];rows.push(['Carro de '+cr.nome,cr.carona_vagas,p.length?p.map(function(x){return x.nome}).join(', '):'—'])});
  if(q.sem.length)rows.push(['SEM CARONA','',q.sem.map(function(x){return x.nome}).join(', ')]);
  pdfTabela(m,'Lista de caronas',q.carros.length+' carros · '+q.tot+' lugares · '+q.pas.length+' pedem carona · '+q.sem.length+' sem carona',[{t:'Carro',x:16,w:60},{t:'Lugares',x:80,w:16},{t:'Passageiros',x:100,w:94}],rows,'')}
function pdfCar(m,L,tipo){
  if(tipo==='oferece'){var of=L.filter(function(x){return x.carona==='oferece'&&x.carona_vagas>0});if(!of.length){msg(m,'Ninguém ofereceu carona.',1);return}
    var tot=of.reduce(function(a,x){return a+x.carona_vagas},0),rows=of.map(function(x,i){return [i+1,x.nome,x.carona_vagas]});
    pdfTabela(m,'Quem oferece carona',of.length+' pessoa'+(of.length===1?'':'s')+' · '+tot+' lugares no total',[{t:'Nº',x:16,w:10},{t:'Nome',x:30,w:110},{t:'Lugares oferecidos',x:150,w:44}],rows,'')}
  else{var pe=L.filter(function(x){return x.carona==='preciso'});if(!pe.length){msg(m,'Ninguém pediu carona.',1);return}
    pdfTabela(m,'Quem precisa de carona',pe.length+' pessoa'+(pe.length===1?'':'s'),[{t:'Nº',x:16,w:10},{t:'Nome',x:30,w:110},{t:'Idade',x:150,w:40}],pe.map(function(x,i){return [i+1,x.nome,x.idade]}),'')}}
async function relatorio(m,tipo){
  var k=lerLink(m);if(!k)return;msg(m,'Gerando relatório…');
  await atualizar(m);var L=(LISTA[m]||[]).slice();
  if(tipo==='onibus')L=L.filter(function(x){return x.onibus});
  if(!L.length){msg(m,tipo==='onibus'?'Ninguém reservou lugar no ônibus ainda.':'Ainda não há confirmações.',1);return}
  if(tipo==='onibus'&&L.every(function(x){return !x.documento})){msg(m,'O número do documento só aparece para o Bispado. Peça a ele este relatório.',1);return}
  try{if(typeof garantirBibliotecas==='function')await garantirBibliotecas()}catch(e){}
  if(!window.jspdf){msg(m,'Não foi possível carregar a biblioteca de PDF. Verifique a internet e tente de novo.',1);return}
  var doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'}),ML=18,MR=192,BOT=282,y=20,bus=tipo==='onibus';
  var temDoc=L.some(function(x){return x.documento}),temTr=!!v(m,'onibus');
  var CS=bus?[{t:'Nº',x:ML,f:function(x,i){return String(i+1)}},{t:'Nome completo',x:ML+12,f:function(x){return String(x.nome).slice(0,52)}},{t:'Idade',x:122,f:function(x){return String(x.idade)}},{t:'Documento',x:142,f:function(x){return String(x.documento||'—').slice(0,24)}}]
   :[{t:'Nº',x:ML,f:function(x,i){return String(i+1)}},{t:'Nome',x:ML+10,f:function(x){return String(x.nome).slice(0,temDoc&&temTr?30:temDoc||temTr?40:60)}}].concat(temDoc?[{t:'CPF / Doc.',x:temTr?98:120,f:function(x){return String(x.documento||'—').slice(0,22)}}]:[]).concat([{t:'Idade',x:temDoc?(temTr?124:146):(temTr?118:146),f:function(x){return String(x.idade)}}]).concat(temTr?[{t:'Transporte',x:temDoc?138:132,f:function(x){return x.onibus?'Ônibus':'Próprio'}}]:[]).concat(gratis(m)?[]:[{t:'Pagou',x:176,f:function(x){return x.pago?'Sim':'Não'}}]);
  var nome=v(m,'nome')||(m==='car'?'Caravana':'Atividade'),d=v(m,'data'),dt=d?d.split('-').reverse().join('/'):'';
  function cab(){y=20;doc.setFont('helvetica','bold');doc.setFontSize(8.5);doc.setTextColor(150,115,45);doc.text('A IGREJA DE JESUS CRISTO DOS SANTOS DOS ÚLTIMOS DIAS',105,y,{align:'center'});y+=7;
    doc.setFontSize(16);doc.setTextColor(44,58,70);doc.text(bus?'RELATÓRIO DO ÔNIBUS':'RELATÓRIO DE PARTICIPANTES',105,y,{align:'center'});y+=7;
    doc.setFont('helvetica','bold');doc.setFontSize(12);doc.text(nome,105,y,{align:'center'});y+=6;
    doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(90,85,72);
    var q=[dt,v(m,'hora')?(v(m,'hora')+(v(m,'fim')?' às '+v(m,'fim'):'')):'',v(m,'local')].filter(Boolean).join(' · ');if(q){doc.text(q,105,y,{align:'center'});y+=5}
    doc.text(L.length+(bus?(L.length===1?' pessoa':' pessoas')+' no ônibus'+(v(m,'onibus')?' (limite '+v(m,'onibus')+')':''):(L.length===1?' participante confirmado':' participantes confirmados')+(temTr?' · '+L.filter(function(x){return x.onibus}).length+' de ônibus, '+L.filter(function(x){return !x.onibus}).length+' próprio':'')+(bus||gratis(m)?(gratis(m)&&!bus?' · ônibus gratuito':''):' · '+L.filter(function(x){return x.pago}).length+' pagaram')),105,y,{align:'center'});y+=4;
    doc.setDrawColor(216,196,140);doc.setLineWidth(.6);doc.line(ML,y,MR,y);y+=7}
  function cols(){doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(44,58,70);CS.forEach(function(c){doc.text(c.t,c.x,y)});y+=2;doc.setDrawColor(190,180,150);doc.setLineWidth(.3);doc.line(ML,y,MR,y);y+=5}
  cab();cols();
  doc.setFont('helvetica','normal');doc.setFontSize(10.5);doc.setTextColor(30,30,30);
  L.forEach(function(x,i){if(y>BOT){doc.addPage();cab();cols();doc.setFont('helvetica','normal');doc.setFontSize(10.5);doc.setTextColor(30,30,30)}
    CS.forEach(function(c){doc.text(c.f(x,i),c.x,y)});
    doc.setDrawColor(235,228,208);doc.setLineWidth(.2);doc.line(ML,y+2,MR,y+2);y+=7});
  doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(120,115,100);doc.text('Gerado em '+new Date().toLocaleDateString('pt-BR')+' às '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),ML,290);
  var avisoDoc=(!bus&&!temDoc)?' (sem a coluna de documento, que só o Bispado vê)':'';
  var arq=(typeof ftaNomeArq==='function'?ftaNomeArq('Lista para Caravana',(bus?'Relatório do ônibus ':'Relatório de participantes ')+nome,'pdf'):(bus?'Relatório do ônibus ':'Relatório de participantes ')+nome+(d?' '+d:'')+'.pdf'),blob=doc.output('blob');
  if(window.ftaAbrirRelatorio){window.ftaAbrirRelatorio(arq,blob,(bus?'Relatório do ônibus':'Relatório geral')+' · '+nome,function(){return relatorio(m,tipo)});msg(m,(bus?'Relatório do ônibus':'Relatório geral')+' aberto na prévia abaixo.'+avisoDoc);return}
  if(typeof salvarArquivo==='function'){var r=await salvarArquivo(arq,blob);msg(m,r&&r.ok?'Relatório gerado: '+arq+avisoDoc:(r&&r.motivo==='declined'?'Download cancelado.':'Falha ao salvar o PDF.'),!(r&&r.ok))}
  else{var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=arq;document.body.appendChild(a);a.click();a.remove();msg(m,'Relatório gerado: '+arq)}
}
function adicionar(m){
  var k=lerLink(m);if(!k)return;var box=$('pc_'+m+'_ed');if(!box){box=document.createElement('div');box.id='pc_'+m+'_ed';$('pc_'+m+'_l').parentNode.insertBefore(box,$('pc_'+m+'_l'))}
  box.style.cssText='margin:10px 0;padding:12px;border:2px solid #2C3A46;border-radius:10px;background:#fff';var p='pc_'+m+'_n_',FT=null;
  box.innerHTML='<b>Adicionar pessoa à lista</b><div style="display:grid;gap:8px;margin-top:8px"><label>Nome completo<input type="text" id="'+p+'n" style="width:100%"></label><label>Idade<input type="number" id="'+p+'i" min="0" max="120" style="width:100%"></label><label>Número do documento<input type="text" id="'+p+'d" style="width:100%"></label>'
   +'<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="'+p+'b"> Reservar lugar no ônibus</label>'
   +'<div id="'+p+'m" hidden><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="'+p+'a"> Menor de 18 anos acompanhado de pai, mãe ou responsável</label><label>Foto da autorização (opcional)<input type="file" id="'+p+'f" accept="image/*" style="width:100%"></label></div></div>'
   +'<div style="margin-top:10px"><button type="button" class="pcb pri" id="'+p+'s">Adicionar</button><button type="button" class="pcb" id="'+p+'c">Cancelar</button></div>';
  $(p+'i').oninput=function(){var q=$(p+'i').value;$(p+'m').hidden=!(q!==''&&+q<18)};
  $(p+'f').onchange=function(){var x=this.files&&this.files[0];if(!x)return;reduz(x).then(function(d){FT=d},function(){FT=null;msg(m,'Não foi possível ler a imagem.',1)})};
  $(p+'c').onclick=function(){box.remove()};
  $(p+'s').onclick=async function(){
    var n=$(p+'n').value.trim().replace(/\s+/g,' '),i=$(p+'i').value,d=$(p+'d').value.trim();
    if(n.split(' ').length<2){msg(m,'Escreva o nome e o sobrenome.',1);return}if(i===''){msg(m,'Informe a idade.',1);return}if(d.length<4){msg(m,'Informe o número do documento.',1);return}
    var menor=+i<18,r=await cli().rpc('atividade_adicionar',{p_link:k.id,p_nome:n,p_idade:+i,p_doc:d,p_onibus:$(p+'b').checked,p_acompanhado:menor&&$(p+'a').checked,p_foto:(menor&&!$(p+'a').checked)?FT:null});
    if(r.error){var t=r.error.message||'';msg(m,/ja inscrito/.test(t)?'Esta pessoa já foi confirmada (mesmo nome ou documento).':/onibus lotado/.test(t)?'Os lugares no ônibus já estão todos ocupados.':/sem ônibus/.test(t)?'Defina o limite de lugares no ônibus antes.':/lotado/.test(t)?'O limite total de inscritos foi atingido.':/permiss/.test(t)?'Você não tem permissão para adicionar.':'Não foi possível adicionar.',1);return}
    box.remove();msg(m,'Pessoa adicionada à lista.');atualizar(m)}
}
function editar(m,x,vis){
  if(!x)return;var box=$('pc_'+m+'_ed');if(!box){box=document.createElement('div');box.id='pc_'+m+'_ed';$('pc_'+m+'_l').parentNode.insertBefore(box,$('pc_'+m+'_l'))}
  box.style.cssText='margin:10px 0;padding:12px;border:2px solid #2C3A46;border-radius:10px;background:#fff';
  var p='pc_'+m+'_e_';
  box.innerHTML='<b>Editar confirmação</b><div style="display:grid;gap:8px;margin-top:8px"><label>Nome completo<input type="text" id="'+p+'n" value="'+esc(x.nome)+'" style="width:100%"></label><label>Idade<input type="number" id="'+p+'i" value="'+x.idade+'" min="0" max="120" style="width:100%"></label>'
   +(vis?'<label>Documento<input type="text" id="'+p+'d" value="'+esc(x.documento)+'" style="width:100%"></label>':'<p style="margin:0;font-size:13px">O documento só pode ser editado pelo Bispado.</p>')
   +'<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="'+p+'b"'+(x.onibus?' checked':'')+'> Lugar no ônibus reservado</label>'
   +'<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="'+p+'a"'+(x.acompanhado?' checked':'')+'> Menor de 18 anos acompanhado de pai, mãe ou responsável</label></div>'
   +'<div style="margin-top:10px"><button type="button" class="pcb pri" id="'+p+'s">Salvar alterações</button><button type="button" class="pcb" id="'+p+'c">Cancelar</button></div>';
  $(p+'c').onclick=function(){box.remove()};
  $(p+'s').onclick=async function(){
    var idade=$(p+'i').value;if($(p+'n').value.trim().split(/\s+/).length<2){msg(m,'Escreva o nome e o sobrenome.',1);return}if(idade===''){msg(m,'Informe a idade.',1);return}
    var r=await cli().rpc('atividade_editar',{p_id:x.id,p_nome:$(p+'n').value.trim(),p_idade:+idade,p_onibus:$(p+'b').checked,p_acompanhado:$(p+'a').checked,p_doc:vis?$(p+'d').value.trim():null});
    if(r.error){var t=r.error.message||'';msg(m,/ja inscrito/.test(t)?'Já existe outra pessoa com esse nome ou documento.':/onibus lotado/.test(t)?'Os lugares no ônibus já estão todos ocupados.':/sem ônibus/.test(t)?'Defina o limite de lugares no ônibus antes.':/documento/.test(t)?'Informe o número do documento.':'Não foi possível salvar.',1);return}
    box.remove();msg(m,'Confirmação atualizada.');atualizar(m)}
}
window.ftaPart={montar:montar,redesenhar:function(m){LISTA[m]=[];msg(m,'');desenhar(m)}};
montar('ati');montar('car');
})();
