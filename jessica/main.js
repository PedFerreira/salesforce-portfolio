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

// Seções de impacto: as palavras se cruzam atrás da Jéssica conforme o scroll.
// p = 0 quando o topo da seção entra pela base da tela; p = 1 quando a seção
// ocupa a tela inteira (topo da seção no topo da tela). Nesse ponto a palavra
// da esquerda chegou à margem direita e a da direita à margem esquerda.
// As duas fotos (fundo e recorte) recebem a mesma transformação, para o
// recorte continuar encaixado. Só transform; suavizado por lerp.
(function () {
    var sections = Array.prototype.slice.call(document.querySelectorAll('.impact'));
    if (!sections.length) return;
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var items = sections.map(function (el) {
        return {
            el: el,
            wordL: el.querySelector('.impact-word-l'),
            wordR: el.querySelector('.impact-word-r'),
            photos: el.querySelectorAll('.impact-bg, .impact-cut'),
            zoom: el.classList.contains('impact-c') ? 0.18 : 0.06,
            cur: 0, target: 0, first: true,
            w: 0, wl: 0, wr: 0, gutter: 0
        };
    });

    function measureSizes() {
        items.forEach(function (it) {
            it.w = it.el.clientWidth;
            it.wl = it.wordL.offsetWidth;
            it.wr = it.wordR.offsetWidth;
            it.gutter = parseFloat(getComputedStyle(it.el.querySelector('.impact-tag') || it.el).left) || 24;
        });
    }

    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

    function render(it) {
        var p = it.cur, g = it.gutter;
        var xl = g + (it.w - 2 * g - it.wl) * p;          // esquerda -> direita
        var xr = (it.w - g - it.wr) - (it.w - 2 * g - it.wr) * p; // direita -> esquerda
        it.wordL.style.transform = 'translate3d(' + xl + 'px,0,0)';
        it.wordR.style.transform = 'translate3d(' + xr + 'px,0,0)';
        var s = 'scale(' + (1 + it.zoom * (1 - p)) + ')';
        for (var i = 0; i < it.photos.length; i++) it.photos[i].style.transform = s;
    }

    if (reduced) {
        var still = function () { measureSizes(); items.forEach(function (it) { it.cur = 1; render(it); }); };
        still();
        window.addEventListener('resize', still);
        if (document.fonts) document.fonts.ready.then(still);
        return;
    }

    var running = false;
    function tick() {
        var moving = false;
        items.forEach(function (it) {
            var k = it.first ? 1 : 0.16;
            it.first = false;
            it.cur += (it.target - it.cur) * k;
            if (Math.abs(it.target - it.cur) > 0.0005) moving = true; else it.cur = it.target;
            render(it);
        });
        if (moving) requestAnimationFrame(tick); else running = false;
    }

    function onScroll() {
        var vh = window.innerHeight;
        items.forEach(function (it) {
            it.target = clamp((vh - it.el.getBoundingClientRect().top) / vh);
        });
        if (!running) { running = true; requestAnimationFrame(tick); }
    }

    function onResize() { measureSizes(); onScroll(); }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    if (document.fonts) document.fonts.ready.then(onResize);
    onResize();
})();
