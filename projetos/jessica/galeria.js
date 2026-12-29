// Galeria de um projeto: preenche o modelo a partir de cases/cases.json
// (?p=slug), monta o carrossel de ponta a ponta, a grade de fotos e o depoimento.
(function () {
    var params = new URLSearchParams(location.search);
    var slug = (params.get('p') || '').replace(/[^a-z0-9-]/g, '');
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function $(id) { return document.getElementById(id); }
    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text) n.textContent = text;
        return n;
    }
    function img(d, cls, decorative) {
        var i = el('img', cls);
        i.src = d.src; i.width = d.w; i.height = d.h;
        i.alt = decorative ? '' : d.alt;
        i.loading = 'lazy'; i.decoding = 'async';
        return i;
    }

    fetch('cases/cases.json')
        .then(function (r) { return r.json(); })
        .then(function (data) {
            var list = data.cases;
            var idx = Math.max(0, list.findIndex(function (p) { return p.slug === slug; }));
            render(list[idx], list[(idx + 1) % list.length]);
        })
        .catch(function () { $('g-nome').textContent = 'Projeto não encontrado'; });

    function render(p, next) {
        document.title = p.nome + ' · Estúdio Jéssica Lima';
        var hero = $('g-hero-img');
        if (hero.getAttribute('src') !== p.hero.src) hero.src = p.hero.src;
        hero.width = p.hero.w; hero.height = p.hero.h;
        hero.alt = p.hero.alt;
        $('g-tag').textContent = p.tag;
        $('g-nome').textContent = p.nome;
        var text = $('g-texto');
        p.apresentacao.forEach(function (t, i) { text.appendChild(el('p', i === 0 ? 'g-lead' : null, t)); });
        var ul = $('g-entregas');
        p.entregas.forEach(function (e) { ul.appendChild(el('li', null, e)); });
        $('g-next').href = 'galeria.html?p=' + next.slug;
        $('g-next-nome').textContent = next.nome;
        if (p.carrossel && p.carrossel.length) carousel(p.carrossel);
        else $('g-track').parentElement.hidden = true;
        grid(p.galeria);
        if (p.depoimento) {
            $('g-quote-texto').textContent = p.depoimento.texto;
            var n = p.depoimento.texto.length;          // longo: letra menor (como na home)
            if (n > 180) $('g-quote-texto').classList.add(n > 360 ? 'is-muito-longo' : 'is-longo');
            $('g-quote-nome').textContent = p.depoimento.nome;
            $('g-quote-papel').textContent = p.depoimento.papel;
            $('g-quote').hidden = false;
        }
    }

    // ---- Carrossel de ponta a ponta ----
    // Anda devagar sozinho. Com o mouse em cima, acelera para o lado em que o
    // cursor está (lado direito: a fila anda para a esquerda, revelando o que
    // vem; lado esquerdo: volta). Velocidade suavizada, sem trancos.
    function carousel(photos) {
        var track = $('g-track');
        var box = track.parentElement;
        for (var k = 0; k < 3; k++) {
            photos.forEach(function (d) {
                var f = el('figure', 'g-slide');
                var i = img(d, null, k > 0);
                i.loading = 'eager';           // entram pela lateral: carregar já
                f.appendChild(i);
                if (k > 0) f.setAttribute('aria-hidden', 'true');
                track.appendChild(f);
            });
        }
        if (reduced) { box.classList.add('is-static'); return; }

        var BASE = 28, MAX = 320;          // px/s
        var x = 0, v = -BASE, goal = -BASE, dir = -1, last = 0, setW = 0, visible = true, raf = 0;
        function measure() { setW = track.scrollWidth / 3; }
        measure();
        window.addEventListener('resize', measure);
        track.querySelectorAll('img').forEach(function (i) { i.addEventListener('load', measure); });

        box.addEventListener('mousemove', function (e) {
            var r = box.getBoundingClientRect();
            var rel = ((e.clientX - r.left) / r.width) * 2 - 1;       // -1 (esq) a 1 (dir)
            if (Math.abs(rel) < .12) { goal = dir * BASE; return; }   // centro: ritmo calmo
            dir = rel > 0 ? -1 : 1;
            goal = dir * (BASE + (MAX - BASE) * Math.min(1, (Math.abs(rel) - .12) / .88));
        });
        box.addEventListener('mouseleave', function () { goal = dir * BASE; });

        function frame(t) {
            var dt = last ? Math.min(.05, (t - last) / 1000) : 0;
            last = t;
            v += (goal - v) * Math.min(1, dt * 2.6);                   // aceleração suave
            x += v * dt;
            if (setW) { while (x <= -setW) x += setW; while (x > 0) x -= setW; }
            track.style.transform = 'translate3d(' + x + 'px,0,0)';
            raf = visible ? requestAnimationFrame(frame) : 0;
        }
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (en) {
                visible = en[0].isIntersecting;
                if (visible && !raf) { last = 0; raf = requestAnimationFrame(frame); }
            }).observe(box);
        } else {
            raf = requestAnimationFrame(frame);
        }
    }

    // ---- Grade de ponta a ponta ----
    // Cada linha tem uma quantidade de colunas (padrão fixo, que se repete), e
    // dentro da linha cada foto ocupa largura proporcional ao seu formato:
    // o resultado são fotos de vários tamanhos, sem sobras nas laterais.
    var COLS = [2, 3, 1, 3, 2, 4];
    function grid(photos) {
        var wrap = $('g-grid'), i = 0, r = 0;
        while (i < photos.length) {
            var n = Math.min(COLS[r++ % COLS.length], photos.length - i);
            var row = el('div', 'g-row');
            row.dataset.cols = n;
            photos.slice(i, i + n).forEach(function (d) {
                var f = el('figure');
                // proporção x100: com um item só na linha, crescimento < 1 deixaria sobra
                f.style.setProperty('--ar', Math.round(d.w / d.h * 100));
                f.appendChild(img(d));
                row.appendChild(f);
            });
            wrap.appendChild(row);
            i += n;
        }
    }
})();
