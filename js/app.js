(function(){
  var KEY='orcamento_v2';
  var brl=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
  var store={};
  try{store=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){store={}}
  var now=new Date();
  var cur=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
  function $(id){return document.getElementById(id)}
  var remote=null,ready=false,applying=false,lastJson='',pushT=null,uid=null,chan=null,initT=null;
  function snap(){var o={};Object.keys(store).forEach(function(k){if(k.indexOf('__')<0)o[k]=store[k]});return JSON.stringify(o)}
  function setSync(s,detail){var el=$('sync');if(!el)return;el.setAttribute('data-s',s);el.title=detail||'';el.textContent=s==='err'&&detail?('Falha ao sincronizar: '+detail):({ok:'Sincronizado',saving:'Salvando…',local:'Salvo só neste aparelho',err:'Sem conexão, tentando de novo'}[s]||'')}
  var failN=0;
  function explain(e){
    var m=String((e&&e.message)||e||'').toLowerCase(),c=String((e&&e.code)||''),st=e&&e.status;
    if(m.indexOf('failed to fetch')>=0||m.indexOf('networkerror')>=0||m.indexOf('load failed')>=0||m.indexOf('network request')>=0)return '';
    if(c==='PGRST205'||c==='42P01'||m.indexOf('schema cache')>=0||m.indexOf('does not exist')>=0)return 'tabela "orcamento" não encontrada no Supabase';
    if(c==='42501'||st===401||st===403||m.indexOf('row-level security')>=0||m.indexOf('permission denied')>=0)return 'sem permissão (RLS)';
    if(m.indexOf('jwt')>=0)return 'sessão inválida, saia e entre de novo';
    if(m.indexOf('api key')>=0||m.indexOf('apikey')>=0)return 'chave do Supabase inválida';
    return (e&&e.message)?String(e.message).slice(0,80):'erro desconhecido';
  }
  function failDelay(){failN++;return Math.min(5000*failN,60000)}
  function schedulePush(){
    if(!remote)return;setSync('saving');clearTimeout(pushT);
    pushT=setTimeout(function(){
      remote.set({json:lastJson,t:store.__t}).then(function(){failN=0;setSync('ok')},function(e){
        console.error('[sync] falha ao salvar:',e);
        setSync('err',explain(e));clearTimeout(pushT);pushT=setTimeout(schedulePush,failDelay());
      });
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
  function fetchRemote(){
    return sb.from('orcamento').select('json,t').eq('user_id',uid).maybeSingle().then(function(r){
      if(r.error)throw r.error;return r.data;
    });
  }
  function pull(){
    if(!remote)return;
    fetchRemote().then(function(d){if(d&&d.json&&d.t>(store.__t||0))applyRemote(d)},function(){});
  }
  function initSync(session){
    setSync('local');
    if(!window.sb||!session)return;
    uid=session.user.id;
    (async function(){
      try{
        var d=await fetchRemote();failN=0;
        if(d&&d.json){
          var r={};try{r=JSON.parse(d.json)}catch(e){}
          var rn=(d.t||0)>(store.__t||0);
          Object.keys(r).forEach(function(k){if(k.indexOf('__')<0&&(rn||!store[k]))store[k]=r[k]});
          store.__t=Math.max(d.t||0,store.__t||0);
        }
        applying=true;load();applying=false;
        remote={set:function(o){
          return sb.from('orcamento').upsert({user_id:uid,json:o.json,t:o.t}).then(function(r){if(r.error)throw r.error});
        }};
        ready=true;lastJson=snap();
        if(!d||!d.json||lastJson!==d.json){store.__t=Date.now();save();schedulePush();setSync('saving')}else{setSync('ok')}
        chan=sb.channel('orcamento-'+uid).on('postgres_changes',
          {event:'*',schema:'public',table:'orcamento',filter:'user_id=eq.'+uid},
          function(p){
            var dd=p&&p.new;
            if(!dd||!dd.json||!dd.t||dd.t<=(store.__t||0))return;
            applyRemote(dd);
          }).subscribe();
        document.addEventListener('visibilitychange',function(){if(!document.hidden)pull()});
        window.addEventListener('online',pull);
      }catch(e){
        console.error('[sync] falha ao carregar:',e);
        setSync('err',explain(e));clearTimeout(initT);initT=setTimeout(function(){initSync(session)},failDelay());
      }
    })();
  }
  function wipe(){
    var th=store.__theme;
    try{localStorage.setItem(KEY,JSON.stringify(th?{__theme:th}:{}))}catch(e){}
  }
  function logout(){
    clearTimeout(pushT);clearTimeout(initT);
    var flush=(remote&&ready&&lastJson)?remote.set({json:lastJson,t:store.__t}).catch(function(){}):Promise.resolve();
    return flush.then(function(){
      wipe();
      return sb.auth.signOut().catch(function(){});
    }).then(function(){location.replace('login.html')});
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
  function greet(name){
    var h=new Date().getHours();
    var p=h>=5&&h<12?['Bom dia','Manhã']:h>=12&&h<18?['Boa tarde','Tarde']:['Boa noite','Noite'];
    var t=$('gtxt'),full=p[0]+(name?', '+name:'');t.textContent=full;
    $('greet').setAttribute('aria-label',full+'. Toque para alterar seu nome');
    function go(){
      var bb=t.getBBox(),pad=10,x=bb.x-pad,y=bb.y-pad,w=bb.width+pad*2,hh=bb.height+pad*2;
      $('gsvg').setAttribute('viewBox',x+' '+y+' '+w+' '+hh);
      var r=$('gmr');r.setAttribute('x',x);r.setAttribute('y',y);r.setAttribute('width',w);r.setAttribute('height',hh);
      var g=$('greet');g.classList.remove('go');void g.offsetWidth;g.classList.add('go');
    }
    function run(){try{go()}catch(e){}}
    if(document.fonts&&document.fonts.load){document.fonts.load('64px "Homemade Apple"').then(run,run)}else{run()}
  }
  $('theme').addEventListener('click',function(){
    var t=isDark()?'light':'dark';
    document.documentElement.setAttribute('data-theme',t);
    store.__theme=t;save();label();
  });
  document.documentElement.setAttribute('data-theme',store.__theme||'dark');
  label();load();

  /* ---------- alterar nome (clique na saudação) ---------- */
  var userName='';
  function nameMsg(t){var m=$('nameMsg');m.textContent=t||'';m.hidden=!t}
  function openName(){
    if(!userName&&!$('greet').getAttribute('data-ready'))return;
    $('nameInput').value=userName;nameMsg('');$('nameModal').hidden=false;
    setTimeout(function(){var i=$('nameInput');i.focus();i.select()},30);
  }
  function closeName(){$('nameModal').hidden=true;$('greet').focus()}
  function saveName(){
    var v=$('nameInput').value.replace(/[\u0000-\u001f\u007f]/g,'').replace(/\s+/g,' ').trim().slice(0,40);
    if(!v){nameMsg('Digite um nome.');return}
    if(v===userName){closeName();return}
    var b=$('nameSave');b.disabled=true;nameMsg('');
    sb.auth.updateUser({data:{name:v}}).then(function(r){
      b.disabled=false;
      if(r.error){nameMsg('Não foi possível salvar. Verifique a conexão e tente de novo.');return}
      userName=v;closeName();greet(userName);
    },function(){b.disabled=false;nameMsg('Não foi possível salvar. Verifique a conexão e tente de novo.')});
  }
  $('greet').addEventListener('click',openName);
  $('greet').addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();openName()}});
  $('nameSave').addEventListener('click',saveName);
  $('nameCancel').addEventListener('click',closeName);
  $('nameBack').addEventListener('click',closeName);
  $('nameInput').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();saveName()}});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!$('nameModal').hidden)closeName()});

  /* ---------- login (Supabase) ---------- */
  $('logout').addEventListener('click',function(){logout()});
  function toLogin(){location.replace('login.html')}
  if(!window.sb){toLogin();return}
  sb.auth.onAuthStateChange(function(ev){if(ev==='SIGNED_OUT'){wipe();toLogin()}});
  sb.auth.getSession().then(function(r){
    var s=r&&r.data&&r.data.session;
    if(!s){toLogin();return}
    document.documentElement.classList.remove('auth-pending');
    var u=s.user,md=u.user_metadata||{};
    var nm=String(md.name||md.full_name||(u.email||'').split('@')[0]||'').trim();
    nm=nm?nm.charAt(0).toUpperCase()+nm.slice(1):'';
    $('logout').title=u.email?('Sair ('+u.email+')'):'Sair';
    userName=nm;$('greet').setAttribute('data-ready','1');greet(nm);initSync(s);
  },toLogin);
})();
