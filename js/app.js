(function(){
  var KEY='orcamento_v2';
  var brl=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
  var store={};
  try{store=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){store={}}
  var now=new Date();
  var cur=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
  function $(id){return document.getElementById(id)}
  var remote=null,ready=false,applying=false,lastJson='',pushT=null;
  function snap(){var o={};Object.keys(store).forEach(function(k){if(k.indexOf('__')<0)o[k]=store[k]});return JSON.stringify(o)}
  function setSync(s){var el=$('sync');if(!el)return;el.setAttribute('data-s',s);el.textContent={ok:'Sincronizado',saving:'Salvando…',local:'Salvo só neste aparelho',err:'Sem conexão, tentando de novo'}[s]||''}
  function schedulePush(){
    if(!remote)return;setSync('saving');clearTimeout(pushT);
    pushT=setTimeout(function(){
      remote.set({json:lastJson,t:store.__t}).then(function(){setSync('ok')},function(){setSync('err')});
    },700);
  }
  function save(){
    if(ready&&!applying){var j=snap();if(j!==lastJson){lastJson=j;store.__t=Date.now();schedulePush()}}
    try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){}
  }
  function applyRemote(d){
    var r;try{r=JSON.parse(d.json)}catch(e){return}
    var th=store.__theme;applying=true;
    store=r;if(th)store.__theme=th;store.__t=d.t;lastJson=snap();
    load();applying=false;setSync('ok');
  }
  function initSync(){
    setSync('local');
    if(!window.claude||!window.claude.use)return;
    (async function(){
      try{
        var user=await window.claude.use('user'),db=await window.claude.use('db');
        if(!user||!db)return;
        var id=await user.id();if(!id)return;
        var ref=db.collection('data/users/'+id).doc('orcamento');
        var s=await ref.get(),d=s.exists?(s.data()||{}):null;
        if(d&&d.json){
          var r={};try{r=JSON.parse(d.json)}catch(e){}
          var rn=(d.t||0)>(store.__t||0);
          Object.keys(r).forEach(function(k){if(k.indexOf('__')<0&&(rn||!store[k]))store[k]=r[k]});
          store.__t=Math.max(d.t||0,store.__t||0);
        }
        applying=true;load();applying=false;
        remote=ref;ready=true;lastJson=snap();
        if(!d||!d.json||lastJson!==d.json){store.__t=Date.now();save();schedulePush();setSync('saving')}else{setSync('ok')}
        ref.onSnapshot(function(sn){
          if(!sn.exists||sn.metadata.hasPendingWrites)return;
          var dd=sn.data()||{};
          if(!dd.json||!dd.t||dd.t<=(store.__t||0))return;
          applyRemote(dd);
        });
      }catch(e){setSync('local')}
    })();
  }
  function num(v){var n=parseFloat(v);return isFinite(n)&&n>0?n:0}
  function shift(k,n){var p=k.split('-'),d=new Date(+p[0],+p[1]-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
  function getData(k){
    if(!store[k]){
      var best=null,kk=k;
      for(var i=0;i<24;i++){kk=shift(kk,-1);if(store[kk]&&kk.indexOf('__')<0){best=store[kk];break}}
      store[k]=best?{renda:best.renda,extra:0,fixos:best.fixos,invest:best.invest}:{renda:0,extra:0,fixos:0,invest:0};
    }
    return store[k];
  }
  function daysIn(k){var p=k.split('-');return new Date(+p[0],+p[1],0).getDate()}
  function pct(v,t){return t>0&&v>0?Math.round(v/t*100)+'%':''}
  var todayKey=cur,MN=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  function mk(y,i){return y+'-'+String(i+1).padStart(2,'0')}
  function used(s){return s&&(s.renda||s.extra||s.fixos||s.invest)}
  function renderMonths(){
    var strip=$('mstrip'),sl=strip.scrollLeft,y=+cur.split('-')[0],cm=+cur.split('-')[1];
    $('year').textContent=y;$('next').disabled=y>=+todayKey.split('-')[0];strip.innerHTML='';
    MN.forEach(function(n,i){
      var k=mk(y,i),b=document.createElement('button');
      b.className='m'+(i+1===cm?' on':'')+(used(store[k])?' has':'')+(k===todayKey?' now':'');
      b.textContent=n;
      b.addEventListener('click',function(){cur=k;load()});
      strip.appendChild(b);
    });
    strip.scrollLeft=sl;
  }
  function renderYear(){
    var y=+cur.split('-')[0],box=$('ybars'),vals=[],tot=0,max=1;
    for(var i=0;i<12;i++){
      var k=mk(y,i),s=store[k],v=used(s)?num(s.renda)+num(s.extra)-num(s.fixos)-num(s.invest):null;
      vals.push([k,v]);if(v!==null){tot+=v;if(v>max)max=v}
    }
    $('ytot').textContent='Livre no ano: '+brl.format(tot);
    box.innerHTML='';
    vals.forEach(function(p,i){
      var v=p[1],b=document.createElement('button');
      b.className='yc'+(v!==null?' has':'')+(v!==null&&v<0?' neg':'')+(p[0]===cur?' on':'');
      var h=v===null?0:Math.max(Math.abs(v)/max*100,6);
      b.innerHTML='<div class="yb"><i style="height:'+h+'%"></i></div><span>'+MN[i]+'</span>';
      b.addEventListener('click',function(){cur=p[0];load()});
      box.appendChild(b);
    });
  }

  function renderChips(d){
    var box=$('chips'),ent=num(d.renda)+num(d.extra);
    box.innerHTML='';
    [10,15,20,30].forEach(function(p){
      var c=document.createElement('button');c.className='pill chip';c.textContent=p+'%';
      if(ent>0&&Math.abs(num(d.invest)-Math.round(ent*p)/100)<0.01)c.classList.add('on');
      c.addEventListener('click',function(){
        var e=num(d.renda)+num(d.extra);
        d.invest=Math.round(e*p)/100;$('invest').value=d.invest||'';save();calc();
      });
      box.appendChild(c);
    });
  }

  function calc(){
    var d=getData(cur);
    var ent=num(d.renda)+num(d.extra),fix=num(d.fixos),inv=num(d.invest);
    var livre=ent-fix-inv;
    $('livre').textContent=brl.format(livre);
    $('livre').className='big'+(livre<0?' neg':'');
    var dias=daysIn(cur);
    $('semana').textContent=brl.format(livre>0?livre/(dias/7):0);
    $('dia').textContent=brl.format(livre>0?livre/dias:0);
    $('lEnt').textContent=brl.format(ent);
    $('lFix').textContent=brl.format(fix);
    $('lInv').textContent=brl.format(inv);
    $('lLiv').textContent=brl.format(livre);
    $('pFix').textContent=pct(fix,ent);
    $('pInv').textContent=pct(inv,ent);
    $('pLiv').textContent=livre>0?pct(livre,ent):'';
    $('alert').style.display=livre<0?'block':'none';
    var t=Math.max(ent,fix+inv);
    function w(v){return t>0?(v/t*100)+'%':'0%'}
    $('bFix').style.width=w(fix);$('bInv').style.width=w(inv);$('bFree').style.width=w(Math.max(livre,0));
    renderChips(d);renderMonths();renderYear();
  }

  function load(){
    var d=getData(cur);
    $('sub').textContent=new Date(+cur.split('-')[0],+cur.split('-')[1]-1,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
    renderMonths();
    var st=$('mstrip'),on=st.querySelector('.on');
    if(on)st.scrollLeft=on.offsetLeft-st.clientWidth/2+on.offsetWidth/2;
    $('renda').value=d.renda||'';$('extra').value=d.extra||'';
    $('fixos').value=d.fixos||'';$('invest').value=d.invest||'';
    calc();save();
  }

  ['renda','extra','fixos','invest'].forEach(function(id){
    $(id).addEventListener('input',function(){getData(cur)[id]=num(this.value);save();calc()});
  });
  $('prev').addEventListener('click',function(){cur=shift(cur,-12);load()});
  $('next').addEventListener('click',function(){if(+cur.split('-')[0]>=+todayKey.split('-')[0])return;cur=shift(cur,12);load()});
  $('today').addEventListener('click',function(){cur=todayKey;load()});

  function isDark(){
    var t=document.documentElement.getAttribute('data-theme');
    return t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function label(){$('theme').setAttribute('aria-pressed',String(isDark()))}
  function greet(){
    var h=new Date().getHours();
    var p=h>=5&&h<12?['Bom dia','Manhã']:h>=12&&h<18?['Boa tarde','Tarde']:['Boa noite','Noite'];
    var t=$('gtxt');t.textContent=p[0]+', Enzo';
    $('gsvg').setAttribute('aria-label',p[0]+', Enzo');
    function go(){
      var bb=t.getBBox(),pad=10,x=bb.x-pad,y=bb.y-pad,w=bb.width+pad*2,hh=bb.height+pad*2;
      $('gsvg').setAttribute('viewBox',x+' '+y+' '+w+' '+hh);
      var r=$('gmr');r.setAttribute('x',x);r.setAttribute('y',y);r.setAttribute('width',w);r.setAttribute('height',hh);
      var g=$('greet');g.classList.remove('go');void g.offsetWidth;g.classList.add('go');
    }
    function run(){try{go()}catch(e){}}
    if(document.fonts&&document.fonts.load){document.fonts.load('64px "Homemade Apple"').then(run,run)}else{run()}
    $('gsvg').addEventListener('click',run);
  }
  $('theme').addEventListener('click',function(){
    var t=isDark()?'light':'dark';
    document.documentElement.setAttribute('data-theme',t);
    store.__theme=t;save();label();
  });
  document.documentElement.setAttribute('data-theme',store.__theme||'dark');
  label();load();greet();initSync();
})();
