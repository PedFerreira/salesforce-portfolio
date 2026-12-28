# Desempenho com ~20 galerias

Medido em 28/12/2026 com os dois primeiros cases reais (Ohani e Renata Ravanello) e os três provisórios.

## O que recebemos e o que vai para o repositório

| | Ohani | Renata Ravanello |
|---|---|---|
| Zip recebido (PNG 4700 px) | 485 MB | 380 MB |
| `media/` no git (JPG reduzido) | 5,4 MB | 3,6 MB |
| `cases/` publicado (WebP, gerado) | 2,4 MB | 1,5 MB |

- **Originais fora do git.** Os PNGs têm 25 a 35 MB cada.
  - Versionar os 20 casos daria uns 8 GB num repositório público.
  - O GitHub recusa arquivos acima de 100 MB e recomenda repositórios abaixo de 1 GB.
  - Os originais ficam com a Jéssica (ou no Drive).
- **No git fica só a versão reduzida.** O `npm run jessica:importar` reduz o hero para 2400 px e as demais fotos para 1600 px, os maiores tamanhos que o site usa.

## Projeção para 20 galerias

| | Hoje | 20 galerias (estimativa) | Limite |
|---|---|---|---|
| `media/` no git | 11 MB | 90 a 110 MB | GitHub: 1 GB recomendado, 100 MB por arquivo |
| Site publicado (`cases/`) | 7 MB | ~40 MB, ~400 arquivos | Pages: 1 GB. Cloudflare: 25 MB por arquivo, 20 mil arquivos |
| `cases.json` | 21 KB | ~60 KB | baixado uma vez por página |
| Geração no deploy | 25 s (5 cases) | ~1,5 a 2 min | sem limite prático |

**Conclusão: 20 galerias cabem com folga, sem Git LFS nem serviço externo.**

**Cuidado: trocar fotos várias vezes.** O histórico do git guarda todas as versões, então trocar as fotos de um case 3 vezes triplica o peso dele. Importe só o material final.

## Peso das páginas

Medido com o navegador; imagens WebP de `cases/`:

| Página | Ao abrir | Depois de rolar até o fim |
|---|---|---|
| Portfólio, desktop (5 cards) | 1,5 MB | 1,5 MB |
| Galeria Ohani | 1,5 MB | 2,3 MB |
| Galeria Renata | 0,9 MB | 1,4 MB |
| Home | 24 KB de miniaturas | idem |

- **Portfólio:** as imagens usam `loading="lazy"`. Com 20 cards, só baixa o que está perto da tela, então o peso inicial não cresce com o número de cases.
- **Galeria:** cada página carrega só o próprio case. O número de galerias não afeta o peso de nenhuma.
- **Celular:** baixa os mesmos arquivos do desktop. Este é o ponto a melhorar.

## Melhorias, se quisermos (nenhuma é urgente)

1. **Versões menores para celular.** Gerar `hero-1200` e a grade em 800 px, servidos com `srcset`. Reduz cerca de 50% no celular e é só uma mudança no `gerar-cases.mjs` e no `galeria.js`.
2. **Hero mais leve quando a foto tem muita textura.** O hero da Ohani tem 830 KB (pedra e linho granulados); o da Renata, 195 KB. Baixar a qualidade do hero de 86 para ~80 economiza uns 30% quase sem diferença visível.
3. **Cache da geração no deploy.** Guardar `cases/` no cache do GitHub Actions, com a chave sendo o conteúdo de `media/`. Só vale a pena se o deploy ficar lento.
4. **Cloudflare (migração planejada).** A CDN e o cache de imagens já ajudam. Se um dia passar de ~50 galerias, mover `media/` para o R2 e tirar do git.
