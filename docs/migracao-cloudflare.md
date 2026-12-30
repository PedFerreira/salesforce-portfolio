# Migração para a Cloudflare

> **Atualizado em 29/12/2026:** o site do Estúdio Jéssica Lima saiu deste repositório e foi para o repositório próprio `PedFerreira/estudio-jessica-lima`, com conta Cloudflare em nome dela; os planos dele (Cloudflare, área do cliente, Google Drive) estão lá. Este plano vale para o portfólio, `/barber/` e `/poker/`, que por ora continuam no GitHub Pages.

Plano para tirar o site todo do GitHub Pages: portfólio, `/poker/` e `/barber/`.
O destino é a Cloudflare. Com isso, o repositório pode virar privado.

Data do plano: 22/12/2026.

## 1. Onde estamos e aonde vamos

| | Hoje | Depois da migração |
|---|---|---|
| Hospedagem | GitHub Pages (`pedroferreira.site`) | Cloudflare Workers, só arquivos estáticos |
| Repositório | Público (o GitHub Pages grátis exige) | Privado |
| Deploy | GitHub Actions → Pages | GitHub Actions → `wrangler deploy` |
| Mídia | Toda no repositório | Igual |
| Cabeçalhos de segurança | Impossível no Pages (CSP só por `<meta>`) | Arquivo `_headers` (CSP, HSTS etc.) |

**Já pronto:**
- Cada projeto vive em `projetos/<nome>/` ([padrão](../projetos/README.md)). Nada é lido de serviços externos para montar os sites.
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
| 0 | `montar-site.sh` (**feito**) | – | – |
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
  - `/barber/*`: só recursos do próprio domínio (as fontes são locais).
  - `/poker/*`: mantém a política atual de `lib/csp.ts` (Supabase e Turnstile), agora como cabeçalho de verdade.
- **Cache:**
  - longo para `/poker/_next/*`, que tem nome com hash;
  - moderado para fotos e fontes;
  - curto para HTML e JSON, para conteúdo novo aparecer logo.

## 6. Decisões pendentes

1. **Registrador de `pedroferreira.site`:** onde ele está registrado e se há e-mail nele (para o passo 4 da seção 4).

## Fontes

- Cloudflare, recomendação de Workers para projetos novos: [Migrate from Pages to Workers](https://developers.cloudflare.com/workers/static-assets/migrate-from-pages/) e [compatibility matrix](https://developers.cloudflare.com/workers/static-assets/compatibility-matrix).
- Cloudflare, cobrança e limites dos arquivos estáticos: [Billing and limitations](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Static assets](https://developers.cloudflare.com/workers/static-assets/).
