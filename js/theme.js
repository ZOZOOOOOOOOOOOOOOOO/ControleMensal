// Aplica tema (claro/escuro/automático) e cor de destaque antes da tela ser pintada.
// Usado por index.html e login.html. Preferências ficam em localStorage (orcamento_v2).
(function(){
  var KEY='orcamento_v2';
  // Sem sessão salva: vai direto para o login, antes de pintar a tela (evita o flash do tema do app)
  if(document.documentElement.classList.contains('auth-pending')){
    var has=false;
    try{for(var i=0;i<localStorage.length;i++){if(/^sb-.*-auth-token/.test(localStorage.key(i))){has=true;break}}}catch(e){has=true}
    if(!has){location.replace('login.html');return}
  }
  // [cor da barra de status no escuro, no claro]
  var PAL={verde:['#0a190c','#e6f1da'],grafite:['#050506','#f7f7f9'],areia:['#0f0c08','#f8f3e9'],terracota:['#0f0806','#f8ece4'],marinho:['#05080e','#f1f3f7'],oliva:['#0b0c06','#f4f3e3']};
  var root=document.documentElement,mq=window.matchMedia?window.matchMedia('(prefers-color-scheme: dark)'):null;
  function read(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){return {}}}
  function apply(){
    var s=read(),t=s.__theme||'dark',a=PAL[s.__accent]?s.__accent:'verde';
    var dark=t==='auto'?!!(mq&&mq.matches):t!=='light';
    root.setAttribute('data-theme',dark?'dark':'light');
    root.setAttribute('data-accent',a);
    var m=document.querySelector('meta[name="theme-color"]');
    if(m)m.setAttribute('content',PAL[a][dark?0:1]);
  }
  apply();
  window.applyTheme=apply;
  if(mq){
    var on=function(){if(read().__theme==='auto')apply()};
    if(mq.addEventListener)mq.addEventListener('change',on);else if(mq.addListener)mq.addListener(on);
  }
})();
