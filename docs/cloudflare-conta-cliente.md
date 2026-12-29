# Cloudflare na conta do cliente: passo a passo

Guia reaproveitável para publicar o site de um cliente na Cloudflare, **com a conta em nome do cliente** e o Pedro como membro. Primeiro uso: Estúdio Jéssica Lima (dezembro de 2026).

**Por que a conta é do cliente:**
- **Domínio e cobrança:** ficam no nome dele.
- **Se a parceria acabar:** basta remover o Pedro. Não há senha para devolver nem conta para transferir.
- **Senha:** ninguém usa a senha de ninguém. Cada pessoa entra com o próprio login e duas etapas.

## Antes de começar (5 minutos)

- [ ] **E-mail da conta:** um e-mail **do domínio do cliente** no Google Workspace (ex.: `contato@` ou `site@`), não um Gmail pessoal. Se a pessoa sair, a empresa continua dona da conta.
- [ ] **Aplicativo autenticador** no celular do cliente (Google Authenticator, Microsoft Authenticator ou 1Password).
- [ ] **Registrador do domínio:** saber onde o domínio foi comprado (Registro.br, Hostinger, GoDaddy…) e ter o login de lá.
- [ ] **Registros atuais:** um print ou exportação de todos os registros DNS do domínio. O principal é o e-mail: MX, SPF, DKIM, DMARC e TXT de verificação do Google.

## Parte 1: o cliente cria a conta (com o Pedro do lado)

1. Em **dash.cloudflare.com/sign-up**, criar a conta com o e-mail da empresa e uma senha longa, guardada no gerenciador de senhas do cliente.
2. Confirmar o e-mail.
3. **Ativar as duas etapas:** *My Profile → Authentication → Two-Factor Authentication*, com o aplicativo autenticador.
   - **Guardar os códigos de recuperação** fora do computador: impressos ou no gerenciador de senhas.
   - Sem eles, perder o celular é perder a conta.
4. **Renomear a conta** para o nome da empresa: *Manage Account → Configurations*.
5. **Plano: Free.** Não cadastrar cartão agora. O pago (Workers Paid, US$ 5/mês) só entra quando houver área do cliente. O cartão será o da empresa.

## Parte 2: o cliente convida o Pedro

1. O Pedro cria **a própria** conta Cloudflare, com o e-mail dele e as duas etapas ativas.
2. O cliente vai em *Manage Account → Members → Invite* e convida o e-mail do Pedro com o papel **Administrator**.
   - O papel *Super Administrator* fica só com o cliente. Ele é o único que mexe em cobrança e em membros.
3. O Pedro aceita o convite pelo e-mail. A conta do cliente aparece na lista de contas dele.

A partir daqui, o Pedro faz o resto com o login dele. O cliente só volta para o DNS (Parte 4) e para o cartão, no futuro.

## Parte 3: token para a publicação automática (Pedro)

O site é publicado pelo GitHub Actions. Ele precisa de um token **da conta do cliente**, com o mínimo de permissão.

1. Criar o token em *Manage Account → Account API Tokens → Create Token*. Tokens da conta continuam valendo se o Pedro sair, e podem ser revogados pelo cliente.
2. Permissões:
   - **Account → Workers Scripts → Edit**: publicar o site.
   - **Zone → Workers Routes → Edit**, só na zona do domínio do cliente: ligar o domínio.
   - (Depois, para a área do cliente: **D1 → Edit**.)
3. Restringir à conta do cliente. Opcional: validade de 1 ano, com lembrete para renovar.
4. No GitHub, guardar como **segredos do repositório** (*Settings → Secrets and variables → Actions*):
   - `CF_JESSICA_API_TOKEN` (nome por cliente, para não misturar com outros projetos);
   - `CF_JESSICA_ACCOUNT_ID`, que aparece na página inicial da conta, à direita.
5. O token **nunca** vai para o código, e-mail ou WhatsApp. Ele é copiado da Cloudflare direto para o GitHub.

## Parte 4: domínio do cliente

1. **Adicionar o domínio:** *Add a domain* → digitar o domínio → plano **Free**. A Cloudflare importa os registros DNS que conseguir.
2. **Conferir os registros, linha a linha, contra o print da lista inicial.** Esse é o passo que mais quebra e-mail.
   - Registros do **e-mail**, que são obrigatórios:
     - `MX` do Google: `smtp.google.com` ou os 5 antigos `aspmx…`;
     - `TXT` do SPF: `v=spf1 include:_spf.google.com ~all`;
     - `TXT` do DKIM: `google._domainkey`;
     - `TXT` do DMARC: `_dmarc`;
     - TXT de verificação do Google.
   - **Proxy (nuvem laranja):** registros de e-mail ficam com a nuvem **cinza** (*DNS only*). MX e TXT já são assim.
   - **Registros do site antigo:** se o domínio apontava para outra hospedagem, os registros `A` e `CNAME` do site serão trocados na Parte 6.
3. **Trocar os nameservers no registrador:** a Cloudflare mostra dois, como `xxx.ns.cloudflare.com`.
   - No **Registro.br**: *Domínio → Alterar servidores DNS*.
   - A ativação leva de minutos a 24 horas, e a Cloudflare manda e-mail quando terminar.
   - **No registrador, o DNSSEC precisa estar desligado** antes da troca. Depois, ele pode ser religado pela Cloudflare.
4. **Testar o e-mail:** enviar e receber uma mensagem no Workspace do cliente logo após a ativação.

## Parte 5: segurança da zona (Pedro, 5 minutos)

Na zona do domínio:
- **SSL/TLS → Overview:** modo **Full (strict)**.
- **SSL/TLS → Edge Certificates:**
  - **Always Use HTTPS**: ligado;
  - **Minimum TLS**: 1.2;
  - **Automatic HTTPS Rewrites**: ligado.
- **HSTS:** só depois que tudo estiver estável no domínio, começando com validade curta.
- **Security → Bots:** *Bot Fight Mode* ligado.
- **Notificações** em *Manage Account → Notifications*: avisar o e-mail do cliente e o do Pedro em caso de ataque (DDoS), certificado expirando ou uso alto.

## Parte 6: publicar o site (Pedro, pelo repositório)

1. **No repositório:**
   - um `wrangler.jsonc` próprio do cliente (ex.: `projetos/jessica/wrangler.jsonc`), com um Worker só de arquivos estáticos;
   - um job no GitHub Actions que monta só a pasta desse site e roda `wrangler deploy` com os segredos da Parte 3.
2. **Primeiro deploy** no endereço provisório `<worker>.<conta>.workers.dev`.
   - **Testar:** todas as páginas, a página 404, os cabeçalhos de segurança e o celular.
3. **Ligar o domínio:** *Workers → o Worker → Settings → Domains & Routes → Add Custom Domain* (o domínio puro e o `www`). A Cloudflare cria o registro e o certificado sozinha.
4. **Domínio antigo, se existir:** redirecionar com 301 para o novo.

## Parte 7: entrega e manutenção

- **Para o cliente, guardar:**
  - o e-mail da conta;
  - onde estão a senha e os códigos de recuperação;
  - a lista de membros e o que cada um faz.
- **Revisar a cada 6 meses:**
  - membros da conta;
  - tokens ativos, com a validade;
  - notificações.
- **Se a parceria terminar:**
  - o cliente remove o Pedro em *Members*;
  - revoga o token em *Account API Tokens*;
  - apaga os segredos do GitHub.
- **Custo:**
  - **R$ 0** só com o site estático;
  - **US$ 5/mês** quando entrar código no servidor (área do cliente);
  - o domínio continua pago no registrador.

## Específico da Jéssica

- **Escopo desta migração:** só o site dela. O portfólio do Pedro, `/barber/` e `/poker/` continuam no GitHub Pages.
- **`pedroferreira.site/jessica/`:**
  - (a) vira redirecionamento 301 para o domínio dela; ou
  - (b) continua como vitrine, com `noindex` e link canônico para o domínio dela.
- **Domínio:** `estudiojessicalima.com.br`, comprado na **Hostinger**.
- **E-mail:** é Google Workspace, então os registros da Parte 4.2 são obrigatórios.
- **Antes da Parte 4, na Hostinger (hPanel → Domínios → estudiojessicalima.com.br):**
  - em **DNS / Nameservers → Gerenciar registros DNS**, copiar ou printar todos os registros atuais (MX, TXT, CNAME, A);
  - se houver **DNSSEC** ligado, desligar.
- **Troca, na Parte 4.3:** em **DNS / Nameservers → Alterar nameservers → Usar nameservers personalizados**, colar os dois da Cloudflare.
  - O `.com.br` é registrado no Registro.br pela Hostinger. A troca feita no hPanel é repassada para lá, e o Registro.br pode levar algumas horas para publicar.
- **Depois da troca:** a hospedagem da Hostinger (se houver plano ativo) deixa de receber o tráfego do domínio. Só o registro do domínio continua lá, e precisa ser renovado em dia.
