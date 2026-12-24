/* Marca quem salvou cada item das listas "...historico" (usado na aba Histórico do Bispado). */
(function(){
  var orig=Storage.prototype.setItem;
  function chv(o){return String((o&&(o.id||o.data))||'')}
  function lim(o){var c={};for(var k in o)if(k!=='_por'&&k!=='_em')c[k]=o[k];return JSON.stringify(c)}
  Storage.prototype.setItem=function(k,v){
    try{
      if(this===window.localStorage&&/historico$/.test(String(k))){
        var quem=sessionStorage.getItem('fta_quem');
        if(quem){var nv=JSON.parse(v);
          if(Array.isArray(nv)){var ov=[];try{ov=JSON.parse(this.getItem(k)||'[]')}catch(e){}var m={};
            if(Array.isArray(ov))ov.forEach(function(o){if(o&&typeof o==='object')m[chv(o)]=lim(o)});
            nv.forEach(function(n){if(n&&typeof n==='object'&&m[chv(n)]!==lim(n)){n._por=quem;n._em=new Date().toISOString()}});
            v=JSON.stringify(nv)}}
      }
    }catch(e){}
    return orig.call(this,k,v);
  };
})();
