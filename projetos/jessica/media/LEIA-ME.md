# Mídia dos cases do Estúdio Jéssica Lima

Cada pasta numerada aqui é um case do portfólio. Esta pasta é a **fonte**: o site não usa estes arquivos diretamente.
Para gerar o que o site usa, rode na raiz do repositório:

```
npm install      # só na primeira vez
npm run jessica
```

O comando cria `projetos/jessica/cases/`. Essa pasta é gerada, então não edite nem versione. Na publicação o comando roda sozinho, então basta commitar esta pasta.

> **Hoje tudo é provisório.**
> - As fotos são recortes da única foto que tínhamos de cada projeto.
> - Os depoimentos são **fictícios**.
>
> Troque tudo pelo material real antes de divulgar o site.

## Importar um case recebido

Quando o material chega em alta (zip com PNG ou JPG grandes), não copie direto para cá. Primeiro extraia o zip. Depois rode o importador, que reduz as fotos e corrige os nomes:

```
npm run jessica:importar -- "C:/caminho/da/pasta/extraida" 006-nome-do-cliente
```

O importador:
- acha a pasta com `ficha.txt` e `galeria/`;
- reduz as fotos para JPG: hero com 2400 px, demais com 1600 px. Os originais ficam fora do git, com a Jéssica;
- numera as fotos sem número, em ordem alfabética;
- troca espaços por hífens;
- avisa quando uma foto não tem descrição no nome.

Depois confira o `ficha.txt` e rode `npm run jessica`. Para saber por que os originais não vão para o git, veja `docs/desempenho-galerias.md`.

## Estrutura

```
media/
  001-lola-fernandes/          número = ordem no portfólio; o resto = endereço da galeria (?p=lola-fernandes)
    ficha.txt
    galeria/
      hero.jpg                 topo da galeria e hover do card no portfólio
      001-composicao-completa.jpg
      002-envelope-verde.jpg   grade da galeria, nesta ordem; a 001 também é a capa do card
      carousel/
        001-cartao-de-agradecimento.jpg
        002-pedra-travertino.jpg   carrossel da galeria, nesta ordem
  _modelo/                     copie esta pasta para começar um case novo
```

- **Pastas publicadas:** só as que começam com número.
- **Pasta em preparação:** um case com `NOME_EMPRESA` vazio é ignorado. Dá para preparar um case com calma deixando esse campo em branco.
- **Endereço do case:** não mude o nome de um case já publicado depois do número, porque ele é o endereço da galeria. Para mudar a ordem, troque só o número.
- **Nome das fotos:** a descrição no nome do arquivo (`002-envelope-verde`) vira o texto alternativo da foto para leitores de tela. Use palavras que descrevam a foto.

## ficha.txt

Uma informação por linha, no formato `CAMPO:valor`. Salve em UTF-8 (o padrão do Bloco de Notas atual).

```
CASE_DESTAQUE:TRUE
NOME_CLIENTE:Henrique Sena
NOME_EMPRESA:Henrique Sena
SEGMENTO:Fotografia
SERVIÇO:Branding
ENTREGAS:Monograma, Identidade visual, Lettering, Portfólio digital
TAG:{{SERVIÇO}} · {{SEGMENTO}}
DESCRIÇÃO:Um fotógrafo que documenta viagens e momentos precisava de uma marca que não competisse com o próprio trabalho.
PARAGRAFO:O monograma foi desenhado para funcionar em uma linha só, discreto o suficiente para assinar sem interromper a imagem.
DEPOIMENTO:Precisava de uma assinatura que não roubasse a cena das minhas fotos.
```

| Campo | Onde aparece |
|---|---|
| `CASE_DESTAQUE` | `TRUE` coloca o case na lista "Cases" da home. |
| `NOME_EMPRESA` | Título do card e da galeria. Obrigatório. |
| `NOME_CLIENTE` | Assinatura do depoimento. A empresa aparece embaixo quando o nome é diferente. |
| `SEGMENTO`, `SERVIÇO` | Usados na `TAG`. |
| `TAG` | Linha pequena acima do título. `{{CAMPO}}` é trocado pelo valor do campo. |
| `ENTREGAS` | Lista "Entregues" da galeria, separada por vírgulas. |
| `DESCRIÇÃO` | Texto do card no portfólio e primeiro parágrafo (em destaque) da galeria. |
| `PARAGRAFO` | Próximos parágrafos da galeria. Repita a linha para ter mais de um. |
| `DEPOIMENTO` | Fim da galeria e carrossel de depoimentos da home. Opcional. Publique só com autorização do cliente. |

## Formato das fotos

**Recomendado: JPG em qualidade máxima** (no Photoshop ou Lightroom, qualidade 10 a 12 ou 90 a 100%), em sRGB.

**Por que JPG:**
- O site nunca usa o arquivo original. O comando sempre gera WebP otimizado no tamanho certo para cada lugar.
- O original só precisa ter a melhor qualidade possível com um tamanho razoável no repositório, e o JPG em qualidade máxima é o melhor equilíbrio.

**Outros formatos aceitos:**
- **PNG:** quando a imagem é gráfica (fundo chapado, texto, logo aplicado). Para foto, só aumenta o peso sem ganho visível.
- **WebP:** é aceito, mas evite como original: ele já é comprimido, e comprimir de novo perde um pouco mais.
- **SVG:** só para arte vetorial (logo, padrão gráfico). Ele é **convertido em imagem** no comando, porque um SVG servido como está pode carregar código. Uma foto "salva como SVG" é só uma imagem dentro de um envelope: prefira JPG.

**Tamanhos:**

| Foto | Formato | Tamanho mínimo | Observação |
|---|---|---|---|
| `hero` | **horizontal**, de preferência 2:1 | 2400 px de largura | Ocupa a tela inteira. Se não for 2:1, o comando corta mantendo o centro. |
| `galeria/001` | vertical 4:5 é o ideal (capa do card) | 1600 px no lado maior | |
| demais da galeria | qualquer formato | 1600 px no lado maior | A grade se ajusta ao formato de cada foto. |
| `carousel/` | qualquer formato | 1000 px de altura | As fotos ficam lado a lado, com a mesma altura. |

- **Teto:** evite passar de ~4000 px no lado maior. Acima disso, o comando reduz de qualquer jeito, e o arquivo só pesa no repositório.
- **Avisos:** no fim, o comando avisa o que estiver faltando ou pequeno demais.
