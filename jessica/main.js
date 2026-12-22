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

// Seções de impacto (3 versões em teste). Todas têm as mesmas camadas:
// foto inteira > palavras > mesma foto sem fundo.
(function () {
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var EASE = 'cubic-bezier(.65, 0, .35, 1)';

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

    // ---- Teste 1: posição pelo scroll. O palco sobe a 30% da velocidade do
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

    // ---- "Vídeo" em partes: uma animação por tempo (Web Animations API) com um
    // trecho por parte. O scroll só decide até qual parte tocar: ao cruzar a
    // linha de uma parte ela toca; voltando pela linha, toca de trás pra frente.
    //   frames(ctx) -> { l: [x...], r: [x...], s: [scale...] }  (uma posição por fronteira)
    //   lines(vh, stageH) -> topo da seção (px) em que cada parte dispara
    function videoVersion(section, frames, lines, PART, GAP) {
        var el = parts(section);
        var anims = [], part = -1, goal = 0, watching = false, n = 0;
        function now() { return anims.length ? (anims[0].currentTime || 0) : 0; }
        function build() {
            var t = now();
            anims.forEach(function (a) { a.cancel(); });
            var w = el.stage.clientWidth;
            var f = frames({ section: section, el: el, w: w, h: el.stage.clientHeight, g: gutterOf(w),
                             wl: el.wordL.offsetWidth, wr: el.wordR.offsetWidth });
            n = f.l.length - 1;
            function x(v) { return { transform: 'translate3d(' + v + 'px,0,0)', easing: EASE }; }
            function sc(v) { return { transform: 'scale(' + v + ')', easing: EASE }; }
            var opts = { duration: PART * n, fill: 'both' };
            anims = [el.wordL.animate(f.l.map(x), opts), el.wordR.animate(f.r.map(x), opts)];
            for (var i = 0; i < el.photos.length; i++) anims.push(el.photos[i].animate(f.s.map(sc), opts));
            anims.forEach(function (a) { a.pause(); a.currentTime = Math.min(t, PART * n); });
            if (watching) go(goal, true);
        }
        function stop(at) { anims.forEach(function (a) { a.pause(); a.currentTime = at; }); watching = false; }
        function watch() {
            if (!watching) return;
            var t = now(), r = anims[0].playbackRate;
            if ((r > 0 && t >= goal) || (r < 0 && t <= goal) || anims[0].playState === 'finished') stop(goal);
            else requestAnimationFrame(watch);
        }
        function go(to, force) {
            goal = to;
            var t = now();
            if (!force && Math.abs(t - to) < 1) return stop(to);
            var rate = to > t ? 1 : -1;
            anims.forEach(function (a) { a.playbackRate = rate; a.play(); });
            if (!watching) { watching = true; requestAnimationFrame(watch); }
        }
        // Parte atual = quantas linhas o topo da seção já cruzou. Para voltar uma
        // parte, a seção precisa descer GAP px além da linha (evita vai e vem).
        function target(top) {
            var ls = lines(window.innerHeight, el.stage.clientHeight), p = 0;
            for (var i = 0; i < ls.length; i++) {
                var line = (part > i) ? ls[i] + GAP : ls[i];
                if (top <= line) p = i + 1;
            }
            return p;
        }
        function onScroll() {
            var p = target(section.getBoundingClientRect().top);
            if (p === part) return;
            var first = part === -1;
            part = p;
            if (first) stop(p * PART); else go(p * PART);
        }
        build();
        window.addEventListener('resize', build);
        if (document.fonts) document.fonts.ready.then(build);
        if (el.cut && !el.cut.complete) el.cut.addEventListener('load', build);
        if (reduced) { stop(PART * n); return; }
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }

    // ---- Teste 2: 2 partes. Saem dos lados, se escondem atrás dela (centro),
    // saem do outro lado.
    function twoParts(section) {
        videoVersion(section, function (c) {
            var mid = c.w * (parseFloat(getComputedStyle(section).getPropertyValue('--mid')) || 50) / 100;
            return {
                l: [c.g, mid - c.wl / 2, c.w - c.g - c.wl],
                r: [c.w - c.g - c.wr, mid - c.wr / 2, c.g],
                s: [1.08, 1.04, 1]
            };
        }, function (vh) { return [.35 * vh, .02 * vh]; }, 1300, .04 * window.innerHeight);
    }

    // Contorno da Jéssica na altura de cada palavra: lê a transparência do
    // recorte e converte para pixels do palco (object-fit: cover + escala).
    var alphaCache = {};
    function silhouette(c, word, scale) {
        var img = c.el.cut, src = img.currentSrc || img.src;
        if (!img.complete || !img.naturalWidth) return null;
        var data = alphaCache[src];
        if (!data) {
            try {
                var cw = 400, ch = Math.round(400 * img.naturalHeight / img.naturalWidth);
                var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
                var ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, cw, ch);
                data = alphaCache[src] = { a: ctx.getImageData(0, 0, cw, ch).data, w: cw, h: ch };
            } catch (e) { return null; }
        }
        var pos = getComputedStyle(img).objectPosition.split(' ').map(parseFloat);   // em %
        var k = Math.max(c.w / data.w, c.h / data.h);                                // cover
        var ox = (c.w - data.w * k) * pos[0] / 100, oy = (c.h - data.h * k) * pos[1] / 100;
        // faixa vertical da palavra (miolo das letras), no palco
        var top = word.offsetTop - word.offsetHeight / 2, hh = word.offsetHeight;
        var y0 = top + hh * .2, y1 = top + hh * .8;
        var minX = Infinity, maxX = -Infinity;
        for (var y = y0; y <= y1; y += 2) {
            var yu = (y - c.h / 2) / scale + c.h / 2;                // desfaz a escala (origem no centro)
            var iy = Math.round((yu - oy) / k);
            if (iy < 0 || iy >= data.h) continue;
            for (var ix = 0; ix < data.w; ix++) {
                if (data.a[(iy * data.w + ix) * 4 + 3] > 60) {
                    var sx = c.w / 2 + (ox + ix * k - c.w / 2) * scale;
                    if (sx < minX) minX = sx;
                    if (sx > maxX) maxX = sx;
                }
            }
        }
        return minX < maxX ? [minX, maxX] : null;
    }

    // ---- Teste 3: 3 partes.
    //   1. saem dos lados e param ao lado dela, perto;
    //   2. cruzam para o lado oposto, ainda perto dela;
    //   3. seguem se afastando até as bordas.
    // 1 e 2 ficam a um "clique" da rodinha de distância; a 3 termina por volta
    // de quando 10% da foto já passou pelo topo da tela.
    function threeParts(section) {
        var S = [1.08, 1.06, 1.04, 1];
        videoVersion(section, function (c) {
            var pad = Math.max(14, c.w * .018);
            function side(word, scale, fallbackHalf) {
                return silhouette(c, word, scale) || [c.w / 2 - c.w * fallbackHalf, c.w / 2 + c.w * fallbackHalf];
            }
            var maxL = c.w - c.g - c.wl, maxR = c.w - c.g - c.wr;
            function fit(v, max) { return Math.min(Math.max(v, c.g), max); }
            var l1 = side(c.el.wordL, S[1], .12), l2 = side(c.el.wordL, S[2], .12);
            var r1 = side(c.el.wordR, S[1], .14), r2 = side(c.el.wordR, S[2], .14);
            var L = [c.g, fit(l1[0] - pad - c.wl, maxL), fit(l2[1] + pad, maxL)];
            var R = [c.w - c.g - c.wr, fit(r1[1] + pad, maxR), fit(r2[0] - pad - c.wr, maxR)];
            // parte 3: até a borda; se já estiverem quase lá (telas estreitas), saem um pouco da tela
            L.push(Math.max(maxL, L[2] + c.w * .14));
            R.push(Math.min(c.g, R[2] - c.w * .14));
            return { l: L, r: R, s: S };
        }, function (vh, sh) {
            var notch = 100;                         // um clique da rodinha ≈ 100px
            var l1 = .5 * vh;
            // a parte 3 dispara quando a foto encosta no topo; com ~1s de
            // duração, termina perto de quando 10% dela já subiu
            return [l1, l1 - notch, 0];
        }, 1000, 40);
    }

    document.querySelectorAll('.impact-scroll').forEach(scrollVersion);
    if (!document.body.animate) return;
    document.querySelectorAll('.impact-two').forEach(twoParts);
    document.querySelectorAll('.impact-three').forEach(threeParts);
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
(function () {
    var box = document.querySelector('.quotes');
    if (!box) return;
    var track = box.querySelector('.quotes-track');
    var items = track.querySelectorAll('.quote');
    var count = box.querySelector('.quotes-count');
    var cur = 0, n = items.length;
    function pad(v) { return (v < 10 ? '0' : '') + v; }
    function show(i) {
        cur = (i + n) % n;
        track.style.transform = 'translate3d(' + (-(items[cur].offsetLeft - items[0].offsetLeft)) + 'px,0,0)';
        items.forEach(function (q, k) { q.classList.toggle('is-current', k === cur); });
        count.textContent = pad(cur + 1) + ' / ' + pad(n);
    }
    box.querySelector('.quotes-prev').addEventListener('click', function () { show(cur - 1); });
    box.querySelector('.quotes-next').addEventListener('click', function () { show(cur + 1); });
    items.forEach(function (q, k) { q.addEventListener('click', function () { if (k !== cur) show(k); }); });
    var x0 = null;
    track.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
    track.addEventListener('pointerup', function (e) {
        if (x0 === null) return;
        var dx = e.clientX - x0; x0 = null;
        if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
    });
    window.addEventListener('resize', function () { show(cur); });
    show(0);
})();
