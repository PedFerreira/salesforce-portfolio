// Teste de acesso ao Google Drive da Jéssica (fase 2: área do cliente).
//
// Prova, sem nenhuma biblioteca extra, o mesmo caminho que o Worker de
// download vai usar: conta de serviço -> token OAuth (JWT assinado) ->
// Drive API v3 lendo um drive compartilhado do Google Workspace.
//
// Pré-requisitos (ver docs/migracao-cloudflare.md, seção "Google Drive"):
//   - drive compartilhado com a conta de serviço como membro (Leitor);
//   - chave JSON da conta de serviço guardada FORA do repositório.
//
// Uso:
//   GOOGLE_SA_KEY=C:/caminho/fora/do/repo/chave.json npm run drive:teste -- <id-da-pasta> [--baixar]
//
// Lista a pasta (e as subpastas, um nível) e, com --baixar, baixa o primeiro
// arquivo para _drive-teste/ (ignorado pelo git). Só leitura: não altera nada no Drive.

import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createSign } from 'node:crypto';
import path from 'node:path';

const SCOPE = 'https://www.googleapis.com/auth/drive.readonly';
const API = 'https://www.googleapis.com/drive/v3';

const [folderId, flag] = process.argv.slice(2);
const keyPath = process.env.GOOGLE_SA_KEY;
if (!folderId || !keyPath) {
    console.error('Uso: GOOGLE_SA_KEY=<chave.json> npm run drive:teste -- <id-da-pasta> [--baixar]');
    process.exit(1);
}
if (path.resolve(keyPath).startsWith(path.resolve('.'))) {
    console.error('A chave está dentro do repositório. Mova-a para fora (ex.: pasta do usuário) antes de testar.');
    process.exit(1);
}

const key = JSON.parse(await readFile(keyPath, 'utf8'));
const b64 = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');

async function token() {
    const now = Math.floor(Date.now() / 1000);
    const unsigned = b64({ alg: 'RS256', typ: 'JWT' }) + '.' +
        b64({ iss: key.client_email, scope: SCOPE, aud: key.token_uri, iat: now, exp: now + 600 });
    const sig = createSign('RSA-SHA256').update(unsigned).sign(key.private_key).toString('base64url');
    const r = await fetch(key.token_uri, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${sig}` })
    });
    const j = await r.json();
    if (!r.ok) throw new Error(`token: ${r.status} ${JSON.stringify(j)}`);
    return j.access_token;
}

const auth = { authorization: `Bearer ${await token()}` };
console.log(`Conta de serviço: ${key.client_email}\nToken OK.\n`);

async function listar(id) {
    const q = new URLSearchParams({
        q: `'${id}' in parents and trashed = false`,
        fields: 'files(id,name,mimeType,size,modifiedTime)',
        orderBy: 'folder,name',
        pageSize: '200',
        supportsAllDrives: 'true',          // sem isto, arquivos de drive compartilhado dão 404
        includeItemsFromAllDrives: 'true'
    });
    const r = await fetch(`${API}/files?${q}`, { headers: auth });
    const j = await r.json();
    if (!r.ok) throw new Error(`listar ${id}: ${r.status} ${JSON.stringify(j.error || j)}`);
    return j.files;
}

const FOLDER = 'application/vnd.google-apps.folder';
const kb = (s) => (s ? `${Math.round(s / 1024)} KB` : '');
let primeiro = null;
for (const f of await listar(folderId)) {
    console.log(`${f.mimeType === FOLDER ? '[pasta]' : '       '} ${f.name}  ${kb(f.size)}`);
    if (f.mimeType === FOLDER) {
        for (const g of await listar(f.id)) {
            console.log(`          ${g.name}  ${kb(g.size)}`);
            if (!primeiro && g.mimeType !== FOLDER && g.size) primeiro = g;
        }
    } else if (!primeiro && f.size) primeiro = f;
}

if (flag === '--baixar') {
    if (!primeiro) { console.log('\nNenhum arquivo binário para baixar (documentos Google precisam de exportação).'); process.exit(0); }
    const r = await fetch(`${API}/files/${primeiro.id}?alt=media&supportsAllDrives=true`, { headers: auth });
    if (!r.ok) throw new Error(`baixar: ${r.status} ${await r.text()}`);
    await mkdir('_drive-teste', { recursive: true });
    const dst = path.join('_drive-teste', primeiro.name.replace(/[\\/:*?"<>|]/g, '_'));
    await writeFile(dst, Buffer.from(await r.arrayBuffer()));
    console.log(`\nBaixado: ${dst} (${kb(primeiro.size)})`);
}
