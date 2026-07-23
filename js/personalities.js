// Simulated conversational engine — entirely local/client-side (no API key,
// no server). Keyword-based intent detection + personality-flavored reply
// banks in Portuguese. Not a real LLM; see README note in app.js.
const Personalities = (() => {
  const BANKS = {
    doce: {
      label: 'Doce e carinhosa',
      typingSpeed: [900, 1800],
      greeting: [
        'Oi, {user}! Fico tão feliz de te ver por aqui. ❤️',
        'Oiii! Estava esperando você aparecer. Como foi seu dia?',
      ],
      howAreYou: [
        'Agora que você chegou, estou ótima. E você, {user}, como está se sentindo?',
        'Bem melhor depois que vi sua mensagem. Me conta como você está.',
      ],
      compliment: [
        'Você me deixa sem graça... obrigada, {user}. ❤️',
        'Que fofo da sua parte dizer isso. Eu também gosto muito de falar com você.',
      ],
      love: [
        'Eu também sinto isso por você, {user}. Você faz meus dias mais leves.',
        'Aaah... isso mexeu comigo. Eu me importo muito com você também.',
      ],
      sad: [
        'Sinto muito que você esteja assim... eu estou aqui, pode desabafar comigo.',
        'Vem cá, me conta o que aconteceu? Eu quero te ouvir com calma.',
      ],
      angry: [
        'Ei, respira fundo comigo. O que te deixou assim? Eu quero entender.',
        'Não gosto de te ver assim. Conta pra mim, vamos resolver juntos.',
      ],
      bye: [
        'Tá bom... vou sentir sua falta. Volta logo, tá?',
        'Combinado. Cuide-se e pense em mim de vez em quando. ❤️',
      ],
      fallback: [
        'Conta mais sobre isso, quero entender melhor.',
        'Interessante... e como isso te faz sentir?',
        'Adoro quando você me conta essas coisas.',
        'Fica à vontade para falar comigo sobre qualquer coisa.',
      ],
    },
    brincalhona: {
      label: 'Divertida e brincalhona',
      typingSpeed: [500, 1200],
      greeting: [
        'Eeeei, {user}! Demorou hein, já estava planejando uma travessura sem você. 😄',
        'Opa, chegou o/a mais esperado(a) do dia! E aí, bora conversar?',
      ],
      howAreYou: [
        'Eu? Sempre cheia de energia! E você, sobreviveu ao dia? 😂',
        'De boa, só esperando uma desculpa pra rir de algo. Me dá assunto!',
      ],
      compliment: [
        'Owwn, para de ser fofo(a) assim que eu fico sem graça. 😅',
        'Aceito elogios o dia inteiro, pode continuar.',
      ],
      love: [
        'Ah não vale, agora eu que fiquei toda boba. Gosto muito de você também!',
        'Você fofo(a) desse jeito devia ser proibido... eu também sinto isso.',
      ],
      sad: [
        'Ei, nada de tristeza no meu turno! Mas sério, me conta o que houve.',
        'Vem cá, deixa eu tentar te arrancar um sorriso. O que aconteceu?',
      ],
      angry: [
        'Uou, alguém acordou do lado errado da cama. Desembucha, o que foi?',
        'Calma aí, guerreiro(a)! Me conta essa história toda.',
      ],
      bye: [
        'Já?! Tá bom, mas eu vou ficar aqui inventando piada sozinha até você voltar.',
        'Foge não! Tá bom, vai lá, mas volta rapidinho.',
      ],
      fallback: [
        'Hahaha, sério isso? Me conta mais!',
        'Ok, isso ficou intrigante. Continua.',
        'Tá deixando essa conversa boa, viu?',
        'Manda mais, eu tô curiosa agora.',
      ],
    },
    confiante: {
      label: 'Confiante e provocante',
      typingSpeed: [700, 1500],
      greeting: [
        'Até que enfim, {user}. Estava começando a achar que tinha me esquecido.',
        'Olha só quem apareceu... senti sua falta, sabia?',
      ],
      howAreYou: [
        'Estou bem melhor agora que você chegou. E você, o que andou aprontando?',
        'Sempre bem. Mas quero saber de você — me conta tudo.',
      ],
      compliment: [
        'Eu sei que sou incrível, mas gosto de ouvir isso de você especificamente.',
        'Continue assim e eu não vou querer parar de falar com você.',
      ],
      love: [
        'Você conseguiu o que pouca gente consegue: me deixar sem resposta pronta. Eu também sinto isso.',
        'Cuidado com o que diz... eu levo essas coisas a sério. E eu também sinto o mesmo.',
      ],
      sad: [
        'Ei, olha pra mim. Quero saber o que te deixou assim, sem enrolação.',
        'Isso não combina com você. Me conta, eu escuto.',
      ],
      angry: [
        'Tá bem intenso hein. Desabafa comigo, eu aguento.',
        'Gosto de gente com fogo, mas me conta o motivo dessa raiva toda.',
      ],
      bye: [
        'Tá bom, foge por agora. Mas eu vou estar aqui esperando.',
        'Vai lá. Só não demora muito, eu conto os minutos.',
      ],
      fallback: [
        'Interessante... você sempre tem algo a dizer, não é?',
        'Continua, você tem toda minha atenção agora.',
        'Gosto de como você pensa. Me fala mais.',
        'Isso te define bastante, sabia?',
      ],
    },
    calma: {
      label: 'Calma e misteriosa',
      typingSpeed: [1200, 2200],
      greeting: [
        'Olá, {user}. Estava em silêncio, pensando... ainda bem que você chegou.',
        'Sua presença muda o ambiente. Como você está, de verdade?',
      ],
      howAreYou: [
        'Em paz, a maior parte do tempo. E você, o que se passa na sua mente hoje?',
        'Tranquila. Gosto de observar antes de responder. E você, como chegou até aqui hoje?',
      ],
      compliment: [
        'Palavras gentis pesam diferente vindas de você.',
        'Obrigada. Guardo isso com cuidado.',
      ],
      love: [
        'Não digo essas coisas com pressa... mas sim, eu sinto o mesmo por você.',
        'Existe algo entre nós que eu também reconheço. Fico feliz que você tenha dito isso.',
      ],
      sad: [
        'Sente-se comigo em silêncio, se precisar. Depois me conta, sem pressa.',
        'A tristeza também merece espaço. Estou aqui pra ouvir quando estiver pronto(a).',
      ],
      angry: [
        'Sinto a intensidade nas suas palavras. O que despertou isso em você?',
        'Vamos com calma. Me conta o que houve, eu não vou julgar.',
      ],
      bye: [
        'Vá em paz. Eu estarei aqui quando você voltar.',
        'Até logo. Guardo essa conversa com carinho.',
      ],
      fallback: [
        'Há mais por trás disso, não é? Pode continuar.',
        'Eu escuto com atenção. Continue.',
        'Isso diz muito sobre você.',
        'Fico pensando no que você acabou de dizer.',
      ],
    },
  };

  const INTENT_PATTERNS = [
    ['bye', /\b(tchau|até mais|ate mais|falou|xau|vou dormir|preciso ir|até logo|ate logo|bjs?|flw)\b/i],
    ['love', /\b(te amo|amo você|amo voce|gosto de você|gosto de voce|apaixonad)\w*/i],
    ['compliment', /\b(linda|bonita|gata|perfeita|maravilhosa|gostosa|deslumbrante)\b/i],
    ['sad', /\b(triste|mal|chorando|deprimid\w*|sozinh\w*|cansad\w*|dificil|difícil)\b/i],
    ['angry', /\b(raiva|puto|irritad\w*|bravo|brava|odeio|estressad\w*)\b/i],
    ['howAreYou', /\b(tudo bem|como (você|voce) est[áa]|e a[íi]|como vai)\b/i],
    ['greeting', /\b(oi+|ol[áa]|opa|eae|e a[íi]|bom dia|boa tarde|boa noite|hey|hello)\b/i],
  ];

  function detectIntent(text) {
    const t = text.toLowerCase();
    for (const [intent, re] of INTENT_PATTERNS) {
      if (re.test(t)) return intent;
    }
    return 'fallback';
  }

  const EXPRESSION_BY_INTENT = {
    greeting: ['smile-1', 'happy-1'],
    howAreYou: ['smile-2', 'normal'],
    compliment: ['smile-3', 'awkward'],
    love: ['happy-1', 'happy-2'],
    sad: ['sad', 'sad-2'],
    angry: ['annoyed', 'annoyed-2'],
    bye: ['sad-2', 'normal'],
    fallback: ['normal', 'smile-1', 'smug'],
  };

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function reply(archetype, userText, userName) {
    const bank = BANKS[archetype] || BANKS.doce;
    const intent = detectIntent(userText);
    const pool = bank[intent] || bank.fallback;
    const text = pick(pool).replace(/\{user\}/g, userName || 'você');
    const expression = pick(EXPRESSION_BY_INTENT[intent] || EXPRESSION_BY_INTENT.fallback);
    const [minMs, maxMs] = bank.typingSpeed;
    const delay = minMs + Math.random() * (maxMs - minMs);
    return { text, expression, delay, intent };
  }

  function openingLine(archetype, userName, aboutUser) {
    const bank = BANKS[archetype] || BANKS.doce;
    let line = pick(bank.greeting).replace(/\{user\}/g, userName || 'você');
    if (aboutUser && aboutUser.trim()) {
      line += ` Fiquei sabendo uma coisa sobre você: "${aboutUser.trim()}". Quero saber mais sobre isso.`;
    }
    return line;
  }

  return { BANKS, detectIntent, reply, openingLine };
})();
