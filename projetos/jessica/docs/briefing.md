# Briefing do cliente

Página oculta `briefing.html`. Não tem link em nenhuma página do site e está fora dos buscadores (`noindex`). A Jéssica manda o link direto para cada cliente.

- **Endereço:** hoje `https://pedroferreira.site/jessica/briefing.html`; depois da migração, o mesmo caminho no domínio dela.
- **Perguntas:** `briefing-perguntas.js`. São as mesmas do Google Forms "Briefing estratégico de marca", divididas em 12 partes.
- **Tela e lógica:** `briefing.js` e `briefing.css`.
- **Recebimento:** `scripts/briefing-apps-script.gs`, um Web App do Google Apps Script que roda na conta Workspace dela.

## Para onde vão as respostas

Cada envio vira:
1. uma linha na planilha **Briefings do site**, com uma coluna por pergunta;
2. um **Google Doc** legível, na pasta **Briefings do site** do Drive dela;
3. um **e-mail** de aviso, com o resumo e os links. Responder ao e-mail responde direto ao cliente.

Enquanto o envio não estiver configurado, o site oferece "Baixar minhas respostas" (.txt). O mesmo vale se o envio falhar. O rascunho fica salvo no navegador do cliente até o envio dar certo.

### Por que Apps Script

Comparação feita com os critérios do projeto:

| Opção | Segurança | Manutenção | Escala | Custo |
|---|---|---|---|---|
| **Apps Script no Workspace dela (escolhida)** | Dados ficam só na conta dela, sem chave de serviço. Turnstile, armadilha para robôs, limite por hora e tamanho máximo. | Um arquivo; ela já lê planilha e Doc | Muito acima do necessário (milhares de linhas; e-mail: 1.500/dia no Workspace) | R$ 0 (já paga o Workspace) |
| Supabase (como o Planning Poker) | Bom, com RLS só de inserção | Precisa de painel para ler as respostas e de outro serviço para o e-mail. O plano grátis pausa o projeto após 7 dias sem uso. | Alta | R$ 0 a US$ 25/mês |
| Cloudflare Worker + D1 + e-mail | Muito bom | Exige a migração para a Cloudflare antes. Também precisa de painel para ler. | Alta | R$ 0 |
| Serviço de formulário (Formspree etc.) | Dados em terceiro | Mínima | Limitada no plano grátis | US$ 10+/mês |

Na fase 2 (área do cliente na Cloudflare), dá para trocar o destino para um Worker sem mexer na página. Basta mudar `ENDPOINT` em `briefing.js`.

## Instalação (uma vez, na conta Workspace da Jéssica)

1. Entrar em https://script.google.com com a conta do estúdio e clicar em **Novo projeto**. Dar o nome "Briefing do site".
2. Apagar o conteúdo de `Código.gs` e colar o conteúdo de `scripts/briefing-apps-script.gs`. Salvar.
3. No seletor de funções, escolher **configurar** e clicar em **Executar**. Autorizar o acesso quando pedir (planilhas, documentos, Drive, e-mail e chamadas externas). Isso cria a pasta e a planilha "Briefings do site".
4. **Configurações do projeto** (engrenagem) > **Propriedades do script**:
   - `AVISAR_EMAIL`: e-mail que recebe os avisos. A função configurar já coloca o da conta.
   - `TURNSTILE_SECRET`: a chave **secreta** do Turnstile (passo 6).
   - `HOSTS`: `pedroferreira.site`, e depois o domínio dela, separados por vírgula.
5. **Implantar** > **Nova implantação** > tipo **App da Web**:
   - Executar como: **Eu**.
   - Quem pode acessar: **Qualquer pessoa**.
   - Copiar a URL que termina em `/exec` e colar em `ENDPOINT`, no topo de `briefing.js`.
   - Se "Qualquer pessoa" não aparecer, o administrador do Workspace precisa liberar o compartilhamento de Web Apps fora do domínio, no Admin Console > Apps > Google Workspace > Drive e Documentos > Configurações de compartilhamento.
6. **Turnstile (antispam):** no painel da Cloudflare, em Turnstile > Add widget, adicionar os domínios `pedroferreira.site` e `localhost`, depois o domínio dela, no modo "Managed".
   - A chave **pública** (site key) vai em `TURNSTILE_SITE_KEY`, em `briefing.js`.
   - A **secreta** vai só na propriedade `TURNSTILE_SECRET` do script (passo 4).
   - Nunca colocar a chave secreta no repositório.
7. Fazer um envio de teste pelo site e conferir a planilha, o Doc e o e-mail. Apagar a linha de teste depois.

Ao mudar o código do script depois, use **Implantar** > **Gerenciar implantações** > editar > **Nova versão**. Assim a URL continua a mesma.

## Editar perguntas

- Basta editar `briefing-perguntas.js`.
- Uma pergunta nova ganha uma coluna nova na planilha automaticamente.
- Mudar o texto de uma pergunta também cria uma coluna nova; a antiga fica com as respostas anteriores.
- Mudanças nas perguntas invalidam rascunhos em andamento só nas perguntas alteradas. As outras respostas continuam salvas.

## Segurança: o que existe e o que não existe

- **Oculta ≠ protegida.** Quem tiver o link consegue abrir. Enquanto o repositório for público no GitHub, o caminho também aparece lá. Isso não é problema, porque o formulário só recebe dados e não mostra nada de ninguém. O risco real é spam, e para isso existem:
  - o Turnstile, verificado no servidor;
  - a armadilha para robôs;
  - o limite de 20 envios por hora;
  - os limites de tamanho.
- As respostas nunca ficam no site nem no GitHub. Elas vão direto para a conta do estúdio.
- O rascunho fica no `localStorage` do navegador do cliente e é apagado no envio. Em computador compartilhado, "Recomeçar do zero" também apaga.
- Textos que começam com `=`, `+`, `-` ou `@` são gravados como texto, para não virarem fórmula na planilha.
- Não mandamos e-mail de confirmação para o cliente. Como o endereço seria digitado no formulário, isso permitiria usar o site para mandar e-mail para qualquer pessoa.
