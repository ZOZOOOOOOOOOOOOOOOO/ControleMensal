// Registra o service worker e controla o botão "Instalar app"
(function(){
  if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){
    window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})});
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
