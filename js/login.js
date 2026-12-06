(function(){
  var KEY='orcamento_v2';
  function $(id){return document.getElementById(id)}
  var root=document.documentElement;

  /* ---------- tema (mesma chave do app) ---------- */
  function readStore(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){return {}}}
  function isDark(){var t=root.getAttribute('data-theme');return t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches}
  function label(){$('theme').setAttribute('aria-pressed',String(isDark()))}
  $('theme').addEventListener('click',function(){
    var t=isDark()?'light':'dark';root.setAttribute('data-theme',t);
    var s=readStore();s.__theme=t;try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}
    label();
  });
  label();

  /* ---------- assinatura animada ---------- */
  (function(){
    var t=$('gtxt');
    function go(){
      var bb=t.getBBox(),pad=10,x=bb.x-pad,y=bb.y-pad,w=bb.width+pad*2,h=bb.height+pad*2;
      $('gsvg').setAttribute('viewBox',x+' '+y+' '+w+' '+h);
      var r=$('gmr');r.setAttribute('x',x);r.setAttribute('y',y);r.setAttribute('width',w);r.setAttribute('height',h);
      var g=$('greet');g.classList.remove('go');void g.offsetWidth;g.classList.add('go');
    }
    function run(){try{go()}catch(e){}}
    if(document.fonts&&document.fonts.load){document.fonts.load('64px "Homemade Apple"').then(run,run)}else{run()}
    $('gsvg').addEventListener('click',run);
  })();

  /* ---------- modos ---------- */
  var MODES={
    signin:{title:'Que bom te ver de novo',desc:'Entre para ver seu orçamento em qualquer aparelho.',btn:'Entrar',pass:'current-password'},
    signup:{title:'Crie sua conta',desc:'Seus números ficam salvos e sincronizados entre celular e computador.',btn:'Criar conta',pass:'new-password'},
    forgot:{title:'Recuperar senha',desc:'Digite seu e-mail e enviaremos um link para criar uma senha nova.',btn:'Enviar link',pass:'current-password'},
    recovery:{title:'Escolha uma nova senha',desc:'Digite a nova senha da sua conta.',btn:'Salvar nova senha',pass:'new-password'}
  };
  var mode='signin',busy=false;
  var cfgOk=!!window.sbConfigured&&!!window.sb;

  function msg(text,kind){
    var m=$('msg');
    if(!text){m.hidden=true;m.textContent='';return}
    m.textContent=text;m.setAttribute('data-k',kind||'err');m.hidden=false;
  }
  function setMode(m,keepMsg){
    mode=m;var c=MODES[m];
    $('title').textContent=c.title;$('desc').textContent=c.desc;$('submit').textContent=c.btn;
    $('fName').hidden=m!=='signup';
    $('fEmail').hidden=m==='recovery';
    $('fPass').hidden=m==='forgot';
    $('passLabel').textContent=m==='recovery'?'Nova senha':'Senha';
    $('pass').setAttribute('autocomplete',c.pass);
    document.querySelector('.auth-links').hidden=m!=='signin';
    $('seg').style.display=(m==='signin'||m==='signup')?'':'none';
    $('back').hidden=!(m==='forgot'||m==='recovery');
    Array.prototype.forEach.call($('seg').children,function(b){
      var on=b.getAttribute('data-m')===m;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));
    });
    if(!keepMsg)msg('');
  }
  Array.prototype.forEach.call($('seg').children,function(b){
    b.addEventListener('click',function(){setMode(b.getAttribute('data-m'))});
  });
  $('forgot').addEventListener('click',function(){setMode('forgot')});
  $('back').addEventListener('click',function(){setMode('signin')});
  $('eye').addEventListener('click',function(){
    var p=$('pass'),show=p.type==='password';
    p.type=show?'text':'password';
    this.setAttribute('aria-pressed',String(show));
    this.setAttribute('aria-label',show?'Ocultar senha':'Mostrar senha');
  });

  /* ---------- helpers ---------- */
  function home(){return new URL('index.html',location.href).href}
  function here(){return new URL('login.html',location.href).href}
  function human(err){
    var m=String((err&&err.message)||'').toLowerCase(),code=(err&&err.code)||'';
    if(m.indexOf('invalid login')>=0||code==='invalid_credentials')return 'E-mail ou senha incorretos.';
    if(m.indexOf('not confirmed')>=0||code==='email_not_confirmed')return 'Confirme seu e-mail antes de entrar. Procure o link na sua caixa de entrada (e no spam).';
    if(m.indexOf('already registered')>=0||code==='user_already_exists')return 'Este e-mail já tem uma conta. Tente entrar.';
    if(m.indexOf('rate limit')>=0||code==='over_email_send_rate_limit'||(err&&err.status===429))return 'Muitas tentativas seguidas. Aguarde um pouco e tente de novo.';
    if(m.indexOf('password')>=0&&(m.indexOf('least')>=0||m.indexOf('short')>=0||code==='weak_password'))return 'A senha precisa ter pelo menos 6 caracteres.';
    if(m.indexOf('same')>=0&&m.indexOf('password')>=0)return 'A nova senha precisa ser diferente da anterior.';
    if(m.indexOf('failed to fetch')>=0||m.indexOf('network')>=0)return 'Sem conexão com o servidor. Verifique sua internet.';
    return 'Algo deu errado. Tente novamente.';
  }
  function validEmail(v){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)}
  function lock(on){busy=on;$('submit').disabled=on;if(on)$('submit').textContent='Aguarde…';else $('submit').textContent=MODES[mode].btn}

  /* ---------- envio ---------- */
  $('form').addEventListener('submit',async function(e){
    e.preventDefault();if(busy||!cfgOk)return;
    var email=$('email').value.trim(),pass=$('pass').value,name=$('name').value.trim();
    msg('');
    if(mode!=='recovery'&&!validEmail(email)){msg('Digite um e-mail válido.');$('email').focus();return}
    if(mode!=='forgot'&&pass.length<6){msg('A senha precisa ter pelo menos 6 caracteres.');$('pass').focus();return}
    lock(true);
    try{
      var r;
      if(mode==='signin'){
        r=await sb.auth.signInWithPassword({email:email,password:pass});
        if(r.error)throw r.error;
        location.replace(home());return;
      }
      if(mode==='signup'){
        r=await sb.auth.signUp({email:email,password:pass,options:{data:{name:name},emailRedirectTo:here()}});
        if(r.error)throw r.error;
        if(r.data&&r.data.user&&r.data.user.identities&&r.data.user.identities.length===0){
          lock(false);setMode('signin');msg('Este e-mail já tem uma conta. Tente entrar.');return;
        }
        if(r.data&&r.data.session){location.replace(home());return}
        lock(false);setMode('signin');
        msg('Conta criada! Enviamos um link de confirmação para '+email+'. Depois de confirmar, é só entrar.','ok');return;
      }
      if(mode==='forgot'){
        r=await sb.auth.resetPasswordForEmail(email,{redirectTo:here()});
        if(r.error)throw r.error;
        lock(false);msg('Se existir uma conta com esse e-mail, o link de recuperação já está a caminho.','ok');return;
      }
      if(mode==='recovery'){
        r=await sb.auth.updateUser({password:pass});
        if(r.error)throw r.error;
        msg('Senha atualizada! Entrando…','ok');
        setTimeout(function(){location.replace(home())},900);return;
      }
    }catch(err){
      lock(false);msg(human(err));
    }
  });

  /* ---------- inicialização ---------- */
  var hash=location.hash||'';
  var recovering=/type=recovery/.test(hash);
  var hm=hash.match(/error_code=([a-z_]+)/);
  if(!cfgOk){
    $('submit').disabled=true;
    msg(window.sbConfigured===false
      ?'Falta configurar o Supabase: preencha a URL e a chave em js/config.js.'
      :'Não foi possível carregar o Supabase. Verifique sua conexão e recarregue a página.');
    return;
  }
  if(hm){
    msg(hm[1]==='otp_expired'?'Esse link expirou ou já foi usado. Peça um novo.':'Não foi possível validar o link. Tente de novo.');
    history.replaceState(null,'',location.pathname+location.search);
  }
  if(recovering)setMode('recovery');

  sb.auth.onAuthStateChange(function(ev){if(ev==='PASSWORD_RECOVERY'){recovering=true;setMode('recovery')}});
  sb.auth.getSession().then(function(r){
    var s=r&&r.data&&r.data.session;
    if(s&&!recovering&&mode!=='recovery')location.replace(home());
  });
})();
