#!/usr/bin/env bash
# Monta em _site/ tudo o que é publicado em pedroferreira.site. É o mesmo
# passo para o GitHub Pages (hoje) e para a Cloudflare (migração).
#
# Cada projeto vive em projetos/<nome>/ e é publicado em /<nome>/:
#   /         portfólio (index.html, css/, js/ na raiz)
#   /poker/   projetos/poker   (Next.js: publica o export estático out/; rodar o build antes)
#   /barber/  projetos/barber
#   /jessica/ projetos/jessica (rodar "npm run jessica" antes, para gerar cases/)
#
# Nunca publicado: media/ (fontes das fotos), scripts/ e docs/ de cada projeto,
# além de docs/, scripts/ e shopping/ da raiz.
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f projetos/jessica/cases/cases.json ] || { echo "Falta gerar os cases da Jéssica: npm run jessica" >&2; exit 1; }
[ -d projetos/poker/out ] || { echo "Falta o build do Planning Poker (projetos/poker/out)" >&2; exit 1; }

# copia um projeto estático sem as pastas de trabalho
copiar() {
    cp -r "projetos/$1" "_site/$1"
    rm -rf "_site/$1/media" "_site/$1/scripts" "_site/$1/docs"
}

rm -rf _site
mkdir -p _site
cp index.html 404.html CNAME _site/
cp -r css js _site/
cp -r projetos/poker/out _site/poker
copiar barber
copiar jessica
[ -f _headers ] && cp _headers _site/
[ -f _redirects ] && cp _redirects _site/
touch _site/.nojekyll
echo "Site montado em _site/ ($(find _site -type f | wc -l) arquivos)"
