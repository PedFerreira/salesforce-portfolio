# Estúdio Jéssica Lima: arquitetura do portfólio e da área do cliente

Como o site publica os cases da Jéssica (fase 1) e como vai entregar ao cliente final os arquivos do projeto dele, numa área com login (fase 2).
Preços conferidos em dezembro de 2026. Conferir de novo antes de contratar.

## Decisões (22/12/2026)

- **Mídia no código.** Toda a mídia do site fica no próprio repositório, em `projetos/jessica/media/`. O site não lê nada de fora (nem Google Drive) para montar o portfólio.
- **Google Drive só na fase 2.** Ele fica reservado para a área do cliente: lá o cliente baixa os arquivos do projeto dele. A Jéssica contratou o Google Workspace. **Pendente, para fazermos mais à frente** (seção 3).
- **Hospedagem na Cloudflare.** Sai do GitHub Pages e vai para Cloudflare Workers, só com arquivos estáticos. Ver [docs/migracao-cloudflare.md](../../../docs/migracao-cloudflare.md).

## 1. Fase 1: cases do portfólio (feito)

Cada case é uma pasta numerada em `projetos/jessica/media/`. As instruções de preenchimento estão no [LEIA-ME da pasta media](../media/LEIA-ME.md).

```
projetos/jessica/media/
  001-lola-fernandes/
    ficha.txt
    galeria/
      hero.jpg                      topo da galeria e hover do card (horizontal)
      001-descricao-da-foto.jpg     grade da galeria; a 001 é também a capa do card
      002-descricao-da-foto.jpg
      carousel/
        001-descricao-da-foto.jpg   carrossel da galeria
  002-henrique-sena/
  _modelo/                          pasta para copiar (sem número, não é publicada)
```

`ficha.txt`:

```
CASE_DESTAQUE:TRUE
NOME_CLIENTE:Henrique Sena
NOME_EMPRESA:Henrique Sena
SEGMENTO:Fotografia
SERVIÇO:Branding
ENTREGAS:Monograma, Identidade visual, Lettering, Portfólio digital
TAG:{{SERVIÇO}} · {{SEGMENTO}}
DESCRIÇÃO:Primeiro parágrafo da galeria, também usado no card do portfólio.
PARAGRAFO:Parágrafo seguinte (a linha pode se repetir).
DEPOIMENTO:Texto do cliente, assinado com NOME_CLIENTE.
```

**Como vira site.** `npm run jessica` lê essas pastas e gera `projetos/jessica/cases/`. Essa pasta fica fora do git e é recriada a cada publicação. O que o comando faz:
- converte as fotos para WebP, reduz o tamanho e apaga os dados de câmera e localização;
- corta o hero em 2:1;
- monta a capa e as miniaturas da home;
- escreve `cases.json`, que as páginas leem.

**Onde cada campo aparece:**

| Onde aparece | De onde vem |
|---|---|
| Card do portfólio | capa = `galeria/001`; hover = `hero`; tag, nome e DESCRIÇÃO |
| Galeria | hero, nome, tag, DESCRIÇÃO + PARAGRAFO, ENTREGAS, `carousel/`, grade com `galeria/`, DEPOIMENTO |
| Home, lista de Cases | só os `CASE_DESTAQUE:TRUE`, com as 3 primeiras fotos da galeria |
| Home, carrossel de depoimentos | o DEPOIMENTO de todos os cases |

Fotos, a mídia original e o histórico ficam no git. O cuidado é não versionar originais enormes sem necessidade: o LEIA-ME recomenda exportar com até ~4000 px no lado maior.

## 2. Opções que foram consideradas para a fonte do conteúdo

Ficam registradas para o caso de o volume crescer muito. Notas de 1 (pior) a 5 (melhor).

| Opção | Como a Jéssica alimenta | Segurança | Manutenção | Escalabilidade | Custo |
|---|---|---|---|---|---|
| **Mídia no repositório (escolhida)** | Pastas no código; publicação a cada push | 5 | 4 | 3 | 5: R$ 0 |
| Google Drive como fonte | Continua no Drive; uma rotina copia para o site | 4 | 4 | 4 | 5 |
| Cloudflare R2 como fonte | App de upload ou painel a construir | 5 | 3 | 5 | 5 |
| CMS headless (Sanity, Decap/Sveltia) | Painel web com formulários | 4 | 3 | 4 | 4 |

- A escolhida é a mais simples e segura: não há credencial nem serviço externo envolvido no site público.
- O limite está no tamanho do repositório. Se passar de algumas centenas de MB, a saída natural é mover as fotos para o R2 (US$ 0,015/GB-mês acima de 10 GB grátis, sem custo de tráfego), mantendo as fichas no código.

## 3. Fase 2: área privada do cliente (PENDENTE, para mais à frente)

> **Atualizado em 28/12/2026:** o estudo completo está em [area-do-cliente.md](area-do-cliente.md). Ele troca o Supabase por Worker + D1 + código por e-mail, todo na Cloudflare. O texto abaixo fica como histórico.

**Objetivo:** o cliente entra no site com login e baixa os arquivos do projeto dele. A Jéssica organiza tudo no **Google Drive do Workspace** dela.

```
Google Workspace da Jéssica
  Drive compartilhado "Entregas de clientes"
    lola-fernandes/  logos/ fontes/ manual.pdf ...
    henrique-sena/   ...

cliente ──login──▶ /minha-area ──▶ Worker /api/download
                                     ├─ confere o login e se aquele cliente pode acessar aquela pasta
                                     └─ busca o arquivo no Drive (conta de serviço, só leitura) e repassa ao navegador
```

- **Acesso ao Drive.** Uma conta de serviço é membro **Leitor** do drive compartilhado. Ela não usa senha de ninguém e não enxerga nada além desse drive.
  - O teste de acesso está pronto em `projetos/jessica/scripts/drive-teste.mjs`.
  - O passo a passo da configuração está na seção 7 de [migracao-cloudflare.md](../../../docs/migracao-cloudflare.md).
- **Segurança.** A chave da conta de serviço fica só como segredo do Worker. O cliente nunca vê o link do Drive. Tirar o acesso de um cliente é imediato.
- **Login.** A recomendação continua sendo o **Supabase Auth**:
  - tabelas `clientes`, `acessos` e `downloads`, com RLS: cada cliente só enxerga as próprias linhas;
  - recuperação de senha, link mágico e painel já prontos;
  - já usamos no Planning Poker.
  - Custo em produção: Supabase Pro, US$ 25/mês. O plano Free pausa o projeto após uma semana sem uso e bloquearia clientes que entram raramente.
- **Por que não Cloudflare Access para o login:** grátis só até 50 usuários e, depois, US$ 7 por usuário/mês. Cada cliente dela seria um usuário.
- **Arquivos grandes.** Se os downloads ficarem pesados para repassar a partir do Drive, a mesma rotina pode copiar a pasta de entrega para um bucket privado do R2 e servir por links que expiram em minutos.

**Etapas da fase 2:**

| Etapa | Entrega | Esforço |
|---|---|---|
| 1 | Configurar o Workspace (drive compartilhado, projeto no Google Cloud, conta de serviço) e rodar `npm run drive:teste` | 0,5 dia, com o admin do Workspace |
| 2 | Supabase: tabelas e RLS + tela de login | 2 dias |
| 3 | Worker `/api/download` (token do Supabase + Drive) | 2 dias |
| 4 | `/minha-area` listando os arquivos do cliente | 1 a 2 dias |
| 5 | Painel mínimo para a Jéssica liberar o acesso de um cliente | 2 dias |

## 4. Domínio próprio

O site da Jéssica vai para o domínio dela, num Worker separado e alimentado pelo mesmo repositório. Detalhes e cuidados com os registros de e-mail do Workspace estão na seção 6 de [migracao-cloudflare.md](../../../docs/migracao-cloudflare.md).

## 5. Decisões que dependem da Jéssica

- **Depoimentos:** coletar os reais de cada cliente, com autorização para publicar o nome. Os do site hoje são fictícios.
- **Entrega privada:** quais arquivos entram e por quanto tempo o cliente mantém acesso.
- **Prévia:** se o cliente final pode ver o próprio projeto antes de ele aparecer no portfólio público.

Fontes dos preços: [Cloudflare R2](https://developers.cloudflare.com/r2/pricing/), [Supabase](https://supabase.com/pricing), [Cloudflare Zero Trust](https://www.cloudflare.com/plans/sase-zero-trust.md).
