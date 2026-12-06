// Cria o cliente Supabase compartilhado (window.sb) para login.html e index.html
(function(){
  var c=window.SUPABASE_CONFIG||{};
  window.sbConfigured=!!(c.url&&c.anonKey&&c.url.indexOf('SEU-PROJETO')<0&&c.anonKey.indexOf('SUA_CHAVE')<0);
  if(!window.sbConfigured||!window.supabase||!window.supabase.createClient)return;
  window.sb=window.supabase.createClient(c.url,c.anonKey,{
    auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}
  });
})();
