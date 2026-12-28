// Perguntas do briefing (briefing.html). Copiadas do Google Forms "Briefing
// estratégico de marca" do estúdio. Para editar: mude o texto aqui; a planilha
// cria uma coluna nova sozinha quando aparece uma pergunta nova.
//
//   tipo: 'curta' (uma linha) | 'longa' (parágrafo) | 'unica' (escolha uma) | 'varias' (caixas)
//   chave: só nas perguntas usadas no resumo do e-mail (nome, empresa, email, whatsapp)
//   outro: true acrescenta a opção "Outro" com campo livre
//   formato: 'email' | 'telefone' (validação extra)
window.BRIEFING = {
    titulo: 'Briefing estratégico de marca',
    abertura: [
        'Este briefing foi criado para que possamos compreender, com profundidade e clareza, a essência da sua marca, o momento do seu negócio e os objetivos que deseja alcançar.',
        'Não se trata de um formulário técnico ou burocrático. Este é o ponto de partida do seu projeto.'
    ],
    recomendacoes: ['Responda com calma', 'Reserve um momento tranquilo', 'Seja honesta e detalhista'],
    fechamentoAbertura: [
        'Quanto mais verdade houver aqui, mais estratégica, coerente e alinhada será a identidade visual construída.',
        'Se sua empresa tiver sócios, é importante que todos os responsáveis pela aprovação do projeto participem ativamente de cada etapa.'
    ],
    agradecimento: [
        'Este briefing é a base estratégica do seu projeto. Ele será analisado com atenção, cuidado e responsabilidade.',
        'Obrigada por confiar sua história e sua marca ao Estúdio Jéssica Lima.'
    ],
    secoes: [
        {
            titulo: 'Sobre você e a empresa',
            nota: 'Para começarmos a conversa',
            perguntas: [
                { tipo: 'curta', chave: 'email', formato: 'email', texto: 'Seu e-mail' },
                { tipo: 'curta', chave: 'nome', texto: 'Seu nome' },
                { tipo: 'curta', chave: 'empresa', texto: 'Nome da empresa' },
                { tipo: 'curta', chave: 'whatsapp', formato: 'telefone', texto: 'WhatsApp com DDD' },
                { tipo: 'curta', texto: 'Cidade e estado' },
                { tipo: 'curta', texto: 'Site da sua empresa (se houver)', dica: 'Se ainda não tiver, escreva “não tenho”.' },
                { tipo: 'curta', texto: 'Instagram da sua empresa (se houver)', dica: 'Se ainda não tiver, escreva “não tenho”.' },
                { tipo: 'curta', texto: 'Se sua empresa tem sócios, quais os nomes deles?', dica: 'Se não tiver, escreva “não tenho sócios”.' },
                { tipo: 'longa', texto: 'Sua marca já é registrada no INPI (Instituto Nacional da Propriedade Industrial)? Se não, pretende registrar?' }
            ]
        },
        {
            titulo: 'Contexto da marca',
            nota: 'Entender onde sua marca está e por que este projeto começa agora',
            perguntas: [
                { tipo: 'longa', texto: 'Conte brevemente a história da sua empresa. Como ela nasceu? O que te motivou a empreender?' },
                { tipo: 'longa', texto: 'Em que momento sua marca se encontra hoje?', dica: 'Ex.: início, consolidação, reposicionamento, crescimento, transição.' },
                { tipo: 'longa', texto: 'O que motivou a busca por este projeto agora? E a escolha do nosso estúdio?' },
                { tipo: 'longa', texto: 'Quais são os principais desafios que você enfrenta atualmente no seu negócio?' },
                { tipo: 'longa', texto: 'O que você sente que não está funcionando bem na sua marca hoje?' },
                { tipo: 'unica', texto: 'Sua empresa tem funcionários?', opcoes: ['Não tenho funcionários', 'Um funcionário', 'Entre 2 e 5 funcionários', 'Entre 6 e 10 funcionários', 'Mais de 10 funcionários'] },
                { tipo: 'curta', texto: 'Atualmente, qual o seu ticket médio por cliente?' }
            ]
        },
        {
            titulo: 'Você por trás da marca',
            nota: 'A marca nasce de quem a constrói',
            perguntas: [
                { tipo: 'longa', texto: 'Quem é você como profissional?', dica: 'Conte sobre sua trajetória, formação e experiência.' },
                { tipo: 'longa', texto: 'Quais valores são inegociáveis no seu trabalho?' },
                { tipo: 'longa', texto: 'O que te diferencia como profissional, além da técnica?' },
                { tipo: 'longa', texto: 'O que você jamais abriria mão, mesmo que isso significasse perder clientes?' },
                { tipo: 'longa', texto: 'Que tipo de marca você definitivamente não quer ser?' }
            ]
        },
        {
            titulo: 'Propósito e direção',
            nota: 'Essência estratégica da marca',
            perguntas: [
                { tipo: 'longa', texto: 'Por que sua marca existe, além de vender?' },
                { tipo: 'longa', texto: 'Que transformação você deseja gerar na vida do seu cliente?' },
                { tipo: 'longa', texto: 'O que você entrega de valor real hoje?' },
                { tipo: 'longa', texto: 'Onde você deseja que sua marca esteja nos próximos 3 a 5 anos?' },
                { tipo: 'longa', texto: 'Sua empresa tem algum slogan?' }
            ]
        },
        {
            titulo: 'Público-alvo',
            nota: 'Para quem sua marca existe',
            perguntas: [
                { tipo: 'longa', texto: 'Quem é o seu cliente hoje?', dica: 'Perfil, comportamento, momento de vida ou negócio.' },
                { tipo: 'longa', texto: 'Esse é o cliente que você deseja continuar atendendo? Por quê?' },
                { tipo: 'longa', texto: 'Quais dores, inseguranças ou dificuldades esse cliente enfrenta?' },
                { tipo: 'longa', texto: 'O que ele mais valoriza ao escolher um serviço como o seu?' },
                { tipo: 'longa', texto: 'Que tipo de cliente você não deseja mais atrair?' },
                { tipo: 'curta', texto: 'Qual a classe social?' },
                { tipo: 'curta', texto: 'Qual a faixa etária?' },
                { tipo: 'unica', texto: 'Gênero?', outro: true, opcoes: ['Totalmente masculino', 'Totalmente feminino', 'Masculino predominante, pouco feminino', 'Feminino predominante, pouco masculino', 'Ambos os gêneros'] }
            ]
        },
        {
            titulo: 'Percepção da marca',
            nota: 'Como sua marca é vista hoje',
            perguntas: [
                { tipo: 'longa', texto: 'Como você acredita que sua marca é percebida atualmente?' },
                { tipo: 'longa', texto: 'Quais palavras as pessoas costumam usar para descrevê-la?' },
                { tipo: 'longa', texto: 'O que os clientes mais elogiam no seu trabalho?' },
                { tipo: 'longa', texto: 'O que costuma gerar dúvidas, objeções ou inseguranças em seus clientes?' },
                { tipo: 'longa', texto: 'Você sente que sua marca comunica o valor que você entrega? Por quê?' }
            ]
        },
        {
            titulo: 'Mercado e referências',
            nota: 'Contexto competitivo e inspirações',
            perguntas: [
                { tipo: 'longa', texto: 'Quem você considera seus principais concorrentes ou referências no mercado?', dica: 'Coloque nomes e links de redes ou sites, se possível.' },
                { tipo: 'longa', texto: 'Quais marcas você admira do seu nicho? O que essas marcas fazem de melhor?', dica: 'Coloque nomes e links de redes ou sites, se possível.' },
                { tipo: 'longa', texto: 'O que você sente que ainda não existe ou é pouco explorado no seu mercado?' },
                { tipo: 'longa', texto: 'Em que pontos você não quer se parecer com seus concorrentes?' }
            ]
        },
        {
            titulo: 'Posicionamento e diferencial',
            nota: 'Território que a marca deseja ocupar',
            perguntas: [
                { tipo: 'longa', texto: 'Qual é o maior diferencial do seu trabalho hoje, que faz o seu cliente escolher você e não outra marca?' },
                { tipo: 'longa', texto: 'O que você entrega que não é facilmente copiável?' },
                { tipo: 'longa', texto: 'Se sua marca fosse reconhecida por apenas uma coisa, qual deveria ser?' },
                { tipo: 'longa', texto: 'Que percepção você deseja construir no longo prazo?' }
            ]
        },
        {
            titulo: 'Personalidade e emoção',
            nota: 'Como a marca deve ser sentida',
            perguntas: [
                { tipo: 'longa', texto: 'Se sua marca fosse uma pessoa, como ela seria?' },
                { tipo: 'longa', texto: 'Quais adjetivos melhor definem essa personalidade?' },
                { tipo: 'longa', texto: 'Que emoções você deseja despertar no cliente?' },
                { tipo: 'longa', texto: 'O que o cliente deve sentir após ter contato com sua marca?' },
                { tipo: 'longa', texto: 'Existe alguma marca com cuja comunicação você se identifica emocionalmente?' },
                { tipo: 'varias', texto: 'Pensando apenas em aspectos visuais, selecione alguns atributos que têm relação com a sua marca', opcoes: ['Aconchegante', 'Alegre', 'Conservadora', 'Delicada', 'Digital', 'Discreta', 'Elegante', 'Extravagante', 'Extrovertida', 'Formal', 'Humana', 'Irreverente', 'Leve', 'Moderna', 'Nobre', 'Orgânica', 'Ousada', 'Pesada', 'Popular', 'Rebelde', 'Retrô', 'Romântica', 'Rústica', 'Séria', 'Sofisticada', 'Tradicional', 'Vibrante'] }
            ]
        },
        {
            titulo: 'Comunicação e linguagem',
            nota: 'Tom de voz e discurso',
            perguntas: [
                { tipo: 'curta', texto: 'Quais palavras representam bem a sua marca?' },
                { tipo: 'curta', texto: 'Quais palavras ou expressões não combinam com ela?' },
                { tipo: 'unica', texto: 'Você prefere uma comunicação mais afetiva, técnica ou corporativa?', outro: true, opcoes: ['Próxima e afetiva', 'Profissional e técnica', 'Corporativa e técnica'] },
                { tipo: 'longa', texto: 'Há algo que sua marca definitivamente não quer comunicar?' }
            ]
        },
        {
            titulo: 'Direcionamentos visuais iniciais',
            nota: 'Pistas, não decisões finais',
            perguntas: [
                { tipo: 'longa', texto: 'Existem cores de que você gosta ou não gosta?' },
                { tipo: 'varias', texto: 'Quais estilos visuais te atraem?', outro: true, opcoes: ['Minimalismo sofisticado (exclusividade, clareza e alto valor)', 'Orgânico e afetivo (acolhimento, proximidade e humanização)', 'Clássico e imponente (solidez, tradição e seriedade)', 'Moderno e vibrante (energia, ousadia e dinamismo)'] },
                { tipo: 'longa', texto: 'Existe algum símbolo, elemento ou conceito que faça sentido para sua marca?' },
                { tipo: 'longa', texto: 'Sua marca hoje possui identidade visual? O que funciona e o que não funciona nela?' }
            ]
        },
        {
            titulo: 'Expectativas do projeto',
            nota: 'Alinhamento final',
            perguntas: [
                { tipo: 'longa', texto: 'O que você espera transformar com este projeto?' },
                { tipo: 'longa', texto: 'Há algo essencial sobre sua marca que ainda não perguntamos?' }
            ]
        }
    ]
};
