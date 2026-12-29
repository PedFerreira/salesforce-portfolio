// Depoimento longo ganha letra menor: ' is-longo' (> 180 caracteres) ou ' is-muito-longo' (> 360).
function tamanhoDepoimento(t) { return t.length > 360 ? ' is-muito-longo' : t.length > 180 ? ' is-longo' : ''; }

// cases/cases.json (gerado de media/): uma busca só, usada pelos cases e depoimentos da home.
var casesJson = (function () {
    var p = null;
    return function () {
        if (!p) p = fetch('cases/cases.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
        return p;
    };
})();

// Estúdio Jéssica Lima: header, menu mobile e revelação suave ao rolar.
(function () {
    var root = document.documentElement;
    var body = document.body;
    var header = document.getElementById('header');
    var menuBtn = document.getElementById('menu-btn');
    var nav = document.getElementById('nav');

    var year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();

    function onScroll() {
        header.classList.toggle('scrolled', window.scrollY > 24);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    function setMenu(open) {
        body.classList.toggle('menu-open', open);
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    }
    menuBtn.addEventListener('click', function () {
        setMenu(!body.classList.contains('menu-open'));
    });
    nav.addEventListener('click', function (e) {
        if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') setMenu(false);
    });

    if (!('IntersectionObserver' in window)) return;
    root.classList.add('js');
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('in');
                io.unobserve(entry.target);
            }
        });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
})();

// Seção de impacto. Camadas:
// foto inteira > palavras > mesma foto sem fundo.
(function () {
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function gutterOf(w) { return Math.min(64, Math.max(22.4, w * .05)); }   // = --gutter: clamp(1.4rem, 5vw, 4rem)
    function parts(section) {
        return {
            stage: section.querySelector('.impact-stage'),
            wordL: section.querySelector('.impact-word-l'),
            wordR: section.querySelector('.impact-word-r'),
            photos: section.querySelectorAll('.impact-bg, .impact-cut'),
            cut: section.querySelector('.impact-cut')
        };
    }

    // Posição pelo scroll. O palco sobe a 30% da velocidade do
    // scroll enquanto as palavras cruzam, depois segue o scroll normal.
    function scrollVersion(section) {
        var el = parts(section);
        var SLOW = 0.3, START = 0.4, AFTER = 0.1;
        var w = 0, wl = 0, wr = 0, g = 0, travel = 0, cur = 0, target = 0, first = true, running = false;
        function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
        function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
        function measure() {
            w = el.stage.clientWidth; wl = el.wordL.offsetWidth; wr = el.wordR.offsetWidth; g = gutterOf(w);
            travel = Math.max(0, section.offsetHeight - el.stage.offsetHeight);
        }
        function draw(p) {
            var t = ease(p);
            el.wordL.style.transform = 'translate3d(' + (g + (w - 2 * g - wl) * t) + 'px,0,0)';
            el.wordR.style.transform = 'translate3d(' + ((w - g - wr) - (w - 2 * g - wr) * t) + 'px,0,0)';
            var s = 'scale(' + (1.06 - .06 * t) + ')';
            for (var i = 0; i < el.photos.length; i++) el.photos[i].style.transform = s;
        }
        if (reduced) {
            var still = function () { measure(); draw(1); };
            still(); window.addEventListener('resize', still);
            if (document.fonts) document.fonts.ready.then(still);
            return;
        }
        function tick() {
            cur += (target - cur) * (first ? 1 : 0.18); first = false;
            if (Math.abs(target - cur) < 0.0004) { cur = target; running = false; } else requestAnimationFrame(tick);
            draw(cur);
        }
        function onScroll() {
            var vh = window.innerHeight, top = section.getBoundingClientRect().top;
            var y = Math.min(Math.max(-top * (1 - SLOW), 0), travel);
            el.stage.style.transform = 'translate3d(0,' + y + 'px,0)';
            var release = -travel / (1 - SLOW), a = START * vh, b = release - AFTER * vh;
            target = clamp((a - top) / (a - b));
            if (!running) { running = true; requestAnimationFrame(tick); }
        }
        function onResize() { measure(); onScroll(); }
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize);
        if (document.fonts) document.fonts.ready.then(onResize);
        onResize();
    }

    document.querySelectorAll('.impact-scroll').forEach(scrollVersion);
})();

// Método: a coluna do título desce junto com as etapas, mais devagar que elas,
// e termina alinhada ao fim delas; daí em diante as duas sobem juntas.
// Posição direta do scroll (sem suavização), como um parallax.
(function () {
    var method = document.querySelector('.method');
    var aside = method && method.querySelector('.method-aside');
    if (!aside) return;
    var mq = window.matchMedia('(min-width: 861px)');
    var START = .6;   // alinhadas no começo quando o topo do método está a 60% da tela
    var END = .35;    // e no fim quando o fim das etapas chega a 35% da tela
    function update() {
        var travel = method.offsetHeight - aside.offsetHeight;
        if (!mq.matches || travel <= 0) { aside.style.transform = ''; return; }
        var vh = window.innerHeight, top = method.getBoundingClientRect().top;
        var p = (START * vh - top) / (method.offsetHeight + (START - END) * vh);
        p = p < 0 ? 0 : p > 1 ? 1 : p;
        aside.style.transform = 'translate3d(0,' + (travel * p).toFixed(1) + 'px,0)';
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
})();

// Depoimentos: um por vez, com um pedaço do próximo à direita. Clique no
// pedaço (ou nas setas, ou arraste no celular) para rodar; do último volta ao primeiro.
// Os textos vêm do DEPOIMENTO de cada case (cases/cases.json); sem depoimentos, a seção fica oculta.
(function () {
    var box = document.querySelector('.quotes');
    if (!box) return;
    var track = box.querySelector('.quotes-track');
    var count = box.querySelector('.quotes-count');
    var items = [], cur = 0, n = 0;

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text) e.textContent = text;
        return e;
    }
    function pad(v) { return (v < 10 ? '0' : '') + v; }
    function show(i) {
        cur = (i + n) % n;
        track.style.transform = 'translate3d(' + (-(items[cur].offsetLeft - items[0].offsetLeft)) + 'px,0,0)';
        items.forEach(function (q, k) { q.classList.toggle('is-current', k === cur); });
        count.textContent = pad(cur + 1) + ' / ' + pad(n);
    }
    function start(list) {
        list.forEach(function (d, k) {
            var f = el('figure', 'quote');
            f.appendChild(el('blockquote', 'quote-text' + tamanhoDepoimento(d.texto), d.texto));
            var by = el('figcaption', 'quote-by');
            by.appendChild(el('strong', null, d.nome));
            if (d.papel) by.appendChild(el('span', null, d.papel));
            f.appendChild(by);
            f.addEventListener('click', function () { if (k !== cur) show(k); });
            track.appendChild(f);
        });
        items = Array.prototype.slice.call(track.children);
        n = items.length;
        if (!n) return;
        box.hidden = false;
        box.querySelector('.quotes-nav').hidden = n < 2;
        box.querySelector('.quotes-prev').addEventListener('click', function () { show(cur - 1); });
        box.querySelector('.quotes-next').addEventListener('click', function () { show(cur + 1); });
        var x0 = null;
        track.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
        track.addEventListener('pointerup', function (e) {
            if (x0 === null) return;
            var dx = e.clientX - x0; x0 = null;
            if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
        });
        window.addEventListener('resize', function () { show(cur); });
        show(0);
    }
    casesJson().then(function (d) {
        start(d.cases.filter(function (c) { return c.depoimento; }).map(function (c) { return c.depoimento; }));
    }).catch(function () {});
})();

// Cases da home: os marcados com CASE_DESTAQUE:TRUE, com 3 miniaturas cada.
(function () {
    var list = document.getElementById('cases-list');
    if (!list) return;
    casesJson().then(function (d) {
        d.cases.filter(function (c) { return c.destaqueHome; }).forEach(function (c) {
            var li = document.createElement('li');
            var a = document.createElement('a');
            a.className = 'case';
            a.href = 'galeria.html?p=' + encodeURIComponent(c.slug);
            a.setAttribute('aria-label', (c.nomeCurto || c.nome) + ': ver a galeria do projeto');
            var left = document.createElement('span'); left.className = 'case-left';
            var thumbs = document.createElement('span'); thumbs.className = 'case-thumbs';
            thumbs.setAttribute('aria-hidden', 'true');
            c.thumbs.forEach(function (src) {
                var i = document.createElement('img');
                i.src = src; i.width = 100; i.height = 65; i.alt = ''; i.loading = 'lazy';
                thumbs.appendChild(i);
            });
            left.appendChild(thumbs);
            var name = document.createElement('span'); name.className = 'case-name'; name.textContent = c.nomeCurto || c.nome;
            a.appendChild(left); a.appendChild(name);
            li.appendChild(a); list.appendChild(li);
        });
        if (list.children.length) document.getElementById('cases').hidden = false;
    }).catch(function () {});
})();


// Proteção das imagens (dissuasão, não bloqueio absoluto: o navegador sempre
// recebe os arquivos, e print pelo celular ou por outro aparelho não é detectável).
//   - sem menu do botão direito, arrastar ou "salvar imagem" em fotos;
//   - Ctrl/Cmd+S e impressão bloqueados;
//   - tela preta ao apertar Print Screen, ao segurar Win/Cmd+Shift (atalhos
//     de recorte) e sempre que a janela perde o foco (ferramenta de captura aberta).
(function () {
    var shield = document.createElement('div');
    shield.className = 'shield';
    shield.setAttribute('aria-hidden', 'true');
    shield.innerHTML = '<span>© Estúdio Jéssica Lima</span>';
    document.body.appendChild(shield);
    var timer = 0;
    function show(ms) {
        clearTimeout(timer);
        document.documentElement.classList.add('is-shielded');
        if (ms) timer = setTimeout(hide, ms);
    }
    function hide() { clearTimeout(timer); document.documentElement.classList.remove('is-shielded'); }

    function isMedia(t) { return t && t.closest && t.closest('img, picture, video, canvas, .impact-stage, .work-img, .g-hero, .g-grid'); }
    document.addEventListener('contextmenu', function (e) { if (isMedia(e.target)) e.preventDefault(); });
    document.addEventListener('dragstart', function (e) { if (isMedia(e.target)) e.preventDefault(); });

    document.addEventListener('keydown', function (e) {
        var k = (e.key || '').toLowerCase();
        if ((e.ctrlKey || e.metaKey) && (k === 's' || k === 'p')) { e.preventDefault(); return; }
        if (k === 'printscreen') { show(1500); return; }
        if ((e.metaKey || k === 'meta' || k === 'os') && e.shiftKey) show();   // Win+Shift+S, Cmd+Shift+3/4/5
    });
    document.addEventListener('keyup', function (e) {
        var k = (e.key || '').toLowerCase();
        if (k === 'printscreen') {
            show(1500);
            // tenta apagar a captura da área de transferência (só funciona com a página em foco)
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText('').catch(function () {});
        } else if (!e.metaKey && !e.shiftKey && document.hasFocus()) hide();
    });
    window.addEventListener('blur', function () { show(); });
    window.addEventListener('focus', function () { hide(); });
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) show(); else if (document.hasFocus()) hide();
    });
    // Ao sair, a página fica escondida (escudo ligado) e o navegador a guarda assim
    // no cache de voltar/avançar. Ao voltar, ela é restaurada sem novo carregamento:
    // desligar o escudo aqui.
    window.addEventListener('pageshow', function (e) { if (e.persisted) hide(); });
    window.addEventListener('beforeprint', function () { show(); });
    window.addEventListener('afterprint', function () { if (document.hasFocus()) hide(); });
})();

// Chegada por link com âncora vinda de outra página (ex.: "Orçamento" -> index.html#contato).
// O navegador salta para a âncora logo no início, mas o conteúdo acima ainda cresce
// (lista de cases, fotos), e a página parava em outra seção. Enquanto a página
// cresce nos primeiros segundos, e se a pessoa ainda não rolou, volta para a âncora.
(function () {
    var id = decodeURIComponent(location.hash.slice(1));
    var target = id && document.getElementById(id);
    if (!target || !('ResizeObserver' in window)) return;
    var mexeu = false;
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (e) {
        window.addEventListener(e, function () { mexeu = true; }, { once: true, passive: true });
    });
    function ir() { if (!mexeu) target.scrollIntoView({ behavior: 'instant', block: 'start' }); }
    var ro = new ResizeObserver(ir);
    ro.observe(document.body);
    window.addEventListener('load', ir);
    setTimeout(function () { ro.disconnect(); }, 4000);
})();

// Instagram (home): a faixa de lançamentos corre devagar para a esquerda e para
// com o mouse em cima ou com foco no teclado. Movimento reduzido: rolagem manual.
(function () {
    var track = document.querySelector('.ig-track');
    if (!track) return;
    var box = track.parentElement;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { box.classList.add('is-static'); return; }
    var originais = Array.prototype.slice.call(track.children);
    originais.forEach(function (li) {                       // cópia para o laço sem emenda
        var c = li.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        c.querySelector('a').tabIndex = -1;
        track.appendChild(c);
    });
    var x = 0, v = 0, alvo = -32, last = 0, setW = 0, raf = 0, visivel = false;
    function medir() { setW = track.scrollWidth / 2; }
    medir();
    window.addEventListener('resize', medir);
    track.querySelectorAll('img').forEach(function (i) { i.addEventListener('load', medir); });
    box.addEventListener('mouseenter', function () { alvo = 0; });
    box.addEventListener('mouseleave', function () { alvo = -32; });
    box.addEventListener('focusin', function () { alvo = 0; });
    box.addEventListener('focusout', function () { alvo = -32; });
    function frame(t) {
        var dt = last ? Math.min(.05, (t - last) / 1000) : 0;
        last = t;
        v += (alvo - v) * Math.min(1, dt * 3);
        x += v * dt;
        if (setW) { while (x <= -setW) x += setW; while (x > 0) x -= setW; }
        track.style.transform = 'translate3d(' + x + 'px,0,0)';
        raf = visivel ? requestAnimationFrame(frame) : 0;
    }
    new IntersectionObserver(function (en) {
        visivel = en[0].isIntersecting;
        if (visivel && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    }).observe(box);
})();

// Trajetória (sobre): blocos [data-paises]. Cada um alterna o país no título
// (com a lista embaixo marcando o atual) quando está na tela. O bloco com
// .journey-num conta os anos desde 2017; o bloco com [data-mapa] carrega
// img/mapa.svg e destaca o país atual, com uma linha saindo do Brasil.
(function () {
    var blocos = document.querySelectorAll('[data-paises]');
    if (!blocos.length) return;
    var reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var svgTexto = null;
    function mapaSvg() {
        if (!svgTexto) svgTexto = fetch('img/mapa.svg').then(function (r) { return r.ok ? r.text() : ''; });
        return svgTexto;
    }
    function pos(svg, iso) {
        var g = svg.querySelector('#pino-' + iso);
        var m = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(g.getAttribute('transform'));
        return [Number(m[1]), Number(m[2])];
    }

    blocos.forEach(function (sec) {
        var word = sec.querySelector('.journey-word');
        var itens = Array.prototype.slice.call(sec.querySelectorAll('.journey-list li'));
        var num = sec.querySelector('.journey-num');
        var caixaMapa = sec.querySelector('[data-mapa]');
        var svg = null, rota = null, k = 0, timer = 0;

        function mostrarNoMapa() {
            if (!svg) return;
            var iso = itens[k].dataset.iso;
            svg.querySelectorAll('.is-on').forEach(function (n) { n.classList.remove('is-on'); });
            var pais = svg.querySelector('#mapa-' + iso), pino = svg.querySelector('#pino-' + iso);
            if (pais) pais.classList.add('is-on');
            if (pino) pino.classList.add('is-on');
            // linha do Brasil até o país (arco); no próprio Brasil, sem linha
            if (iso === 'BRA') { rota.setAttribute('d', ''); return; }
            var o = pos(svg, 'BRA'), d = pos(svg, iso);
            var mx = (o[0] + d[0]) / 2, my = (o[1] + d[1]) / 2, dist = Math.hypot(d[0] - o[0], d[1] - o[1]);
            rota.setAttribute('d', 'M' + o[0] + ' ' + o[1] + 'Q' + mx + ' ' + (my - dist * .35) + ' ' + d[0] + ' ' + d[1]);
            var len = rota.getTotalLength();
            rota.style.transition = 'none';
            rota.style.strokeDasharray = len; rota.style.strokeDashoffset = reduzido ? 0 : len;
            void rota.getBoundingClientRect();
            rota.style.transition = '';
            rota.style.strokeDashoffset = 0;
        }
        function marcar() {
            itens.forEach(function (li, j) { li.classList.toggle('is-on', j === k); });
            mostrarNoMapa();
        }
        function proximo() {
            k = (k + 1) % itens.length;
            word.classList.add('is-out');
            setTimeout(function () {
                word.textContent = itens[k].dataset.p;
                word.classList.remove('is-out'); word.classList.add('is-in');
                void word.offsetWidth;                          // aplica a posição de entrada
                word.classList.remove('is-in');
                marcar();
            }, 225);
        }

        if (caixaMapa) mapaSvg().then(function (t) {
            if (!t) return;
            caixaMapa.innerHTML = t;
            svg = caixaMapa.querySelector('svg');
            rota = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            rota.setAttribute('class', 'mapa-rota');
            svg.insertBefore(rota, svg.querySelector('.mapa-pinos'));
            mostrarNoMapa();
        });

        var anos = num ? new Date().getFullYear() - Number(num.dataset.desde) : 0;
        if (reduzido) { if (num) num.textContent = anos; marcar(); return; }   // sem troca automática
        new IntersectionObserver(function (en) {
            if (!en[0].isIntersecting) { clearInterval(timer); timer = 0; return; }
            if (num && !num.dataset.contou) {
                num.dataset.contou = '1';
                var t0 = performance.now(), dur = 1600;
                (function passo(t) {
                    var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
                    num.textContent = Math.round(anos * e);
                    if (p < 1) requestAnimationFrame(passo);
                })(t0);
            }
            marcar();
            if (!timer) timer = setInterval(proximo, 1300);
        }, { threshold: .3 }).observe(sec);
    });
})();

// "N anos" calculado a partir do ano de fundação (2017), para não envelhecer no texto.
document.querySelectorAll('[data-anos-desde]').forEach(function (el) {
    el.textContent = new Date().getFullYear() - Number(el.dataset.anosDesde);
});
