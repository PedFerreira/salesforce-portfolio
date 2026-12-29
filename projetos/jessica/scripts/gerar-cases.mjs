// Gera os cases do site da Jéssica a partir de projetos/jessica/media/ (fonte):
//
//   media/<NNN-nome-do-case>/ficha.txt
//                            galeria/hero.*            topo da galeria e hover do card (horizontal)
//                            galeria/NNN-descricao.*   grade da galeria (a 001 também é a capa do card)
//                            galeria/carousel/NNN-descricao.*   carrossel da galeria
//
// e escreve em projetos/jessica/cases/ (GERADO, fora do git):
//
//   cases.json                       todos os cases, na ordem das pastas
//   <slug>/hero.webp, capa.webp, capa-540.webp, thumb-1..3.webp,
//          galeria/NN.webp, carrossel/NN.webp
//
// Uso (na raiz do repositório): npm run jessica
// Fotos: jpg, jpeg, png, webp ou svg. O svg é convertido em imagem (não é
// servido como svg, que pode carregar script). Tudo sai em webp, reduzido e
// sem dados de câmera e localização.

import { readdir, readFile, mkdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MEDIA = path.join(SITE, 'media');
const OUT = path.join(SITE, 'cases');

const IMG = /\.(jpe?g|png|webp|svg)$/i;
const SIZE = { hero: 2400, capa: 1080, capaSmall: 540, galeria: 1600, carrossel: 920 /* altura */ };
const MIN_HERO = 1600;

const avisos = [];
const aviso = (onde, msg) => avisos.push(`  ! ${onde}: ${msg}`);

const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const chave = (s) => semAcento(s).toUpperCase().trim().replace(/\s+/g, '_');
const slugDe = (pasta) => semAcento(pasta.replace(/^\d+[-_ ]*/, '')).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const rel = (p) => path.relative(SITE, p).split(path.sep).join('/');
const ordenar = (a, b) => a.localeCompare(b, 'pt', { numeric: true });

// ficha.txt: "CHAVE:valor" por linha. Chaves sem acento e em maiúsculas
// (SERVIÇO = SERVICO). PARAGRAFO pode se repetir. Linhas com # são comentários.
function ficha(txt) {
    const f = { PARAGRAFO: [] };
    for (const raw of txt.replace(/^\uFEFF/, '').split(/\r?\n/)) {
        const line = raw.trim();
        if (!line || line.startsWith('#')) continue;
        const i = line.indexOf(':');
        if (i < 0) continue;
        const k = chave(line.slice(0, i)), v = line.slice(i + 1).trim();
        if (k === 'PARAGRAFO') { if (v) f.PARAGRAFO.push(v); } else f[k] = v;
    }
    // DEPOIMENTO: o site já põe as aspas; tira as que vierem na ficha
    if (f.DEPOIMENTO) f.DEPOIMENTO = f.DEPOIMENTO.replace(/^["“”'‘’«\s]+|["“”'‘’»\s]+$/g, '');
    // TAG pode usar {{CAMPO}} de outros campos
    if (f.TAG) f.TAG = f.TAG.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, k) => f[chave(k)] || '').replace(/^[\s·|-]+|[\s·|-]+$/g, '');
    return f;
}
const sim = (v) => /^(true|sim|s|1|yes)$/i.test((v || '').trim());

// descrição a partir do nome do arquivo: "003-pedra-travertino.jpg" -> "pedra travertino"
const descricao = (nome) => path.parse(nome).name.replace(/^\d+[-_ .]*/, '').replace(/[-_]+/g, ' ').trim();

async function fotos(dir) {
    return existsSync(dir) ? (await readdir(dir)).filter((n) => IMG.test(n) && /^\d/.test(n)).sort(ordenar) : [];
}
function abrir(arq) {
    // svg: renderiza com resolução alta o bastante para a maior saída
    return /\.svg$/i.test(arq) ? sharp(arq, { density: 300 }) : sharp(arq).rotate();
}
async function salvar(arq, dst, { width, height, fit = 'inside', quality = 82 }) {
    const i = await abrir(arq).resize({ width, height, fit, withoutEnlargement: true })
        .webp({ quality, effort: 5 }).toFile(dst);
    return { w: i.width, h: i.height };
}

async function gerarCase(pasta) {
    const dir = path.join(MEDIA, pasta);
    const fichaArq = path.join(dir, 'ficha.txt');
    if (!existsSync(fichaArq)) { aviso(pasta, 'sem ficha.txt; ignorado'); return null; }
    const f = ficha(await readFile(fichaArq, 'utf8'));
    const nome = f.NOME_EMPRESA;
    if (!nome) { aviso(pasta, 'NOME_EMPRESA vazio; ignorado (pasta ainda em preparação?)'); return null; }

    const slug = slugDe(pasta);
    const out = path.join(OUT, slug);
    const gdir = path.join(dir, 'galeria'), cdir = path.join(gdir, 'carousel');
    await mkdir(path.join(out, 'galeria'), { recursive: true });
    await mkdir(path.join(out, 'carrossel'), { recursive: true });

    // grade da galeria
    const garqs = await fotos(gdir);
    if (!garqs.length) { aviso(pasta, 'galeria/ sem fotos numeradas; ignorado'); return null; }
    const galeria = [];
    for (const [i, n] of garqs.entries()) {
        const dst = path.join(out, 'galeria', `${String(i + 1).padStart(2, '0')}.webp`);
        galeria.push({ src: rel(dst), ...(await salvar(path.join(gdir, n), dst, { width: SIZE.galeria, height: SIZE.galeria })), alt: `${nome}: ${descricao(n)}` });
    }

    // carrossel (opcional): só altura importa, as fotos ficam lado a lado
    const carrossel = [];
    for (const [i, n] of (await fotos(cdir)).entries()) {
        const dst = path.join(out, 'carrossel', `${String(i + 1).padStart(2, '0')}.webp`);
        carrossel.push({ src: rel(dst), ...(await salvar(path.join(cdir, n), dst, { height: SIZE.carrossel, width: SIZE.carrossel * 3 })), alt: `${nome}: ${descricao(n)}` });
    }
    if (!carrossel.length) aviso(pasta, 'galeria/carousel/ vazio: a galeria fica sem carrossel');

    // capa do card = primeira foto da galeria
    const capaArq = path.join(gdir, garqs[0]);
    const capaDst = path.join(out, 'capa.webp'), capa540 = path.join(out, 'capa-540.webp');
    const capa = await salvar(capaArq, capaDst, { width: SIZE.capa });
    await salvar(capaArq, capa540, { width: SIZE.capaSmall });

    // miniaturas da lista de cases da home: 3 primeiras fotos da galeria
    const thumbs = [];
    for (const [i, n] of garqs.slice(0, 3).entries()) {
        const dst = path.join(out, `thumb-${i + 1}.webp`);
        await salvar(path.join(gdir, n), dst, { width: 200, height: 130, fit: 'cover', quality: 78 });
        thumbs.push(rel(dst));
    }

    // hero: sempre horizontal 2:1
    const heroArq = (await readdir(gdir)).find((n) => IMG.test(n) && path.parse(n).name.toLowerCase() === 'hero');
    if (!heroArq) aviso(pasta, 'sem galeria/hero.*: usando um corte horizontal da primeira foto');
    const hsrc = heroArq ? path.join(gdir, heroArq) : capaArq;
    const meta = await abrir(hsrc).metadata();
    const [sw, sh] = (meta.orientation || 1) >= 5 ? [meta.height, meta.width] : [meta.width, meta.height];
    const hw = /\.svg$/i.test(hsrc) ? SIZE.hero : Math.min(SIZE.hero, sw, sh * 2);
    const heroDst = path.join(out, 'hero.webp');
    const hero = await salvar(hsrc, heroDst, { width: hw, height: Math.round(hw / 2), fit: 'cover', quality: 86 });
    if (hero.w < MIN_HERO) aviso(pasta, `hero com ${hero.w}px de largura (ideal: 2400px ou mais)`);

    if (!f.DESCRICAO) aviso(pasta, 'DESCRIÇÃO vazia');
    const entregas = (f.ENTREGAS || '').split(',').map((s) => s.trim()).filter(Boolean);

    return {
        slug, nome,
        // nome sem complemento ("Henrique Sena - Fotografia" -> "Henrique Sena"), para listas curtas
        nomeCurto: nome.split(/\s+[-–—]\s+/)[0],
        cliente: f.NOME_CLIENTE || '',
        servico: f.SERVICO || '', segmento: f.SEGMENTO || '',
        tag: f.TAG || [f.SERVICO, f.SEGMENTO].filter(Boolean).join(' · '),
        destaqueHome: sim(f.CASE_DESTAQUE),
        resumo: f.DESCRICAO || '',
        apresentacao: [f.DESCRICAO, ...f.PARAGRAFO].filter(Boolean),
        entregas,
        hero: { src: rel(heroDst), ...hero, alt: `${nome}: identidade aplicada` },
        capa: { src: rel(capaDst), ...capa, alt: galeria[0].alt, src540: rel(capa540) },
        thumbs, galeria, carrossel,
        ...(f.DEPOIMENTO ? { depoimento: { texto: f.DEPOIMENTO, nome: f.NOME_CLIENTE || nome, papel: f.NOME_CLIENTE && f.NOME_CLIENTE !== nome ? nome : '' } } : {})
    };
}

const t0 = Date.now();
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

const pastas = (await readdir(MEDIA, { withFileTypes: true }))
    .filter((d) => d.isDirectory() && /^\d/.test(d.name))      // _modelo e outras pastas sem número ficam de fora
    .map((d) => d.name).sort(ordenar);

const cases = [];
for (const p of pastas) {
    const c = await gerarCase(p);
    if (c) { cases.push(c); console.log(`  ok ${c.slug}: ${c.galeria.length} na galeria, ${c.carrossel.length} no carrossel${c.destaqueHome ? ', destaque na home' : ''}`); }
}
const nota = 'ARQUIVO GERADO por projetos/jessica/scripts/gerar-cases.mjs a partir de projetos/jessica/media/. Não edite aqui.';
await writeFile(path.join(OUT, 'cases.json'), JSON.stringify({ _aviso: nota, cases }, null, 2) + '\n');

console.log(`\n${cases.length} case(s) em ${((Date.now() - t0) / 1000).toFixed(1)}s`);
if (avisos.length) console.log('\nAvisos:\n' + avisos.join('\n'));
