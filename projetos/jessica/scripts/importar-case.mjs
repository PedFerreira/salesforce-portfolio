// Importa um case recebido (pasta ou .zip extraído, com os originais em alta)
// para projetos/jessica/media/<NNN-slug>/, já no tamanho que o repositório guarda.
//
// Uso (na raiz do repositório):
//   npm run jessica:importar -- "<pasta de origem>" <NNN-slug>
//   ex.: npm run jessica:importar -- "C:/Users/x/Downloads/001-Ohani" 001-ohani
//
// A origem precisa ter, em qualquer nível, a pasta com ficha.txt e galeria/
// (como no modelo). O script:
//   - reduz cada foto (hero: 2400 px no lado maior; as demais: 1600 px) e salva em JPG
//     (fundo branco onde houver transparência), sem dados de câmera;
//   - renomeia para NNN-descricao.jpg, sem espaços, mantendo a ordem: as
//     numeradas pelo número, as sem número depois, em ordem alfabética;
//   - copia o ficha.txt.
//
// Os ORIGINAIS ficam fora do git (com a Jéssica / no Drive). O repositório
// guarda só esta versão reduzida, que já cobre o maior tamanho usado no site
// (hero com 2400 px, grade com 1600 px). Ver docs/desempenho-galerias.md.

import { readdir, mkdir, copyFile, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MEDIA = path.join(SITE, 'media');
const IMG = /\.(jpe?g|png|webp|tiff?)$/i;
// lado maior guardado: o hero sai com 2400 px; grade (1600) e carrossel (920 de altura) bem menos
const MAX = { hero: 2400, foto: 1600 }, QUALITY = 88;

const [origem, destinoNome] = process.argv.slice(2);
if (!origem || !destinoNome || !/^\d{3}-[a-z0-9-]+$/.test(destinoNome)) {
    console.error('Uso: npm run jessica:importar -- "<pasta de origem>" <NNN-slug>   (ex.: 004-ohani)');
    process.exit(1);
}

async function acharCase(dir) {
    if (existsSync(path.join(dir, 'ficha.txt')) && existsSync(path.join(dir, 'galeria'))) return dir;
    for (const e of await readdir(dir, { withFileTypes: true })) {
        if (e.isDirectory() && !e.name.startsWith('__MACOSX')) {
            const achou = await acharCase(path.join(dir, e.name));
            if (achou) return achou;
        }
    }
    return null;
}

const ordenar = (a, b) => a.localeCompare(b, 'pt', { numeric: true });
// "007- molesquine.png" -> "molesquine"; "001 (3).png" -> "" (sem descrição)
const descricao = (nome) => path.parse(nome).name.replace(/^\d+[\s._-]*/, '').replace(/\(\d+\)/g, '')
    .toLowerCase().replace(/[\s_]+/g, '-').replace(/[^\p{L}\p{N}-]+/gu, '').replace(/-+/g, '-').replace(/^-|-$/g, '');

async function importarPasta(src, dst, avisos) {
    if (!existsSync(src)) return 0;
    const nomes = (await readdir(src)).filter((n) => IMG.test(n));
    const hero = nomes.find((n) => path.parse(n).name.toLowerCase() === 'hero');
    const numeradas = nomes.filter((n) => n !== hero && /^\d/.test(n)).sort(ordenar);
    const soltas = nomes.filter((n) => n !== hero && !/^\d/.test(n)).sort(ordenar);
    await mkdir(dst, { recursive: true });
    const lista = [...numeradas, ...soltas].map((n, i) => {
        const d = descricao(n);
        if (!d) avisos.push(`  ! ${path.basename(src)}/${n}: sem descrição no nome (vira o texto alternativo)`);
        return [n, `${String(i + 1).padStart(3, '0')}${d ? '-' + d : ''}.jpg`];
    });
    if (hero) lista.unshift([hero, 'hero.jpg']);
    for (const [de, para] of lista) {
        const max = para === 'hero.jpg' ? MAX.hero : MAX.foto;
        const info = await sharp(path.join(src, de)).rotate()
            .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
            .flatten({ background: '#ffffff' })
            .jpeg({ quality: QUALITY, mozjpeg: true, chromaSubsampling: '4:4:4' })
            .toFile(path.join(dst, para));
        console.log(`  ${de}  ->  ${para}  (${info.width}x${info.height}, ${(info.size / 1024).toFixed(0)} KB)`);
    }
    return lista.length;
}

const raiz = await acharCase(path.resolve(origem));
if (!raiz) { console.error('Não achei uma pasta com ficha.txt e galeria/ em ' + origem); process.exit(1); }

const destino = path.join(MEDIA, destinoNome);
if (existsSync(destino)) { console.error(`${destino} já existe. Apague a pasta antes de importar de novo.`); process.exit(1); }

const avisos = [];
await mkdir(destino, { recursive: true });
try {
    await copyFile(path.join(raiz, 'ficha.txt'), path.join(destino, 'ficha.txt'));
    console.log('galeria/');
    const g = await importarPasta(path.join(raiz, 'galeria'), path.join(destino, 'galeria'), avisos);
    console.log('galeria/carousel/');
    const c = await importarPasta(path.join(raiz, 'galeria', 'carousel'), path.join(destino, 'galeria', 'carousel'), avisos);
    let total = 0;
    for (const d of [path.join(destino, 'galeria'), path.join(destino, 'galeria', 'carousel')])
        if (existsSync(d)) for (const n of await readdir(d)) if (IMG.test(n)) total += (await stat(path.join(d, n))).size;
    console.log(`\n${destinoNome}: ${g + c} fotos, ${(total / 1048576).toFixed(1)} MB no repositório`);
    console.log('Confira o ficha.txt (NOME_EMPRESA, DESCRIÇÃO, DEPOIMENTO) e rode: npm run jessica');
    if (avisos.length) console.log('\nAvisos:\n' + avisos.join('\n'));
} catch (e) {
    await rm(destino, { recursive: true, force: true });
    throw e;
}
