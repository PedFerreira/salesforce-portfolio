# Área do cliente: arquitetura e segurança

Estudo de 28/12/2026. Substitui a seção 3 de [arquitetura-portfolio.md](arquitetura-portfolio.md), que indicava o Supabase.

**Objetivo:** o cliente da Jéssica entra no site e baixa os arquivos do projeto que comprou. Os arquivos ficam no Google Drive dela, numa pasta geral com uma subpasta por cliente.

**Requisitos:**
1. **Isolamento.** Um cliente nunca vê nem baixa dados de outro, mesmo tentando: trocando endereços, repetindo requisições ou adivinhando IDs.
2. **Disponibilidade.** A área funciona a qualquer hora, sem "acordar" serviço e sem depender de um servidor nosso.
3. **Diretrizes do projeto:** segurança, escalabilidade, manutenção e custo.

## 1. Opções avaliadas

Notas de 1 (pior) a 5 (melhor).

| Opção | Login | Segurança | Disponib. | Manutenção | Escala | Custo/mês |
|---|---|---|---|---|---|---|
| **A. Cloudflare Worker + D1 + código por e-mail (recomendada)** | Código de 6 dígitos por e-mail, feito por nós | 4 | 5 | 4 | 5 | **US$ 5** (Workers Paid) |
| B. Worker + Supabase Auth | Supabase (senha, link mágico) | 5 | 4 | 4 | 5 | US$ 30 (Supabase Pro US$ 25 + Workers US$ 5) |
| C. Worker + Cloudflare Access | Tela da Cloudflare com código por e-mail | 5 | 5 | 5 | 2 | US$ 0 até 50 usuários; depois US$ 7 **por usuário** |
| D. Compartilhar a pasta do Drive direto com o cliente | Conta Google do cliente | 4 | 5 | 3 | 3 | US$ 0 |

**Por que A:**
- **B** é o login mais maduro, mas tem três pontos fracos:
  - US$ 25/mês para poucas dezenas de clientes;
  - um fornecedor a mais;
  - banco numa região só (São Paulo). O plano grátis não serve: pausa o projeto após uma semana sem uso, e cliente da Jéssica entra raramente.
- **C** é o mais seguro sem escrever código de login, mas cada cliente vira um "usuário" da Cloudflare:
  - acima de 50, a cobrança passa a ser de US$ 7 por usuário/mês;
  - a tela de login é da Cloudflare, não do site.
  - Ela continua ótima para a **área administrativa** da Jéssica (seção 5), que tem um usuário só.
- **D** é o que muitas agências fazem e funciona como plano B. Mas:
  - o cliente sai do site;
  - precisa de conta Google, ou de um código por e-mail, se o Workspace permitir visitantes;
  - cada liberação e revogação é manual, pasta a pasta.
- **A**:
  - fica tudo na Cloudflare, para onde já vamos migrar;
  - não tem cobrança por usuário e nada "dorme";
  - a tela de login é do site.
  - O preço é escrever o login. Ele é pequeno (código por e-mail e sessão) e segue o padrão da seção 3, com testes.

## 2. Arquitetura (opção A)

```
Domínio da Jéssica (ex.: estudiojessicalima.com.br), na Cloudflare
│
├─ /                site público (arquivos estáticos; já existe)
├─ /cliente/        telas da área do cliente (estáticas: entrar, meus projetos)
└─ /api/*           Worker "area-do-cliente"
                      ├─ D1 (banco SQLite da Cloudflare): clientes, projetos, sessões, códigos, downloads
                      ├─ Email Service da Cloudflare: envia o código de acesso
                      ├─ Turnstile: anti-robô na tela de entrar
                      └─ Google Drive API (conta de serviço, só leitura)
                            └─ Drive compartilhado "Entregas de clientes"
                                 ├─ ohani/          (pasta do projeto)
                                 └─ renata-ravanello/
```

**Fluxo:**
1. **Entrar.** O cliente digita o e-mail em `/cliente/` e passa pelo Turnstile.
   - Se o e-mail estiver cadastrado e ativo, o Worker envia um **código de 6 dígitos**, válido por 10 minutos.
   - A resposta é sempre a mesma, exista o e-mail ou não. Assim ninguém descobre quem é cliente.
2. **Confirmar.** O cliente digita o código e o Worker cria uma **sessão**: um cookie que o JavaScript não lê e que só vale nesse domínio.
3. **Meus projetos.** O Worker lista os projetos **daquele** cliente, a partir da sessão. O ID do cliente nunca vem da tela.
4. **Arquivos.** Ao abrir um projeto, o Worker confere que o projeto é do cliente e só então lista a pasta correspondente no Drive.
5. **Download.** O Worker repete a checagem do projeto e confirma que o arquivo está dentro da pasta dele. Depois busca o arquivo no Drive e repassa ao navegador.
   - O cliente nunca vê o link do Drive nem a chave.
   - Todo download fica registrado.

**Por que código e não link mágico:**
- Antivírus de e-mail corporativo (Outlook, Gmail Workspace) "clicam" nos links para verificar, e isso gastaria um link de uso único.
- Um código digitado não tem esse problema, e o cliente não precisa criar nem lembrar senha.

### Banco (D1)

```
clientes   id, nome, email (único, minúsculo), ativo, criado_em
projetos   id, cliente_id → clientes, nome, drive_pasta_id, acesso_ate (opcional), criado_em
codigos    email, codigo_hash, expira_em, tentativas
sessoes    id_hash, cliente_id, expira_em, criada_em, ultimo_uso
downloads  id, cliente_id, projeto_id, arquivo_id, arquivo_nome, em, ip_hash
```

Um cliente pode ter vários projetos (comprou identidade e depois papelaria, por exemplo). A pasta do Drive é guardada pelo **ID**, não pelo nome: renomear a pasta não quebra nada.

## 3. Segurança: como garantimos que um cliente não vê o do outro

**Isolamento (o requisito principal):**
1. **Quem é o cliente:** sai sempre da sessão, no servidor. Nenhuma rota aceita `cliente_id` vindo do navegador.
2. **Em toda rota com projeto:** a consulta é `WHERE id = ? AND cliente_id = <da sessão>`. Projeto de outro cliente responde **404**, igual a um projeto que não existe, para não confirmar que ele existe.
3. **Em todo download**, o Worker confere duas coisas:
   - que o projeto é do cliente;
   - que o arquivo pedido é descendente da pasta daquele projeto, subindo pelos "pais" do arquivo no Drive.

   Isso impede baixar outro arquivo trocando o ID na URL (o ataque clássico, chamado IDOR).
4. **Testes automáticos de isolamento,** rodando antes de todo deploy, com dois clientes de teste. O cliente A tenta, com a própria sessão:
   - listar os projetos de B;
   - abrir um projeto de B;
   - baixar um arquivo de B;
   - baixar um arquivo de fora das pastas.

   Tudo precisa dar 404. Se algum passar, o deploy para.

**Login e sessão:**
- **Código de acesso:**
  - 6 dígitos, gerado com `crypto.getRandomValues`;
  - guardado só como **hash** e de uso único;
  - expira em 10 minutos;
  - aceita no máximo 5 tentativas, e depois precisa pedir um novo.
- **Limites de pedidos:** por e-mail (3 códigos a cada 15 minutos) e por IP, com o limitador do próprio Worker, além do Turnstile.
- **Cookie da sessão:** `__Host-sessao` com `HttpOnly; Secure; SameSite=Lax; Path=/`.
  - Ele vale só no domínio da Jéssica.
  - O banco guarda só o hash do valor do cookie.
- **Validade da sessão:** 30 dias de inatividade e 90 dias no máximo. "Sair" apaga a sessão no servidor.
- **Revogar acesso:** desativar o cliente encerra todas as sessões dele na hora.
- **Formulários:** POST só é aceito com `Origin` igual ao domínio, o que protege contra CSRF. Respostas com CSP rígida e cabeçalhos de segurança, já planejados na migração.

**Chaves e acesso ao Drive:**
- **Conta de serviço com papel Leitor** só no drive compartilhado "Entregas de clientes". Mesmo que a chave vaze, ninguém apaga nem altera nada, e nada fora desse drive fica exposto.
- **A chave da conta de serviço é segredo do Worker** (`wrangler secret put`). Ela nunca vai para o repositório, o navegador ou o log.
- **Acesso geral da pasta:** "Restrito". Nada de "qualquer pessoa com o link".

**LGPD:**
- **Dados guardados:** só nome e e-mail do cliente, mais o registro de downloads com o IP em hash.
- **Retenção:** apagar códigos vencidos todo dia e sessões vencidas toda semana. Guardar o registro de downloads por 12 meses.
- **Aviso:** um aviso de privacidade curto na tela de entrar.

## 4. Disponibilidade

| Parte | Como fica de pé |
|---|---|
| Telas e Worker | Rede da Cloudflare (centenas de cidades). Não há servidor nosso para cair nem para atualizar. |
| Banco D1 | Gerenciado. Tem cópia para leitura em outras regiões e volta no tempo de até 30 dias no plano pago (Time Travel). |
| E-mail do código | Email Service da Cloudflare. Se falhar, a Jéssica pode liberar por WhatsApp (envio manual do código pelo painel). |
| Arquivos (Drive) | **É a dependência externa.** Se a API do Drive falhar, a lista e o download falham com uma mensagem clara e o WhatsApp da Jéssica. |

**Etapa futura, se precisar:**
- Uma rotina agendada (Cron do Worker) copia as pastas de entrega do Drive para um **bucket privado do R2**, e o download passa a sair do R2, com link que expira em minutos.
- Isso tira o Drive do caminho e acelera arquivos grandes.
- A Jéssica continua usando só o Drive.
- **Custo:** 10 GB grátis, depois US$ 0,015 por GB/mês, sem custo de tráfego.

## 5. Área administrativa da Jéssica

`/admin/` é protegida pelo **Cloudflare Access**: só o e-mail dela entra, com código ou login Google. É grátis, porque é um usuário só. Lá ela:
- cadastra o cliente (nome, e-mail);
- cria o projeto e cola o link da pasta do Drive; o painel extrai o ID e confere que a pasta está dentro do drive compartilhado;
- desativa o cliente ou define até quando o acesso vale;
- vê os downloads.

Sem esse painel, a mesma coisa pode ser feita por uma planilha do Workspace dela, lida pelo Worker. Isso é mais simples de começar e menos seguro de manter.

## 6. Custo

| Item | Custo |
|---|---|
| Workers Paid (Worker, D1, limitador, Email Service com 3.000 e-mails/mês) | US$ 5/mês (~R$ 30) |
| Cloudflare Access para a Jéssica | US$ 0 (até 50 usuários) |
| Turnstile | US$ 0 |
| Google Workspace e Drive | já pagos |
| R2 (só se a etapa futura for feita) | US$ 0 até 10 GB |

O site público continua grátis. Os US$ 5 entram quando a área do cliente for ao ar. O Email Service não existe no plano grátis para destinatários quaisquer.

## 7. Pré-requisitos e etapas

**Antes de começar:**
1. Migração para a Cloudflare ([migracao-cloudflare.md](../../../docs/migracao-cloudflare.md)), com o **domínio da Jéssica**.
   - A área fica no domínio dela, não em `pedroferreira.site`. O cookie e a marca são dela, e o e-mail sai do domínio dela.
2. Drive compartilhado "Entregas de clientes" e conta de serviço, testados com `npm run drive:teste`. Isso já pode ser feito.
3. No DNS do domínio dela: registros do Email Service (SPF, DKIM), **sem** quebrar os do Google Workspace.

**Etapas:**

| # | Entrega | Esforço |
|---|---|---|
| 1 | Teste do Drive com a conta de serviço | 0,5 dia |
| 2 | Worker + D1: esquema, login por código, sessão, testes de isolamento | 2 a 3 dias |
| 3 | Listagem e download do Drive, com checagem de pasta e registro | 1 a 2 dias |
| 4 | Telas `/cliente/` (entrar, código, meus projetos, arquivos) no visual do site | 1 a 2 dias |
| 5 | `/admin/` com Cloudflare Access | 1 a 2 dias |
| 6 | Revisão de segurança (checklist OWASP ASVS nível 1) e teste com um cliente real | 1 dia |

## 8. Decisões que dependem da Jéssica

- **Quanto tempo o cliente mantém acesso:** para sempre, 1 ano ou até ela desativar.
- **O que entra na pasta de entrega:** arquivos finais, manual, fontes (atenção à licença das fontes).
- **Domínio dela e quem administra o DNS.**
- **Arquivos grandes:** se as entregas passam de ~1 GB por arquivo, já começamos com o R2.

## Fontes

- Cloudflare Workers, preços e limites: https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare D1, preços: https://developers.cloudflare.com/d1/platform/pricing/
- Cloudflare Email Service, preços (3.000/mês no Workers Paid, US$ 0,35 a cada mil a mais; indisponível no Free): https://developers.cloudflare.com/email-service/platform/pricing/
- Cloudflare Zero Trust (Access), planos: https://www.cloudflare.com/plans/sase-zero-trust/
- Supabase, preços e pausa do plano Free: https://supabase.com/pricing e https://supabase.com/docs/guides/platform/free-project-pausing
