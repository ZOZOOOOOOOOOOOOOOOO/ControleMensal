# Meu Orçamento

Site estático (HTML + CSS + JS), sem build e sem servidor próprio.
Login e sincronização entre aparelhos via **Supabase**.

## 1. Criar o projeto no Supabase

1. Crie um projeto em https://supabase.com.
2. Abra **SQL Editor → New query**, cole o conteúdo de `supabase/schema.sql` e clique em **Run**.
   (cria a tabela `orcamento`, as regras de segurança por usuário e ativa o tempo real)
3. Em **Project Settings → API**, copie a **Project URL** e a chave **anon / publishable**.
4. Cole os dois valores em `js/config.js`.
   A chave `anon` é pública por design; quem protege os dados é o RLS criado no passo 2.
   **Nunca** coloque a `service_role` aqui.

## 2. Configurar o login (Authentication)

- **Authentication → Providers → Email**: deixe habilitado.
  - Para uso pessoal, você pode desligar **Confirm email** e entrar direto após criar a conta.
  - Se deixar ligado, o link de confirmação leva de volta para `login.html`.
- **Authentication → URL Configuration**:
  - **Site URL**: o endereço publicado do site (ex.: `https://seu-site.vercel.app`).
  - **Redirect URLs**: adicione `https://seu-site.vercel.app/login.html`
    (e `http://localhost:5500/login.html` se testar localmente).
  - Sem isso, os links de confirmação e de "Esqueci minha senha" não voltam para o site.

## 3. Publicar

Arraste esta pasta (com `index.html` na raiz) para a Vercel, Netlify ou Cloudflare Pages.
Framework "Other", sem comando de build, diretório de saída = raiz.

Para testar local: `npx serve .` (ou a extensão Live Server do VS Code).
Não abra os arquivos direto com `file://`, o login não funciona assim.

## Como funciona

- `login.html`: entrar, criar conta, recuperar senha.
- `index.html`: exige login; sem sessão, redireciona para `login.html`.
- Os dados continuam salvos no navegador e são enviados ao Supabase a cada edição.
  Mudanças feitas em outro aparelho aparecem na hora (Realtime).
- Os dados que já estavam salvos neste navegador são enviados para a conta no primeiro login.
- Ao sair, os dados locais são apagados do aparelho (o tema é mantido), para que outra pessoa
  que entre no mesmo navegador não veja os seus números.

## Instalar como app (PWA)

O site já é instalável: tem ícone (`icons/`), `manifest.webmanifest` e `sw.js`.

- **Chrome / Edge (computador)**: aparece o ícone de instalar na barra de endereço, à direita.
  O botão "Instalar app" também surge no rodapé do site.
- **Android (Chrome)**: menu ⋮ → "Instalar app".
- **iPhone (Safari)**: Compartilhar → "Adicionar à Tela de Início".
- Só funciona em **HTTPS** (Vercel/Netlify/Cloudflare já são) ou em `localhost`.
- Para forçar a atualização do cache depois de mudanças grandes, troque `orcamento-shell-v2` em `sw.js`.

## Segurança e aviso de "site perigoso"

- Cabeçalhos de segurança já incluídos: `vercel.json` (Vercel) e `_headers` (Netlify / Cloudflare Pages).
  Eles trazem CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy e Permissions-Policy.
- As páginas também têm CSP por `<meta>` (vale em qualquer hospedagem) e `noindex`.
- Não há scripts embutidos nas páginas; só carregam `js/*` do próprio site e a biblioteca do Supabase (jsDelivr, versão fixa).
- Se aparecer o aviso vermelho do Chrome ("Site perigoso" / "Deceptive site"), peça a revisão:
  1. https://safebrowsing.google.com/safebrowsing/report_error/ → informe o endereço do site.
  2. Se tiver domínio próprio, cadastre-o no Google Search Console → **Segurança e ações manuais → Problemas de segurança** → **Solicitar revisão**.
  3. Domínio próprio (ex.: `.com.br`) em vez de `*.vercel.app` / `*.netlify.app` reduz muito esse tipo de alarme falso em páginas de login.

## Ícone, tema e cores

- **Ícone** (`favicon.svg`, `icons/*`): fundo preto com um anel nas cores do app (fixos, investimento e livre).
  Para refazer os PNGs, edite o SVG e exporte nos tamanhos 32, 48, 180 (apple-touch-icon), 192 e 512.
  Depois de trocar o ícone, troque `?v=2` por `?v=3` nos links do `<head>` e no `manifest.webmanifest` e aumente `CACHE` em `sw.js`.
  O app procura versão nova sozinho ao abrir e recarrega.
  No iPhone o ícone da tela de início só atualiza removendo o atalho e adicionando de novo.
- A tela de **login é sempre preta**; o tema e a cor só valem depois de entrar.
- **Configurações** (engrenagem no topo): tema Claro / Escuro / Auto e cor Verde, Grafite, Areia, Terracota, Marinho ou Oliva.
  A escolha fica salva no aparelho (`localStorage`, chaves `__theme` e `__accent`) e é aplicada por `js/theme.js` antes da tela aparecer.
- Para criar uma cor nova: copie um bloco `:root[data-accent="nome"][data-theme="dark"]` e o `light` correspondente em `css/style.css`,
  um botão `.sw[data-a="nome"]` em `index.html` (mais a cor da amostra em `.sw[data-a=...]`) e o par de cores em `PAL` dentro de `js/theme.js`.
