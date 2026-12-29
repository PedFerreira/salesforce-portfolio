# Hospedagem: Hostinger x Cloudflare

Estudo de 28/12/2026. Os critérios são as diretrizes do projeto: **segurança, escalabilidade, manutenção e custo**. Somei **disponibilidade**, exigida para a área do cliente.

## 1. O que precisa rodar (hoje e já previsto)

| Item | Tipo | Precisa de servidor? |
|---|---|---|
| Portfólio (`/`), Casa Navalha (`/barber/`) | Estático | Não |
| Site da Jéssica + galerias (`npm run jessica` no deploy) | Estático, gerado no GitHub Actions | Não |
| Planning Poker (`/poker/`) | Estático (export do Next.js) + Supabase | Não: o Supabase é externo |
| Briefing da Jéssica | Estático + Apps Script no Workspace dela | Não |
| Cabeçalhos de segurança (CSP, HSTS) | Configuração do servidor | Precisa suportar |
| Domínio da Jéssica com o e-mail do Google Workspace | DNS | Não pode quebrar o e-mail |
| **Área do cliente** ([estudo](../projetos/jessica/docs/area-do-cliente.md)) | Login, banco, envio de e-mail, Drive | **Sim: código no servidor e segredos** |
| Repositório privado + deploy por push | GitHub Actions | Precisa aceitar deploy automático |

## 2. Comparação

Notas de 1 (pior) a 5 (melhor).

| Critério | Cloudflare (Workers + arquivos estáticos) | Hostinger hospedagem (Business / Cloud) | Hostinger VPS |
|---|---|---|---|
| **Segurança** | **5.** Sem servidor nosso; HTTPS, proteção DDoS e WAF básico inclusos; segredos do Worker fora do código; `_headers` para CSP | 3. Servidor compartilhado e gerenciado por eles; `.htaccess` permite cabeçalhos; o app Node.js e as dependências são nossos | 2. Somos responsáveis por tudo: sistema, firewall, atualizações, SSH |
| **Disponibilidade** | **5.** Rede global, sem servidor único para cair; nada "dorme" | 3. Um data center; garantia de 99,9%; o app Node pode ser reiniciado pelo limite de recursos | 3. Um servidor; cai junto se a máquina cair |
| **Escalabilidade** | **5.** Arquivos estáticos ilimitados e grátis; Worker escala sozinho | 3. Limite de recursos e de arquivos (inodes) por plano; subir de plano é manual | 3. Subir de máquina é manual |
| **Manutenção** | **4.** Deploy pelo GitHub Actions (`wrangler deploy`); sem painel para a Jéssica mexer | 4. Painel simples (hPanel), suporte em português, deploy por Git ou FTP | 1. Atualizar sistema, Node, certificados, backups |
| **Custo** | **5.** R$ 0 para os sites; US$ 5/mês (~R$ 30) quando a área do cliente for ao ar | 2. Ver seção 3: barato só no 1º contrato; banco, Node e e-mail inclusos | 2. ~R$ 30 a 43/mês no 1º contrato, ~R$ 60 a 78/mês na renovação |
| **Área do cliente** | Worker + D1 + Email Service + Access: tudo no mesmo lugar | Possível (Node.js + MySQL), mas login, sessão, limites e envio de e-mail ficam por nossa conta e no mesmo servidor do site | Possível, com toda a operação por nossa conta |
| **Domínio + e-mail da Jéssica** | DNS gratuito e rápido; copiar os registros do Workspace antes | DNS no painel; oferece e-mail próprio (desnecessário: ela usa o Workspace) | Igual à hospedagem |
| **Total** | **33/35** | 22/35 | 16/35 |

## 3. Custo em 4 anos (estimativa)

Preços da Hostinger Brasil levantados em blogs de outubro a dezembro de 2026, que citam a página oficial. Conferir no site antes de contratar.

| | Ano 1 | 4 anos | Depois |
|---|---|---|---|
| Cloudflare, só sites | R$ 0 | R$ 0 | R$ 0 |
| Cloudflare, sites + área do cliente | ~R$ 360/ano | ~R$ 1.440 | ~R$ 30/mês |
| Hostinger Premium (sem Node.js) | ~R$ 11/mês, pagos **à vista** pelos 48 meses (~R$ 530) | ~R$ 530 | **R$ 38,99/mês** na renovação |
| Hostinger Business (com Node.js) | promoção de 48 meses, à vista | ~R$ 700 a 900 | ~R$ 65/mês na renovação |
| Hostinger Cloud Startup | promoção de 48 meses, à vista | ~R$ 1.300 a 1.700 | **R$ 129,99/mês** na renovação |

**Pontos de atenção da Hostinger:**
- O preço anunciado vale para contrato longo, pago adiantado.
- A renovação custa de 2 a 4 vezes mais.
- O plano mais barato não roda Node.js. Para a área do cliente, o mínimo é o Business.

## 4. Recomendação

**Cloudflare, como já planejado** ([migracao-cloudflare.md](migracao-cloudflare.md)).
- **Custo:** os sites ficam de graça. A única cobrança, US$ 5/mês, só aparece com a área do cliente, e já inclui banco, envio de e-mail e limitador de requisições.
- **Segurança e disponibilidade:** a área do cliente exige as duas, e é aí que a diferença é maior. Na Cloudflare não há servidor nosso para atualizar ou derrubar, e os segredos ficam fora do código e do disco de um servidor compartilhado.
- **Pipeline:** continua o mesmo (GitHub Actions). A troca é só o destino do deploy.

**Quando a Hostinger faria sentido:**
- se a Jéssica quisesse editar o site sozinha, com WordPress e painel;
- se quiséssemos site, domínio e e-mail num lugar só com suporte em português.

Nenhum dos dois é o caso: o site é gerado do repositório, e o e-mail dela já está no Google Workspace.

**Uso possível da Hostinger sem migrar a hospedagem:** registrar o domínio dela lá (ou no Registro.br) e apontar o DNS para a Cloudflare.

## Fontes

- Hostinger, Node.js nos planos Business e Cloud: https://www.hostinger.com/support/1583661-is-node-js-supported-at-hostinger/ e https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/
- Hostinger Brasil, preços e renovação (secundárias, citando a página oficial): https://agenciamktmiranda.com.br/blog/planos-da-hostinger, https://nacao.digital/blog/melhor-hospedagem-de-site/, https://lucascotrim.com.br/blog/hostinger-vale-a-pena, https://horadecodar.com.br/hospedagem-node-js-quando-precisa-vps-plano-kvm-escolher/
- Cloudflare Workers, preços: https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare D1, preços: https://developers.cloudflare.com/d1/platform/pricing/
- Cloudflare Email Service, preços: https://developers.cloudflare.com/email-service/platform/pricing/
- Cloudflare Zero Trust, planos: https://www.cloudflare.com/plans/sase-zero-trust/
