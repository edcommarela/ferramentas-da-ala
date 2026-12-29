/* Organizações criadas nos cronogramas do Planejamento (e dos Jovens), para sugerir nos campos "Organização" de todas as ferramentas.
   ftaOrgsCriadas() devolve os nomes que não vêm nas listas padrão de quem chama; ftaOrgsLista(padrao) junta as duas sem repetir. */
(function(){
  window.ftaOrgsPadrao = ['Organização da Primária','Organização das Moças','Organização dos Rapazes','Escola Dominical','Sociedade de Socorro','Quórum de Élderes'];
  function ler(k){ try{ return JSON.parse(localStorage.getItem(k) || 'null'); }catch(e){ return null; } }
  function nomesDe(c, s){
    if(!c || typeof c !== 'object') return;
    (c.orgs || []).forEach(function(o){ if(o && o.nome) s[String(o.nome).trim()] = 1; });
    (c.semana || []).forEach(function(x){ if(x && x.org) s[String(x.org).trim()] = 1; });
    if(c.organizacao) s[String(c.organizacao).trim()] = 1;
  }
  window.ftaOrgsCriadas = function(){
    var s = {};
    ['planly_historico','jov_planly_historico'].forEach(function(k){ var a = ler(k); if(Array.isArray(a)) a.forEach(function(c){ nomesDe(c, s); }); });
    ['planly_rascunho','jov_planly_rascunho'].forEach(function(k){ nomesDe(ler(k), s); });
    return Object.keys(s).filter(Boolean).sort(function(a, b){ return a.localeCompare(b, 'pt-BR'); });
  };
  window.ftaOrgsLista = function(padrao){
    var v = {}, r = [];
    (padrao || []).concat(window.ftaOrgsCriadas()).forEach(function(o){ if(o && !v[o.toLowerCase()]){ v[o.toLowerCase()] = 1; r.push(o); } });
    return r;
  };
  /* Preenche as listas de sugestão que existirem na página (Cartas e Planejamento) */
  var PADRAO = window.ftaOrgsPadrao;
  function preencher(){
    var cA = document.getElementById('listaOrgAula');
    if(cA){ var ja = [].map.call(cA.querySelectorAll('option'), function(o){ return o.value; }); window.ftaOrgsLista(window.ftaOrgsPadrao.concat(ja)).forEach(function(v){ if(ja.indexOf(v) < 0){ var o = document.createElement('option'); o.value = v; cA.appendChild(o); } }); }
    var pG = document.getElementById('dl_orgs_geral');
    if(pG) pG.innerHTML = window.ftaOrgsLista(PADRAO).map(function(v){ return '<option value="' + v.replace(/"/g, '&quot;') + '">'; }).join('');
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', preencher); else preencher();
})();
