# Projetos

Cada projeto do portfólio vive numa pasta própria e é publicado em `pedroferreira.site/<nome>/`.
A montagem do site está em `scripts/montar-site.sh`.

| Pasta | Endereço | O que é | Antes de publicar |
|---|---|---|---|
| `poker/` | `/poker/` | Planning Poker (Next.js + Supabase) | `npm run build` dentro da pasta; publica `out/` |
| `barber/` | `/barber/` | Site da barbearia Casa Navalha (HTML/CSS/JS) | – |
| `jessica/` | `/jessica/` | Site do Estúdio Jéssica Lima (HTML/CSS/JS) | `npm run jessica`, na raiz |

## Padrão para os próximos projetos

```
projetos/<nome>/
  index.html ...      o site em si: tudo aqui é publicado em /<nome>/
  img/, fonts/        arquivos fixos do site, já otimizados, servidos como estão
  media/              (opcional) FONTE de conteúdo: fotos originais e fichas de texto,
                      que um script converte antes de publicar. Nunca é publicada.
  scripts/            (opcional) scripts do projeto, como o gerador da media/. Nunca é publicada.
  docs/               (opcional) planos e documentação. Nunca é publicada.
```

- **`img/` ou `media/`:** `img/` guarda o que o site usa direto (logo, foto da home). `media/` guarda o que precisa ser processado ou que muda com frequência (os cases da Jéssica, por exemplo).
- **Projetos com framework (como o Next.js do Poker):** seguem a estrutura do próprio framework. A pasta de arquivos fixos deles é `public/`.
- **Cuidado com mídia:** toda mídia fica no repositório. Nada é lido de serviços externos para montar os sites.
