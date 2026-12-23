// Portfólio: monta os cards a partir de cases/cases.json (gerado de media/, ver scripts/gerar-cases.mjs).
// Card: primeira foto da galeria (capa) e, no hover, o hero (horizontal), que
// entra na altura do card alinhada à esquerda e desliza até mostrar a foto
// inteira. É a mesma do topo da galeria: no clique, ela vira o topo da galeria
// aberta (match cut, View Transitions entre páginas).
(function () {
    var grid = document.getElementById('works');
    if (!grid) return;

    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text) n.textContent = text;
        return n;
    }
    function image(data, cls, opts) {
        var i = el('img', cls);
        i.src = data.src;
        i.width = data.w; i.height = data.h;
        i.alt = opts && opts.decorative ? '' : data.alt;
        i.loading = 'lazy';
        i.decoding = 'async';
        if (data.src540 && !(opts && opts.decorative)) {
            i.srcset = data.src540 + ' 540w, ' + data.src + ' ' + data.w + 'w';
            i.sizes = '(max-width: 700px) 90vw, 30vw';
        }
        return i;
    }

    function card(p, i) {
        var a = el('a', 'work work-link');
        a.href = 'galeria.html?p=' + p.slug;
        a.id = p.slug;
        a.style.animationDelay = (i * 120) + 'ms';
        a.setAttribute('aria-label', p.nome + ': abrir a galeria do projeto');

        var frame = el('div', 'work-img');
        frame.appendChild(image(p.capa, 'work-main'));
        var alt = image(p.hero, 'work-alt', { decorative: true });
        frame.appendChild(alt);

        var cap = el('div', 'work-cap');
        cap.appendChild(el('span', 'work-tag', p.tag));
        cap.appendChild(el('h3', null, p.nome));
        cap.appendChild(el('p', null, p.resumo));

        a.appendChild(frame);
        a.appendChild(cap);

        // Match cut: só a foto do card clicado ganha o nome da transição e fica
        // visível (como no hover) para a captura da página.
        a.addEventListener('click', function (e) {
            if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;   // nova aba: sem transição
            a.classList.add('is-open');
            alt.style.viewTransitionName = 'projeto-destaque';
            // trecho da foto visível no card, em % da foto (para a transição começar recortada)
            var r = alt.getBoundingClientRect(), f = frame.getBoundingClientRect();
            function pc(v, t) { return Math.max(0, v / t * 100).toFixed(2) + '%'; }
            var clip = 'inset(' + pc(f.top - r.top, r.height) + ' ' + pc(r.right - f.right, r.width) + ' ' +
                       pc(r.bottom - f.bottom, r.height) + ' ' + pc(f.left - r.left, r.width) + ')';
            try { sessionStorage.setItem('jl-matchcut', clip); } catch (err) {}
        });
        return a;
    }

    // Voltando pelo histórico, limpa o nome para não repetir em dois cards.
    window.addEventListener('pageshow', function () {
        grid.querySelectorAll('.work-alt').forEach(function (i) { i.style.viewTransitionName = ''; });
        grid.querySelectorAll('.is-open').forEach(function (a) { a.classList.remove('is-open'); });
    });

    fetch('cases/cases.json')
        .then(function (r) { return r.json(); })
        .then(function (data) {
            data.cases.forEach(function (p, i) { grid.appendChild(card(p, i)); });
            if (location.hash) {
                var target = document.getElementById(location.hash.slice(1));
                if (target) target.scrollIntoView();
            }
        })
        .catch(function () {
            grid.appendChild(el('p', 'works-error', 'Não foi possível carregar os projetos agora.'));
        });
})();
