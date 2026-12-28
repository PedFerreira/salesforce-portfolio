// Briefing: uma pergunta por vez. A próxima só aparece quando a atual está
// respondida. Segue com Enter, Tab ou o botão; volta com Shift+Tab ou "Voltar".
// O rascunho fica salvo neste navegador (localStorage) até o envio.
//
// Envio: POST para um Web App do Google Apps Script na conta Workspace do
// estúdio, que grava na planilha, cria um Google Doc e avisa por e-mail
// (ver scripts/briefing-apps-script.gs e docs/briefing.md).
(function () {
    'use strict';

    // ---- Configuração -------------------------------------------------------
    // URL do Web App (termina em /exec). Vazio = envio desligado (o cliente
    // ainda pode baixar as respostas em .txt).
    var ENDPOINT = '';
    // Chave pública do Cloudflare Turnstile (antispam). Vazio = sem widget.
    var TURNSTILE_SITE_KEY = '';
    var STORAGE = 'jl-briefing-v1';
    var WHATSAPP = 'https://wa.me/message/RYHF5ARPY2UOH1';

    var B = window.BRIEFING;
    var main = document.getElementById('bf-main');
    var count = document.getElementById('bf-count');
    var bar = document.getElementById('bf-bar');
    var back = document.getElementById('bf-back');
    var saved = document.getElementById('bf-saved');
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---- Roteiro: abertura, (seção, perguntas...)..., envio ------------------
    var steps = [{ kind: 'intro' }], total = 0;
    B.secoes.forEach(function (s, si) {
        steps.push({ kind: 'section', s: s, si: si });
        s.perguntas.forEach(function (q) {
            total++;
            // rascunho guardado pelo texto da pergunta: incluir ou reordenar perguntas não embaralha respostas
            steps.push({ kind: 'q', s: s, si: si, q: q, id: q.texto, n: total });
        });
    });
    steps.push({ kind: 'send' });

    var state = load() || { answers: {}, step: 0 };
    var cur = -1, screen = null, token = '';

    function load() {
        try { return JSON.parse(localStorage.getItem(STORAGE)); } catch (e) { return null; }
    }
    var saveTimer = 0;
    function save(flash) {
        try {
            localStorage.setItem(STORAGE, JSON.stringify(state));
            if (flash) {
                saved.textContent = 'Rascunho salvo neste navegador';
                clearTimeout(saveTimer);
                saveTimer = setTimeout(function () { saved.textContent = ''; }, 2200);
            }
        } catch (e) { /* modo privado sem storage: segue sem rascunho */ }
    }

    // ---- Utilidades ---------------------------------------------------------
    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function letter(i) { return String.fromCharCode(65 + i); }
    // título com máscara: o texto sobe de trás de uma linha invisível
    function masked(tag, cls, text) {
        var h = el(tag, cls), m = el('span', 'bf-mask'), i = el('span', 'bf-mask-in', text);
        m.appendChild(i); h.appendChild(m);
        return h;
    }
    // split text: cada palavra entra separada
    function split(tag, cls, text) {
        var h = el(tag, cls);
        text.split(' ').forEach(function (w, i) {
            var m = el('span', 'bf-word'), inner = el('span', null, w);
            inner.style.transitionDelay = (80 + i * 70) + 'ms';
            m.appendChild(inner); h.appendChild(m); h.appendChild(document.createTextNode(' '));
        });
        return h;
    }
    function button(label, cls) {
        var b = el('button', 'btn ' + (cls || 'btn-ink'), label);
        b.type = 'button';
        return b;
    }
    function autosize(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }

    // ---- Respostas ----------------------------------------------------------
    function valueText(q, v) {
        if (v == null) return '';
        if (q.tipo === 'curta' || q.tipo === 'longa') return String(v).trim();
        var list = q.tipo === 'unica' ? (v.v ? [v.v] : []) : (v.v || []).slice();
        var out = list.map(function (o) { return o === '__outro' ? 'Outro: ' + (v.outro || '').trim() : o; });
        return out.join('; ');
    }
    function check(q, v) {
        if (q.tipo === 'curta' || q.tipo === 'longa') {
            var t = (v || '').trim();
            if (!t) return 'Responda para seguir.';
            if (q.formato === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t)) return 'Confira o e-mail.';
            if (q.formato === 'telefone' && t.replace(/\D/g, '').length < 10) return 'Coloque o número com DDD.';
            return '';
        }
        var sel = q.tipo === 'unica' ? (v && v.v ? [v.v] : []) : (v && v.v) || [];
        if (!sel.length) return q.tipo === 'varias' ? 'Escolha ao menos uma opção.' : 'Escolha uma opção.';
        if (sel.indexOf('__outro') >= 0 && !(v.outro || '').trim()) return 'Escreva qual é a outra opção.';
        return '';
    }
    // primeira pergunta sem resposta válida (para não pular nenhuma)
    function firstOpen() {
        for (var i = 0; i < steps.length; i++) {
            var st = steps[i];
            if (st.kind === 'q' && check(st.q, state.answers[st.id])) return i;
        }
        return steps.length - 1;
    }

    // ---- Navegação ----------------------------------------------------------
    function go(i, dir) {
        i = Math.max(0, Math.min(i, steps.length - 1));
        // não deixa avançar além da primeira pergunta em aberto
        if (i > cur && i > firstOpen()) i = firstOpen();
        if (i === cur) return;
        var old = screen;
        cur = i;
        if (steps[i].kind !== 'intro') { state.step = i; save(); }
        screen = render(steps[i]);
        screen.classList.add(dir < 0 ? 'from-top' : 'from-bottom');
        main.appendChild(screen);
        if (old) {
            old.classList.add(dir < 0 ? 'leave-down' : 'leave-up');
            old.setAttribute('aria-hidden', 'true');
            setTimeout(function () { old.remove(); }, reduced ? 0 : 520);
        }
        requestAnimationFrame(function () { requestAnimationFrame(function () {
            screen.classList.add('is-in');
            var f = screen.querySelector('[data-focus]');
            if (f) f.focus({ preventScroll: true });
        }); });
        progress();
        back.hidden = i === 0 || steps[i].kind === 'done';
    }
    function next() { if (screen && screen._next) screen._next(); }
    function prev() { if (cur > 0) go(cur - 1, -1); }

    function progress() {
        var st = steps[cur], done = 0;
        steps.forEach(function (s) { if (s.kind === 'q' && !check(s.q, state.answers[s.id])) done++; });
        bar.style.transform = 'scaleX(' + (done / total) + ')';
        if (st.kind === 'q') count.textContent = pad(st.n) + ' / ' + total;
        else if (st.kind === 'section') count.textContent = 'Parte ' + pad(st.si + 1) + ' de ' + pad(B.secoes.length);
        else count.textContent = '';
    }

    // ---- Telas --------------------------------------------------------------
    function render(st) {
        var sc = el('section', 'bf-screen bf-screen--' + st.kind);
        var inner = el('div', 'bf-inner');
        sc.appendChild(inner);
        if (st.kind === 'intro') intro(sc, inner);
        else if (st.kind === 'section') section(sc, inner, st);
        else if (st.kind === 'q') question(sc, inner, st);
        else if (st.kind === 'send') send(sc, inner);
        else if (st.kind === 'done') done(sc, inner);
        return sc;
    }

    function intro(sc, inner) {
        inner.appendChild(el('p', 'index', 'Estúdio Jéssica Lima'));
        inner.appendChild(split('h1', 'bf-title', B.titulo));
        var body = el('div', 'bf-lead');
        B.abertura.forEach(function (p) { body.appendChild(el('p', null, p)); });
        var ul = el('ul', 'bf-tips');
        B.recomendacoes.forEach(function (r) { ul.appendChild(el('li', null, r)); });
        body.appendChild(ul);
        B.fechamentoAbertura.forEach(function (p) { body.appendChild(el('p', null, p)); });
        inner.appendChild(body);

        var actions = el('div', 'bf-actions');
        var started = Object.keys(state.answers).length > 0;
        var start = button(started ? 'Continuar de onde parei' : 'Começar');
        start.setAttribute('data-focus', '');
        start.addEventListener('click', next);
        actions.appendChild(start);
        if (started) {
            var reset = button('Recomeçar do zero', 'bf-link');
            reset.addEventListener('click', function () {
                if (!confirm('Apagar as respostas salvas neste navegador e começar de novo?')) return;
                state = { answers: {}, step: 0 }; save();
                cur = -1; go(1, 1);
            });
            actions.appendChild(reset);
        }
        actions.appendChild(el('p', 'bf-hint', 'Leva uns 30 minutos. Suas respostas ficam salvas neste navegador até o envio.'));
        inner.appendChild(actions);
        sc._next = function () { go(started ? Math.max(1, Math.min(state.step || 1, firstOpen())) : 1, 1); };
    }

    function section(sc, inner, st) {
        inner.appendChild(el('p', 'index', 'Parte ' + pad(st.si + 1)));
        inner.appendChild(split('h2', 'bf-title', st.s.titulo));
        if (st.s.nota) inner.appendChild(masked('p', 'bf-note', st.s.nota));
        var actions = el('div', 'bf-actions');
        var ok = button('Continuar');
        ok.setAttribute('data-focus', '');
        ok.addEventListener('click', next);
        actions.appendChild(ok);
        actions.appendChild(el('p', 'bf-hint', 'Enter ↵'));
        inner.appendChild(actions);
        sc._next = function () { go(cur + 1, 1); };
    }

    function question(sc, inner, st) {
        var q = st.q, id = st.id;
        var head = el('p', 'bf-eyebrow');
        head.appendChild(el('span', 'bf-num', pad(st.n)));
        head.appendChild(document.createTextNode(st.s.titulo));
        inner.appendChild(head);
        var label = masked('h2', 'bf-q', q.texto);
        label.id = 'q-' + st.n;
        inner.appendChild(label);
        if (q.dica) inner.appendChild(el('p', 'bf-help', q.dica));

        var field = el('div', 'bf-field');
        var err = el('p', 'bf-error');
        err.setAttribute('role', 'alert');
        var get;

        if (q.tipo === 'curta' || q.tipo === 'longa') {
            var input;
            if (q.tipo === 'longa') {
                input = el('textarea', 'bf-input bf-textarea');
                input.rows = 1;
                input.maxLength = 6000;
            } else {
                input = el('input', 'bf-input');
                input.type = q.formato === 'email' ? 'email' : q.formato === 'telefone' ? 'tel' : 'text';
                input.maxLength = 300;
                if (q.formato === 'email') input.autocomplete = 'email';
                if (q.formato === 'telefone') input.autocomplete = 'tel';
                if (q.chave === 'nome') input.autocomplete = 'name';
                if (q.chave === 'empresa') input.autocomplete = 'organization';
            }
            input.placeholder = 'Sua resposta';
            input.setAttribute('aria-labelledby', label.id);
            input.setAttribute('data-focus', '');
            input.value = state.answers[id] || '';
            input.addEventListener('input', function () {
                state.answers[id] = input.value;
                err.textContent = '';
                if (q.tipo === 'longa') autosize(input);
                save(true);
                progress();
            });
            input.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); next(); }
                else if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); next(); }
                else if (e.key === 'Tab' && e.shiftKey) { e.preventDefault(); prev(); }
            });
            field.appendChild(input);
            if (q.tipo === 'longa') requestAnimationFrame(function () { autosize(input); });
            get = function () { return input.value; };
        } else {
            var multi = q.tipo === 'varias';
            var v = state.answers[id] || { v: multi ? [] : '', outro: '' };
            var list = el('div', 'bf-options' + (q.opcoes.length > 8 ? ' is-grid' : ''));
            list.setAttribute('role', multi ? 'group' : 'radiogroup');
            list.setAttribute('aria-labelledby', label.id);
            var opts = q.opcoes.slice();
            if (q.outro) opts.push('__outro');
            var other = el('input', 'bf-input bf-other');
            other.type = 'text'; other.maxLength = 300;
            other.placeholder = 'Qual?';
            other.setAttribute('aria-label', 'Outra opção');
            other.value = v.outro || '';

            var buttons = opts.map(function (o, i) {
                var b = el('button', 'bf-opt');
                b.type = 'button';
                b.setAttribute('role', multi ? 'checkbox' : 'radio');
                if (i < 26) b.appendChild(el('span', 'bf-key', letter(i)));   // atalho só de A a Z
                b.appendChild(el('span', 'bf-opt-label', o === '__outro' ? 'Outro' : o));
                b.addEventListener('click', function () { pick(o); });
                list.appendChild(b);
                return b;
            });
            function selected(o) { return multi ? v.v.indexOf(o) >= 0 : v.v === o; }
            function paint() {
                buttons.forEach(function (b, i) {
                    var on = selected(opts[i]);
                    b.classList.toggle('is-on', on);
                    b.setAttribute('aria-checked', on ? 'true' : 'false');
                    if (!multi) b.tabIndex = on || (!v.v && i === 0) ? 0 : -1;
                });
                other.hidden = !selected('__outro');
            }
            function pick(o) {
                if (multi) {
                    var k = v.v.indexOf(o);
                    if (k >= 0) v.v.splice(k, 1); else v.v.push(o);
                } else v.v = o;
                state.answers[id] = v;
                err.textContent = '';
                paint(); save(true); progress();
                if (o === '__outro' && selected(o)) { other.focus(); return; }
                // escolha única: segue sozinho, com um respiro para ver a marcação
                if (!multi) setTimeout(function () { if (screen === sc) next(); }, reduced ? 0 : 380);
            }
            other.addEventListener('input', function () { v.outro = other.value; state.answers[id] = v; err.textContent = ''; save(true); progress(); });
            other.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey)) { e.preventDefault(); e.stopPropagation(); next(); }
            });
            // atalhos: letra escolhe a opção; setas andam entre elas
            list.addEventListener('keydown', function (e) {
                var i = buttons.indexOf(document.activeElement);
                if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); buttons[Math.min(i + 1, buttons.length - 1)].focus(); }
                else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); buttons[Math.max(i - 1, 0)].focus(); }
            });
            sc.addEventListener('keydown', function (e) {
                if (e.target === other || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
                var i = e.key.toUpperCase().charCodeAt(0) - 65;
                if (i >= 0 && i < 26 && i < buttons.length) { e.preventDefault(); buttons[i].focus(); pick(opts[i]); }
            });
            field.appendChild(list);
            field.appendChild(other);
            paint();
            var first = buttons.filter(function (b, i) { return selected(opts[i]); })[0] || buttons[0];
            first.setAttribute('data-focus', '');
            get = function () { return v; };
        }
        field.appendChild(err);
        inner.appendChild(field);

        var actions = el('div', 'bf-actions');
        var ok = button(st.n === total ? 'Concluir' : 'OK');
        ok.addEventListener('click', next);
        actions.appendChild(ok);
        actions.appendChild(el('p', 'bf-hint', q.tipo === 'longa'
            ? 'Enter ↵ para seguir · Shift + Enter para quebrar linha'
            : q.tipo === 'curta' ? 'Enter ↵ ou Tab para seguir'
            : q.tipo === 'varias' ? 'Marque quantas quiser (clique ou letra) · Enter ↵ para seguir'
            : 'Clique ou use a letra da opção'));
        inner.appendChild(actions);

        sc._next = function () {
            var msg = check(q, get());
            if (msg) {
                err.textContent = msg;
                field.classList.remove('is-shake'); void field.offsetWidth; field.classList.add('is-shake');
                var f = sc.querySelector('[data-focus]'); if (f) f.focus();
                return;
            }
            state.answers[id] = get(); save();
            go(cur + 1, 1);
        };
    }

    function collect() {
        var out = [], resumo = {};
        steps.forEach(function (st) {
            if (st.kind !== 'q') return;
            var a = valueText(st.q, state.answers[st.id]);
            out.push({ secao: st.s.titulo, pergunta: st.q.texto, resposta: a });
            if (st.q.chave) resumo[st.q.chave] = a;
        });
        return { respostas: out, resumo: resumo };
    }

    function send(sc, inner) {
        inner.appendChild(el('p', 'index', 'Tudo pronto'));
        inner.appendChild(split('h2', 'bf-title', 'Obrigada pelo seu tempo'));
        inner.appendChild(el('p', 'bf-lead', 'Você respondeu todas as perguntas. Se quiser revisar alguma, use “Voltar”. Quando estiver tudo certo, é só enviar.'));
        var hp = el('input', 'bf-hp');                   // armadilha para robôs (fica invisível)
        hp.type = 'text'; hp.name = 'website'; hp.tabIndex = -1; hp.autocomplete = 'off';
        hp.setAttribute('aria-hidden', 'true');
        inner.appendChild(hp);
        var widget = el('div', 'bf-turnstile');
        inner.appendChild(widget);
        var status = el('p', 'bf-error');
        status.setAttribute('role', 'alert');
        var actions = el('div', 'bf-actions');
        var ok = button('Enviar briefing');
        ok.setAttribute('data-focus', '');
        var dl = button('Baixar minhas respostas', 'bf-link');
        actions.appendChild(ok);
        actions.appendChild(dl);
        inner.appendChild(status);
        inner.appendChild(actions);
        dl.addEventListener('click', download);
        if (TURNSTILE_SITE_KEY && ENDPOINT) turnstile(widget);

        var busy = false;
        ok.addEventListener('click', function () {
            if (busy) return;
            if (!ENDPOINT) {
                status.textContent = 'O envio ainda não está ativo. Baixe suas respostas e mande para o estúdio pelo WhatsApp.';
                return;
            }
            if (TURNSTILE_SITE_KEY && !token) { status.textContent = 'Aguarde a verificação de segurança terminar.'; return; }
            busy = true; ok.disabled = true; ok.textContent = 'Enviando…'; status.textContent = '';
            var data = collect();
            var body = JSON.stringify({
                v: 1, website: hp.value, token: token,
                resumo: data.resumo, respostas: data.respostas
            });
            var ctrl = window.AbortController ? new AbortController() : null;
            var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 30000);
            // text/plain evita o "preflight" de CORS (o Apps Script não responde a OPTIONS)
            fetch(ENDPOINT, { method: 'POST', body: body, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctrl && ctrl.signal, redirect: 'follow', referrerPolicy: 'no-referrer' })
                .then(function (r) { return r.json(); })
                .then(function (res) {
                    clearTimeout(timer);
                    if (!res || !res.ok) throw new Error(res && res.erro || 'falha');
                    steps.push({ kind: 'done' });
                    go(steps.length - 1, 1);
                    // só depois de trocar de tela: go() não deixa pular perguntas em aberto
                    try { localStorage.removeItem(STORAGE); } catch (e) {}
                    state = { answers: {}, step: 0 };
                })
                .catch(function () {
                    clearTimeout(timer);
                    busy = false; ok.disabled = false; ok.textContent = 'Tentar de novo';
                    status.innerHTML = '';
                    status.appendChild(document.createTextNode('Não foi possível enviar agora. Suas respostas continuam salvas aqui. Tente de novo em instantes, ou baixe as respostas e mande pelo '));
                    var a = el('a', null, 'WhatsApp'); a.href = WHATSAPP; a.target = '_blank'; a.rel = 'noopener';
                    status.appendChild(a); status.appendChild(document.createTextNode('.'));
                    if (window.turnstile && widget.firstChild) { token = ''; window.turnstile.reset(widget); }
                });
        });
        sc._next = function () { ok.click(); };
    }

    function turnstile(box) {
        function draw() {
            window.turnstile.render(box, {
                sitekey: TURNSTILE_SITE_KEY, theme: 'light', language: 'pt-br',
                callback: function (t) { token = t; },
                'expired-callback': function () { token = ''; },
                'error-callback': function () { token = ''; }
            });
        }
        if (window.turnstile) return draw();
        window.__bfTurnstile = draw;
        var s = document.createElement('script');
        s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__bfTurnstile';
        s.async = true;
        document.head.appendChild(s);
    }

    function download() {
        var d = collect(), lines = [B.titulo.toUpperCase(), 'Estúdio Jéssica Lima', ''], last = '';
        d.respostas.forEach(function (r) {
            if (r.secao !== last) { lines.push('', '== ' + r.secao.toUpperCase() + ' ==', ''); last = r.secao; }
            lines.push(r.pergunta, '→ ' + (r.resposta || '(sem resposta)'), '');
        });
        var blob = new Blob([lines.join('\r\n')], { type: 'text/plain;charset=utf-8' });
        var a = el('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'briefing-' + ((d.resumo.empresa || 'respostas').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'respostas') + '.txt';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    }

    function done(sc, inner) {
        inner.appendChild(el('p', 'index', 'Briefing enviado'));
        inner.appendChild(split('h2', 'bf-title', 'Recebemos a sua história'));
        var body = el('div', 'bf-lead');
        B.agradecimento.forEach(function (p) { body.appendChild(el('p', null, p)); });
        inner.appendChild(body);
        bar.style.transform = 'scaleX(1)';
        sc._next = function () {};
    }

    // ---- Teclado global -----------------------------------------------------
    document.addEventListener('keydown', function (e) {
        if (!screen || e.defaultPrevented) return;
        var t = e.target, typing = t.matches && t.matches('input, textarea');
        if (e.key === 'Enter' && !typing && !e.shiftKey) {
            // escolha única: Enter marca a opção (e ela segue sozinha);
            // várias: Enter segue (marcar é com clique, espaço ou letra)
            if (t.classList && t.classList.contains('bf-opt')) {
                if (steps[cur].q.tipo === 'varias') { e.preventDefault(); next(); }
                return;
            }
            if (t.tagName === 'BUTTON') return;   // o próprio clique do botão age
            e.preventDefault(); next();
        } else if (e.key === 'Tab' && !typing && steps[cur].kind === 'section' && !e.shiftKey) {
            e.preventDefault(); next();
        } else if (e.key === 'Tab' && e.shiftKey && !typing && steps[cur].kind === 'section') {
            e.preventDefault(); prev();
        }
    });
    back.addEventListener('click', prev);

    go(0, 1);
})();
