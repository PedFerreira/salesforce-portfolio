/**
 * Recebe o briefing do site (briefing.html) e guarda tudo na conta Google
 * Workspace do estúdio:
 *   1. uma linha na planilha "Briefings do site" (uma coluna por pergunta);
 *   2. um Google Doc legível por briefing, na pasta "Briefings do site";
 *   3. um e-mail de aviso com o resumo e os links.
 *
 * Instalação e manutenção: docs/briefing.md. Nada aqui é secreto; a chave
 * secreta do Turnstile fica nas Propriedades do script, nunca no código.
 *
 * Propriedades do script (Configurações do projeto > Propriedades do script):
 *   AVISAR_EMAIL       e-mail que recebe o aviso (obrigatória)
 *   TURNSTILE_SECRET   chave secreta do Cloudflare Turnstile (recomendada)
 *   HOSTS              domínios aceitos no Turnstile, separados por vírgula
 *                      (ex.: pedroferreira.site,estudiojessicalima.com.br)
 *   PLANILHA_ID, PASTA_ID  preenchidas sozinhas pela função configurar()
 */

var LIMITE_POR_HORA = 20;        // trava contra enxurrada de envios
var MAX_RESPOSTAS = 150;
var MAX_TEXTO = 6000;
var MAX_CORPO = 300000;          // bytes

/** Rode uma vez pelo editor: cria a planilha e a pasta e guarda os IDs. */
function configurar() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('PLANILHA_ID')) {
    var ss = SpreadsheetApp.create('Briefings do site');
    ss.getSheets()[0].setName('Respostas').appendRow(['Recebido em']);
    ss.getSheets()[0].setFrozenRows(1);
    props.setProperty('PLANILHA_ID', ss.getId());
  }
  if (!props.getProperty('PASTA_ID')) {
    var pasta = DriveApp.createFolder('Briefings do site');
    props.setProperty('PASTA_ID', pasta.getId());
    DriveApp.getFileById(props.getProperty('PLANILHA_ID')).moveTo(pasta);
  }
  if (!props.getProperty('AVISAR_EMAIL')) {
    props.setProperty('AVISAR_EMAIL', Session.getEffectiveUser().getEmail());
  }
  Logger.log('Planilha: https://docs.google.com/spreadsheets/d/' + props.getProperty('PLANILHA_ID'));
}

function doGet() {
  return json({ ok: true, servico: 'briefing' });
}

function doPost(e) {
  try {
    var corpo = e && e.postData && e.postData.contents;
    if (!corpo || corpo.length > MAX_CORPO) return json({ ok: false, erro: 'tamanho' });
    var d = JSON.parse(corpo);

    // robô preencheu o campo invisível: finge sucesso e descarta
    if (d.website) return json({ ok: true });

    var respostas = validar(d.respostas);
    if (!respostas) return json({ ok: false, erro: 'dados' });

    var props = PropertiesService.getScriptProperties();
    var secret = props.getProperty('TURNSTILE_SECRET');
    if (secret && !turnstileOk(secret, String(d.token || ''), props.getProperty('HOSTS'))) {
      return json({ ok: false, erro: 'verificacao' });
    }
    if (!dentroDoLimite()) return json({ ok: false, erro: 'limite' });

    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    var quando = new Date(), docUrl, linha;
    try {
      linha = gravarPlanilha(props.getProperty('PLANILHA_ID'), quando, respostas);
      docUrl = criarDoc(props.getProperty('PASTA_ID'), quando, d.resumo || {}, respostas);
    } finally {
      lock.releaseLock();
    }
    avisar(props.getProperty('AVISAR_EMAIL'), d.resumo || {}, respostas, docUrl, props.getProperty('PLANILHA_ID'), linha);
    return json({ ok: true });
  } catch (err) {
    console.error(err);
    return json({ ok: false, erro: 'interno' });
  }
}

function validar(lista) {
  if (!Array.isArray(lista) || !lista.length || lista.length > MAX_RESPOSTAS) return null;
  var out = [];
  for (var i = 0; i < lista.length; i++) {
    var r = lista[i] || {};
    var p = texto(r.pergunta, 500), s = texto(r.secao, 200), a = texto(r.resposta, MAX_TEXTO);
    if (!p) return null;
    out.push({ secao: s, pergunta: p, resposta: a });
  }
  return out;
}
function texto(v, max) { return String(v == null ? '' : v).replace(/\u0000/g, '').trim().slice(0, max); }

function turnstileOk(secret, token, hosts) {
  if (!token) return false;
  var r = UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'post', payload: { secret: secret, response: token }, muteHttpExceptions: true
  });
  var res = JSON.parse(r.getContentText() || '{}');
  if (!res.success) return false;
  if (hosts) {
    var ok = hosts.split(',').map(function (h) { return h.trim().toLowerCase(); });
    if (ok.indexOf(String(res.hostname || '').toLowerCase()) < 0) return false;
  }
  return true;
}

function dentroDoLimite() {
  var cache = CacheService.getScriptCache();
  var chave = 'envios-' + Utilities.formatDate(new Date(), 'UTC', 'yyyyMMddHH');
  var n = Number(cache.get(chave) || 0) + 1;
  cache.put(chave, String(n), 3600);
  return n <= LIMITE_POR_HORA;
}

// Evita que um texto começando com = + - @ vire fórmula na planilha.
function seguro(v) { return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }

function gravarPlanilha(id, quando, respostas) {
  var aba = SpreadsheetApp.openById(id).getSheets()[0];
  var cab = aba.getRange(1, 1, 1, Math.max(1, aba.getLastColumn())).getValues()[0];
  var linha = new Array(cab.length).fill('');
  linha[0] = quando;
  respostas.forEach(function (r) {
    var col = cab.indexOf(r.pergunta);
    if (col < 0) {                               // pergunta nova: cria a coluna
      cab.push(r.pergunta);
      col = cab.length - 1;
      aba.getRange(1, col + 1).setValue(r.pergunta);
      linha.push('');
    }
    linha[col] = seguro(r.resposta);
  });
  aba.appendRow(linha);
  return aba.getLastRow();
}

function criarDoc(pastaId, quando, resumo, respostas) {
  var nome = 'Briefing · ' + (texto(resumo.empresa, 120) || texto(resumo.nome, 120) || 'sem nome') +
             ' · ' + Utilities.formatDate(quando, 'America/Sao_Paulo', 'dd/MM/yyyy');
  var doc = DocumentApp.create(nome);
  var body = doc.getBody();
  body.appendParagraph('Briefing estratégico de marca').setHeading(DocumentApp.ParagraphHeading.TITLE);
  body.appendParagraph('Recebido em ' + Utilities.formatDate(quando, 'America/Sao_Paulo', "dd/MM/yyyy 'às' HH:mm"));
  var secao = null;
  respostas.forEach(function (r) {
    if (r.secao !== secao) {
      secao = r.secao;
      body.appendParagraph(secao).setHeading(DocumentApp.ParagraphHeading.HEADING1);
    }
    body.appendParagraph(r.pergunta).setHeading(DocumentApp.ParagraphHeading.HEADING3);
    body.appendParagraph(r.resposta || '(sem resposta)');
  });
  doc.saveAndClose();
  if (pastaId) DriveApp.getFileById(doc.getId()).moveTo(DriveApp.getFolderById(pastaId));
  return doc.getUrl();
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function avisar(para, resumo, respostas, docUrl, planilhaId, linha) {
  if (!para) return;
  var empresa = texto(resumo.empresa, 120), nome = texto(resumo.nome, 120);
  var email = texto(resumo.email, 200), whats = texto(resumo.whatsapp, 60);
  var html = '<div style="font-family:Arial,sans-serif;color:#232323;max-width:640px">' +
    '<p style="font-size:18px;margin:0 0 12px">Novo briefing recebido pelo site</p>' +
    '<p style="margin:0 0 16px"><b>' + esc(nome || '-') + '</b> · ' + esc(empresa || '-') + '<br>' +
    esc(email || '-') + ' · ' + esc(whats || '-') + '</p>' +
    '<p style="margin:0 0 24px"><a href="' + esc(docUrl) + '">Abrir o briefing (Google Docs)</a> · ' +
    '<a href="https://docs.google.com/spreadsheets/d/' + esc(planilhaId) + '/edit#gid=0&range=A' + linha + '">Ver na planilha</a></p>';
  var secao = null;
  respostas.forEach(function (r) {
    if (r.secao !== secao) { secao = r.secao; html += '<h3 style="margin:24px 0 8px;color:#7D6856">' + esc(secao) + '</h3>'; }
    html += '<p style="margin:0 0 2px"><b>' + esc(r.pergunta) + '</b></p>' +
            '<p style="margin:0 0 12px;white-space:pre-wrap">' + esc(r.resposta || '-') + '</p>';
  });
  html += '</div>';
  var opcoes = { to: para, subject: 'Briefing: ' + (empresa || nome || 'novo cliente'), htmlBody: html, name: 'Site · Estúdio Jéssica Lima' };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) opcoes.replyTo = email;
  MailApp.sendEmail(opcoes);
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
