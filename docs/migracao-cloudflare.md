# Migração para a Cloudflare

> **Atualizado em 29/12/2026:** por ora, migra **só o site da Jéssica**, numa conta Cloudflare em nome dela. O passo a passo está em [cloudflare-conta-cliente.md](cloudflare-conta-cliente.md). O portfólio do Pedro, `/barber/` e `/poker/` continuam no GitHub Pages. O plano abaixo vale para quando eles migrarem.

Plano para tirar o site todo do GitHub Pages: portfólio, `/poker/`, `/barber/` e o site do Estúdio Jéssica Lima.
O destino é a Cloudflare. Com isso, o repositório pode virar privado.
O acesso ao Google Drive da Jéssica fica para a fase 2, a área do cliente. Está **anotado aqui para fazermos mais à frente** (seção 7); o site público não lê nada do Drive.

Data do plano: 22/12/2026.

## 1. Onde estamos e aonde vamos

| | Hoje | Depois da migração |
|---|---|---|
| Hospedagem | GitHub Pages (`pedroferreira.site`) | Cloudflare Workers, só arquivos estáticos |
| Repositório | Público (o GitHub Pages grátis exige) | Privado |
| Deploy | GitHub Actions → Pages | GitHub Actions → `wrangler deploy` |
| Mídia | Toda no repositório; os cases da Jéssica em `projetos/jessica/media/` → `npm run jessica` | Igual |
| Cabeçalhos de segurança | Impossível no Pages (CSP só por `<meta>`) | Arquivo `_headers` (CSP, HSTS etc.) |
| Arquivos dos clientes da Jéssica | – | Fase 2: Google Drive (Workspace) + login |

**Já pronto:**
- Cada projeto vive em `projetos/<nome>/` ([padrão](../projetos/README.md)). Os cases da Jéssica saem de `projetos/jessica/media/` ([LEIA-ME](../projetos/jessica/media/LEIA-ME.md)), sem nenhuma leitura externa.
- O site é montado por `scripts/montar-site.sh`, o mesmo passo hoje e depois da migração.

## 2. Por que Workers e não Pages

A Cloudflare tem dois produtos para sites estáticos.
- **Recomendação da Cloudflare:** hoje ela recomenda **Workers com arquivos estáticos** para projetos novos e concentra as novidades lá. O Pages continua funcionando.
- **Custo:** "Requests to static assets are free and unlimited" (requisições a arquivos estáticos são grátis e sem limite), e guardar os arquivos não custa nada.
- **Limites do plano grátis:**
  - 20.000 arquivos por versão. Hoje montamos 129, mais o export do Planning Poker.
  - 25 MiB por arquivo.
- **Cabeçalhos e redirecionamentos:** `_headers` e `_redirects` são suportados (até 100 regras de cabeçalho e 2.100 redirecionamentos).

Custo previsto: **R$ 0/mês**. O domínio continua sendo pago como hoje.

## 3. Como fica o deploy

```
push na main
  └─ GitHub Actions
       ├─ npm ci && npm run jessica      (gera fotos e dados da Jéssica)
       ├─ build do Planning Poker        (variáveis Supabase/Turnstile, como hoje)
       ├─ bash scripts/montar-site.sh    (_site/)
       └─ wrangler deploy                (Worker "pedroferreira-site", assets = _site/)
```

Configuração mínima do Worker (`wrangler.jsonc`, na raiz), sem código, só arquivos:

```jsonc
{
  "name": "pedroferreira-site",
  "compatibility_date": "2026-12-22",
  "assets": {
    "directory": "./_site",
    "not_found_handling": "404-page"
  }
}
```

**Por que manter o GitHub Actions** em vez do build da própria Cloudflare:
- O build do Poker já depende de variáveis configuradas lá.
- Fica um pipeline só.
- O minuto de build continua de graça: o plano Free do GitHub inclui minutos de Actions para repositórios privados, e o build leva poucos minutos.

**Segredos novos no GitHub:**
- `CLOUDFLARE_API_TOKEN`, com permissão só de "Workers Scripts: Edit" na conta;
- `CLOUDFLARE_ACCOUNT_ID`.

## 4. Passo a passo

| # | Etapa | Quem | Volta atrás? |
|---|---|---|---|
| 0 | Estrutura de conteúdo da Jéssica + `montar-site.sh` (**feito**) | – | – |
| 1 | Criar conta Cloudflare; gerar o token de API | Pedro | – |
| 2 | Adicionar `wrangler.jsonc`, `_headers`, `404.html` da raiz e o job de deploy na Cloudflare, **sem desligar o GitHub Pages** | Claude | Sim |
| 3 | Testar no endereço provisório `*.workers.dev` (abaixo) | Claude + Pedro | Sim |
| 4 | Levar o DNS de `pedroferreira.site` para a Cloudflare (abaixo) | Pedro | Sim |
| 5 | Ligar o domínio ao Worker (Custom Domain) e conferir HTTPS | Pedro + Claude | Sim: tirar o domínio do Worker e voltar os registros do GitHub |
| 6 | Desligar o GitHub Pages, apagar o workflow antigo e o `CNAME` | Claude | Sim |
| 7 | Deixar o repositório privado | Pedro | Sim |

**O que testar na etapa 3:**
- todas as páginas;
- `/poker/` (login e sala);
- `/jessica/`: galeria, transição match cut e carrossel;
- página 404;
- cabeçalhos de resposta;
- nota A em [securityheaders.com](https://securityheaders.com).

**Cuidados no DNS (etapa 4):**
- Antes de trocar os nameservers no registrador, conferir se a Cloudflare importou **todos** os registros atuais. O principal é o e-mail (MX, SPF, DKIM).
- Baixar o TTL um dia antes ajuda a voltar rápido, se precisar.

**Repositório privado (etapa 7):** tudo o que já foi publicado continua em cópias e caches (forks, arquivo da web). Tornar privado protege daqui para frente, não apaga o passado. Pela checagem que fiz, o repositório não tem segredos versionados; existe só o `projetos/poker/.env.example`.

## 5. Cabeçalhos de segurança (`_headers`)

Entram na etapa 2, ajustados por caminho:
- **Para todo o site:**
  - `Strict-Transport-Security`;
  - `X-Content-Type-Options: nosniff`;
  - `Referrer-Policy: strict-origin-when-cross-origin`;
  - `Permissions-Policy`, fechando câmera, microfone e localização;
  - `frame-ancestors 'none'`.
- **CSP por site:**
  - `/jessica/*` e `/barber/*`: só recursos do próprio domínio (as fontes são locais).
  - `/poker/*`: mantém a política atual de `lib/csp.ts` (Supabase e Turnstile), agora como cabeçalho de verdade.
- **Cache:**
  - longo para `/poker/_next/*`, que tem nome com hash;
  - moderado para fotos e fontes;
  - curto para HTML e JSON, para conteúdo novo aparecer logo.

## 6. Site da Jéssica no domínio dela

Como ela contratou o Google Workspace, ela já tem (ou vai ter) um domínio próprio. Proposta:
- **Um segundo Worker**, `estudio-jessica-lima`, publica só a pasta do site dela (montada a partir de `projetos/jessica/`), no domínio dela.
- **Mesmo repositório e mesmo pipeline.** Um `npm run jessica` alimenta os dois.
- **`pedroferreira.site/jessica/`:**
  - (a) vira um redirecionamento 301 para o domínio dela; ou
  - (b) continua como vitrine no portfólio, com `noindex` e link canônico apontando para o domínio dela, para não competir no Google.
- **DNS do domínio dela:** se for para a Cloudflare, copiar antes os registros do Workspace, senão o e-mail dela para.
  - MX do Google;
  - SPF (`include:_spf.google.com`);
  - DKIM, gerado no Admin Console;
  - DMARC;
  - TXT de verificação.

## 7. Google Drive para a área do cliente (fase 2: PENDENTE, para mais à frente)

**Objetivo agora:** provar que um programa nosso lê e baixa arquivos de uma pasta de cliente no Drive da Jéssica, sem usar a senha dela. O teste já está pronto em `projetos/jessica/scripts/drive-teste.mjs`. Ele usa o mesmo caminho que o futuro Worker de download vai usar:

```
conta de serviço → token OAuth (JWT) → Drive API v3, somente leitura
```

**Configuração (com a Jéssica ou quem administra o Workspace dela):**
1. **Drive compartilhado:** no Google Drive, criar o drive compartilhado **"Entregas de clientes"**, com uma pasta por cliente. Drive compartilhado em vez do "Meu Drive" dela: os arquivos pertencem à empresa, não à conta pessoal, e o acesso é dado ao drive inteiro de uma vez.
2. **Projeto e API:** em console.cloud.google.com, criar um projeto (ex.: `jessica-site`) dentro da organização do Workspace e ativar a **Google Drive API**.
3. **Conta de serviço:** criar uma conta de serviço (ex.: `site-downloads`), sem nenhum papel no projeto.
4. **Chave:** gerar uma chave JSON e guardar **fora do repositório**.
   - Organizações novas do Google Cloud costumam vir com a política que **bloqueia criar chaves** (`iam.disableServiceAccountKeyCreation`). Se aparecer esse erro, o administrador libera a exceção **só nesse projeto**.
   - Os fluxos sem chave (federação de identidade) não funcionam de forma simples a partir de um Worker da Cloudflare.
5. **Acesso ao drive:** adicionar o e-mail da conta de serviço como membro do drive compartilhado, com o papel **Leitor**.
   - Não precisa de "delegação em todo o domínio": a conta só enxerga o que foi compartilhado com ela.
   - Confirmar que o drive permite download por leitores.
6. **Rodar o teste**, com o ID da pasta de um cliente de teste (o trecho final do link da pasta):
   ```
   GOOGLE_SA_KEY=C:/Users/<voce>/chaves/jessica-drive.json npm run drive:teste -- <id-da-pasta> --baixar
   ```
   Ele lista a pasta e as subpastas e baixa o primeiro arquivo para `_drive-teste/`, que é ignorado pelo git.

**Pontos técnicos já tratados no script:**
- Toda chamada a drive compartilhado precisa de `supportsAllDrives=true`; sem isso a API responde 404.
- O download usa `files.get` com `alt=media`.
- Documentos Google (Docs, Planilhas) precisariam de `files.export`. Para entrega final, o ideal é que tudo esteja em PDF, ZIP, PNG ou SVG.

**Depois do teste: como a área do cliente usa isso**
1. O cliente entra no site (login, fase 2).
2. Ele pede um arquivo.
3. Um Worker confere se aquele cliente pode acessar aquela pasta.
4. O Worker busca o arquivo no Drive com a conta de serviço e repassa o conteúdo ao navegador.

O que isso garante:
- o cliente nunca vê o link do Drive nem a chave;
- a Jéssica continua organizando tudo no Drive;
- tirar o acesso de um cliente é imediato.

A chave fica como segredo do Worker (`wrangler secret put`), nunca no código. A decisão do sistema de login (Supabase ou outro) continua em [projetos/jessica/docs/arquitetura-portfolio.md](../projetos/jessica/docs/arquitetura-portfolio.md).

## 8. Decisões pendentes

1. **Site da Jéssica:** qual domínio ela vai usar, e quem é o registrador.
2. **Destino de `/jessica/`:** em `pedroferreira.site`, vira redirecionamento (a) ou vitrine com `noindex` (b)?
3. **Admin do Workspace:** quem administra o Google Workspace dela (para os passos 2 a 5 da seção 7).
4. **Registrador de `pedroferreira.site`:** onde ele está registrado e se há e-mail nele (para o passo 4 da seção 4).

## Fontes

- Cloudflare, recomendação de Workers para projetos novos: [Migrate from Pages to Workers](https://developers.cloudflare.com/workers/static-assets/migrate-from-pages/) e [compatibility matrix](https://developers.cloudflare.com/workers/static-assets/compatibility-matrix).
- Cloudflare, cobrança e limites dos arquivos estáticos: [Billing and limitations](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Static assets](https://developers.cloudflare.com/workers/static-assets/).
- Google, drives compartilhados na API: [Manage shared drives](https://developers.google.com/workspace/drive/api/guides/manage-shareddrives).
