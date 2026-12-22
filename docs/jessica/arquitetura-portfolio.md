# Estúdio Jéssica Lima: arquitetura do portfólio e da área do cliente

Plano para o site ler os projetos de uma estrutura de pastas, publicar um cliente novo sem mexer em código e, numa segunda fase, entregar arquivos comprados numa área privada. Preços conferidos em dezembro de 2026. Conferir de novo antes de contratar.

## 1. Onde estamos

O site em `/jessica` já funciona com dados. As páginas `portfolio.html` e `galeria.html?p=<projeto>` são modelos únicos e leem tudo de `jessica/projetos/projetos.json`:

```
jessica/projetos/
  projetos.json            <- ficha de todos os projetos (gerada, no futuro)
  passos/
    capa.webp, capa-540.webp   <- foto principal do card
    destaque.webp              <- hover do card = topo da galeria
    galeria/01.webp ... 06.webp
```

Hoje esse JSON e as imagens foram montados à mão, com recortes provisórios. O plano abaixo troca essa montagem manual por um processo automático, sem alterar as páginas: elas continuam lendo o mesmo formato.

## 2. A pasta-padrão de cada cliente

É o único "formulário" que a Jéssica precisa conhecer. Ela duplica uma pasta-modelo, troca os arquivos e marca a pasta para publicar.

```
Clientes/
  _MODELO (duplicar)/
  passos-arquitetura/
    ficha.txt                <- dados curtos (abaixo)
    historia.txt             <- texto de apresentação (1 a 3 parágrafos)
    capa.jpg                 <- foto principal do card
    destaque.jpg             <- foto do hover e do topo da galeria (sempre horizontal, 2:1)
    depoimento.txt           <- depoimento do cliente (texto, nome e papel)
    logo.png
    galeria/                 <- fotos PÚBLICAS do portfólio (qualquer nome, ordem alfabética)
    entrega-privada/         <- arquivos do CLIENTE (fase 2, nunca publicados)
      logos/ fontes/ mockups/ paleta.pdf ...
```

`ficha.txt`, uma informação por linha, sem precisar de nenhum programa:

```
nome: Passos Arquitetura
tag: Identidade visual · Arquitetura
resumo: Uma marca tão atemporal quanto os espaços que o estúdio projeta.
entregas: Símbolo, Identidade visual, Papelaria, Sinalização
ordem: 1
publicar: sim
```

Regras simples:
- Sem `publicar: sim`, o cliente não aparece no site. Isso permite preparar a pasta com calma.
- Sem `destaque.jpg`, o site usa a primeira foto horizontal da `galeria/`. O destaque precisa ser horizontal: ele vira o topo da galeria, e o processo de publicação corta para 2:1 se vier em outro formato.
- Sem `depoimento.txt`, a galeria fica sem a seção de depoimento.
- Fotos podem ir no tamanho original: o processo de publicação reduz, converte e tira os dados de localização das fotos.

## 3. Opções de stack comparadas

Notas de 1 (pior) a 5 (melhor).

| Opção | Como a Jéssica alimenta | Segurança | Manutenção | Escalabilidade | Custo |
|---|---|---|---|---|---|
| **A. Google Drive como fonte + publicação automática para Cloudflare** | Continua no Drive, como hoje | 4 | 4 | 4 | 5: US$ 0/mês até ~10 GB de imagens |
| **B. Cloudflare R2 como fonte** (envio por app tipo Cyberduck ou painel próprio) | App novo de upload ou painel a construir | 5 | 3 | 5 | 5: igual a A |
| **C. CMS headless** (Sanity, Decap/Sveltia) | Painel web com formulários | 4 | 3 | 4 | 4: grátis no início; Sanity cobra por usuário em planos pagos |
| **D. Supabase para tudo** (Storage + banco + login) | Painel a construir ou o painel do Supabase | 4 | 4 | 4 | 3: Free tem 1 GB e pausa sem uso; Pro US$ 25/mês |

Leitura rápida:
- **A** é a de menor atrito: a Jéssica já organiza tudo no Drive. O risco é ela mudar nomes de pastas e arquivos. A pasta-modelo e a validação na publicação resolvem isso.
- **B** é a mais robusta tecnicamente, mas troca o Drive por uma ferramenta nova para ela.
- **C** dá a melhor experiência de edição, ao custo de mais uma ferramenta e de um modelo de dados duplicado (CMS de um lado, arquivos pesados do outro).
- **D** resolve conteúdo e login num lugar só, mas o armazenamento de arquivos sai caro e o plano Free pausa projetos parados há uma semana, o que é ruim para um site em produção.

## 4. Recomendação

### Fase 1: portfólio dinâmico (custo ~zero)

**Opção A**: o Drive continua sendo onde a Jéssica trabalha, e um botão "Publicar" leva tudo para a Cloudflare.

```
Google Drive (Clientes/)                         Cloudflare
  pasta-padrão por cliente                         Pages: site estático (HTML/CSS/JS)
        │                                          R2 (bucket público, cdn.dominio): imagens otimizadas
        ▼
GitHub Action "Publicar"  ── lê o Drive (conta de serviço, só leitura, só a pasta Clientes)
  1. valida cada pasta (ficha completa? capa existe?) e avisa o que falta
  2. otimiza imagens (sharp): AVIF/WebP em 540/1080/1800 px, remove EXIF/GPS
  3. envia as imagens para o R2 (só o que mudou)
  4. gera projetos.json (mesmo formato de hoje) e publica no Pages
```

- **Disparo:** manual (botão no GitHub, ou um link "Publicar" protegido) e/ou agendado todo dia de madrugada.
- **Segurança:** a conta de serviço só enxerga a pasta `Clientes`, e só para leitura. Nada do Drive fica público. `entrega-privada/` é ignorada nesta fase.
- **Custo:**
  - Cloudflare Pages: grátis.
  - R2: grátis até 10 GB/mês, depois US$ 0,015/GB-mês, e sem cobrança de tráfego de saída.
  - GitHub Actions: grátis no volume esperado.
  - Um cliente com ~30 fotos otimizadas ocupa ~30 a 80 MB, então os 10 GB grátis cobrem mais de 100 clientes.
  - **Por cliente: praticamente R$ 0.**

### Fase 2: área privada do cliente (entrega dos arquivos)

**Login e permissões com Supabase. Arquivos privados no R2, entregues por um Worker da Cloudflare.**

```
cliente ──login (e-mail + senha ou link mágico)──▶ Supabase Auth
   │
   ▼
/minha-area (Pages) ── lista projetos e arquivos do cliente (Postgres com RLS:
   │                    cada cliente só lê as próprias linhas)
   ▼
/api/download (Worker) ── confere o token do Supabase e a permissão no banco
                          └─▶ devolve link assinado do R2 que expira em ~5 min
```

- **Tabelas:** `clientes`, `projetos`, `arquivos` (caminho no R2, tipo, tamanho), `acessos` (quem pode baixar o quê) e `downloads` (registro de cada download).
- **Alimentação:** a mesma "Publicar" da fase 1 também envia `entrega-privada/` para um **bucket privado** do R2 e registra os arquivos no banco. A Jéssica só cadastra o e-mail do cliente (num painel simples ou direto na ficha: `acesso: cliente@email.com`).
- **Por que não Cloudflare Access para o login:** é grátis só até 50 usuários e depois cobra US$ 7 por usuário/mês por todos os assentos. Cada cliente dela seria um assento, então o custo cresce com a carteira.
- **Por que não o Storage do Supabase para os arquivos:** fontes, mockups e pacotes de marca pesam. O R2 não cobra tráfego de saída, e o Supabase cobra armazenamento e tráfego acima da franquia.
- **Por que Supabase e não login próprio no Worker (Better Auth + D1):** o Supabase já traz recuperação de senha, link mágico, MFA, RLS e painel. Já usamos no Planning Poker. O login próprio sai mais barato (~US$ 0 a 5/mês), mas é mais código de segurança para manter.
- **Custo:**
  - Desenvolvimento: Supabase Free (50 mil usuários ativos/mês).
  - Produção: **Supabase Pro, US$ 25/mês**. O Free pausa o projeto depois de 1 semana sem uso, o que bloquearia o acesso de um cliente que entra raramente.
  - Arquivos privados no R2: centavos por cliente.

## 5. Domínio próprio e saída do GitHub Pages

1. Colocar o DNS do domínio da Jéssica na Cloudflare. Para `.com.br`, o domínio continua registrado no Registro.br e só os nameservers apontam para a Cloudflare.
2. Criar um projeto no Cloudflare Pages com a pasta `jessica/` como raiz (ou um repositório só dela) e ligar o domínio.
3. Configurar na Cloudflare:
   - HTTPS automático;
   - `_headers` com cabeçalhos de segurança (CSP, HSTS);
   - `_redirects` para URLs antigas do site atual;
   - Turnstile no formulário de contato, quando houver;
   - regras de WAF e limite de requisições no `/api/download`.
4. No GitHub Pages, o `/jessica` vira um redirecionamento: uma página com `meta refresh` e `link rel=canonical` para o domínio novo, porque o GitHub Pages não faz redirecionamento 301. Depois de algumas semanas, a pasta sai do deploy do portfólio.

## 6. Etapas sugeridas

| Etapa | Entrega | Esforço |
|---|---|---|
| 0 | Modelos de portfólio/galeria lendo `projetos.json` (**feito**, com conteúdo provisório) | — |
| 1 | Pasta-modelo no Drive + fotos reais de 3 clientes | Jéssica |
| 2 | Script "Publicar" (Drive → sharp → R2 → `projetos.json`) rodando local | 2 a 3 dias |
| 3 | GitHub Action + Cloudflare Pages + domínio próprio | 1 dia |
| 4 | Galeria gerada no build (HTML estático por projeto, melhor para SEO e compartilhamento) | 1 dia |
| 5 | Supabase (tabelas + RLS) + Worker de download + `/minha-area` | 4 a 6 dias |
| 6 | Painel mínimo para a Jéssica liberar acesso a um cliente | 2 dias |

## 7. Decisões que dependem da Jéssica

- **Depoimentos:** coletar os reais de cada cliente (e autorização para publicar nome e papel). Os do site hoje são fictícios.
- Se ela prefere continuar no Drive (opção A) ou topa um painel com formulários (opção C).
- Quais arquivos entram na entrega privada e por quanto tempo o cliente mantém acesso.
- Se o cliente final pode ver o próprio projeto antes de ele aparecer no portfólio público.

Fontes dos preços: [Cloudflare R2](https://developers.cloudflare.com/r2/pricing/), [Supabase](https://supabase.com/pricing), [Cloudflare Zero Trust](https://www.cloudflare.com/plans/sase-zero-trust.md).
