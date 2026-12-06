// Registra o service worker e controla o botão "Instalar app"
(function(){
  if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){
    window.addEventListener('load',function(){
      navigator.serviceWorker.register('sw.js').then(function(reg){
        // procura versão nova ao voltar para o app e de hora em hora
        function check(){reg.update().catch(function(){})}
        document.addEventListener('visibilitychange',function(){if(!document.hidden)check()});
        setInterval(check,3600000);
      }).catch(function(){});
    });
    // quando uma versão nova assume o controle, recarrega para mostrar ícone/estilos novos
    // (não recarrega na primeira instalação nem enquanto você digita um valor)
    var had=!!navigator.serviceWorker.controller,reloaded=false;
    navigator.serviceWorker.addEventListener('controllerchange',function(){
      if(!had||reloaded)return;
      var a=document.activeElement;
      if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'))return;
      reloaded=true;location.reload();
    });
  }
  var ev=null,btn=null;
  function show(on){btn=btn||document.getElementById('install');if(btn)btn.hidden=!on}
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();ev=e;show(true)});
  window.addEventListener('appinstalled',function(){ev=null;show(false)});
  document.addEventListener('DOMContentLoaded',function(){
    btn=document.getElementById('install');if(!btn)return;
    btn.hidden=!ev;
    btn.addEventListener('click',function(){
      if(!ev)return;ev.prompt();
      ev.userChoice.then(function(){ev=null;show(false)});
    });
  });
})();
