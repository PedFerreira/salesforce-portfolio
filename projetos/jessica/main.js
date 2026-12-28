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
            f.appendChild(el('blockquote', 'quote-text', d.texto));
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
            a.setAttribute('aria-label', c.nome + ': ver a galeria do projeto');
            var left = document.createElement('span'); left.className = 'case-left';
            var thumbs = document.createElement('span'); thumbs.className = 'case-thumbs';
            thumbs.setAttribute('aria-hidden', 'true');
            c.thumbs.forEach(function (src) {
                var i = document.createElement('img');
                i.src = src; i.width = 100; i.height = 65; i.alt = ''; i.loading = 'lazy';
                thumbs.appendChild(i);
            });
            left.appendChild(thumbs);
            var name = document.createElement('span'); name.className = 'case-name'; name.textContent = c.nome;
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
