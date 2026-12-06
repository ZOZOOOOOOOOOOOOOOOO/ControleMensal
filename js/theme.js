// Aplica tema (claro/escuro/automático) e cor de destaque antes da tela ser pintada.
// Usado por index.html e login.html. Preferências ficam em localStorage (orcamento_v2).
(function(){
  var KEY='orcamento_v2';
  // [cor da barra de status no escuro, no claro]
  var PAL={verde:['#0a190c','#e6f1da'],azul:['#0a0f1a','#d6e1f0'],roxo:['#110a1a','#e4d6f0'],rosa:['#1a0a10','#f0d6e0'],
           laranja:['#1a0f0a','#f0e2d6'],turquesa:['#0a161a','#d6eff0'],grafite:['#111112','#e2e2e4']};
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
