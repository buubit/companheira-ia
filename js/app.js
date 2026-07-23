// Main app state machine: welcome -> quiz -> generating -> reveal -> chat.
// Character art comes from PSD layers pre-extracted into assets/*/options.json
// (see extract-assets.js / build-options.js). Chat is a local, rule-based
// simulator (js/personalities.js) — no external API or server involved.

const STORAGE_KEY = 'perfectgirl_v1';

const QUIZ = [
  {
    id: 'userName', type: 'text', required: true,
    question: 'Como você quer que ela te chame?',
    placeholder: 'Seu nome ou apelido',
  },
  {
    id: 'archetype', type: 'choice', required: true,
    question: 'Qual personalidade mais combina com o que você procura?',
    options: [
      { value: 'doce', label: 'Doce e carinhosa — sempre atenciosa com você' },
      { value: 'brincalhona', label: 'Divertida e brincalhona — sempre com uma piada pronta' },
      { value: 'confiante', label: 'Confiante e provocante — sabe o que quer' },
      { value: 'calma', label: 'Calma e misteriosa — observadora e profunda' },
    ],
  },
  {
    id: 'hairColor', type: 'choice', required: true,
    question: 'Qual cor de cabelo você imagina para ela?',
    options: [
      { value: 'Blonde', label: 'Loiro' },
      { value: 'Brown', label: 'Castanho' },
      { value: 'Silver', label: 'Prateado' },
      { value: 'Pink', label: 'Rosa' },
      { value: 'Black', label: 'Preto' },
    ],
  },
  {
    id: 'hairStyleId', type: 'choice', required: true,
    question: 'E o estilo do cabelo dela?',
    options: [
      { value: '1', label: 'Curto e delicado' },
      { value: '2', label: 'Longo e liso' },
      { value: '3', label: 'Rabo de cavalo alto' },
      { value: '4', label: 'Modesto, preso ao lado' },
      { value: '5', label: 'Solto e romântico' },
    ],
  },
  {
    id: 'costumeGroup', type: 'choice', required: true,
    question: 'Que estilo de roupa combina mais com ela?',
    options: [
      { value: 'escola', label: 'Uniforme escolar clássico' },
      { value: 'casual', label: 'Casual e descolada' },
      { value: 'elegante', label: 'Vestido elegante' },
      { value: 'esportiva', label: 'Esportiva' },
      { value: 'caseira', label: 'Confortável, estilo pijama' },
      { value: 'inverno', label: 'Aconchegante de inverno' },
    ],
  },
  {
    id: 'glasses', type: 'choice', required: true,
    question: 'Ela usa óculos?',
    options: [
      { value: 'yes', label: 'Sim, combina com ela' },
      { value: 'no', label: 'Não' },
    ],
  },
  {
    id: 'herName', type: 'text', required: false,
    question: 'Qual será o nome dela?',
    placeholder: 'Deixe em branco para eu sugerir um nome',
  },
  {
    id: 'aboutUser', type: 'textarea', required: false,
    question: 'Quer contar algo sobre você para ela já saber? (opcional)',
    placeholder: 'Ex: gosto de música, trabalho muito, sou tímido no começo...',
  },
];

const COSTUME_POOL = {
  escola: ['seifuku-1', 'seifuku-2'],
  casual: ['t-shirt-1', 't-shirt-2', 'jacket'],
  elegante: ['summer-dress'],
  esportiva: ['pe-uniform-1', 'pe-uniform-2'],
  caseira: ['pajamas-1', 'pajamas-2-copy'],
  inverno: ['winter-1', 'winter-2'],
};

const NAME_POOL = {
  doce: ['Sofia', 'Ana Clara', 'Luna', 'Alice', 'Mel'],
  brincalhona: ['Bia', 'Manu', 'Duda', 'Nina', 'Lari'],
  confiante: ['Bella', 'Raquel', 'Vitória', 'Camila', 'Íris'],
  calma: ['Elena', 'Aurora', 'Yasmin', 'Clara', 'Mira'],
};

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function el(id) { return document.getElementById(id); }
function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  el(id).classList.add('active');
}

const state = {
  step: 0,
  answers: {},
  halfbodyOptions: null,
  fullbodyOptions: null,
  character: null, // { archetype, hairColor, hairStyleId, costumeId, accessoryIds, herName, userName, aboutUser }
  currentSelection: null, // mutable, drives chat-figure expression
  messages: [],
};

async function loadOptions() {
  const [half, full] = await Promise.all([
    fetch('assets/halfbody/options.json').then((r) => r.json()),
    fetch('assets/fullbody/options.json').then((r) => r.json()),
  ]);
  state.halfbodyOptions = half;
  state.fullbodyOptions = full;
}

// ---------------- Quiz ----------------
function renderQuizStep() {
  const q = QUIZ[state.step];
  const container = el('quiz-step');
  el('quiz-progress').style.width = ((state.step) / QUIZ.length) * 100 + '%';

  let html = `<div class="quiz-question">${q.question}</div>`;
  if (q.type === 'choice') {
    html += '<div class="quiz-options">';
    for (const opt of q.options) {
      const selected = state.answers[q.id] === opt.value ? ' selected' : '';
      html += `<button type="button" class="quiz-option${selected}" data-value="${opt.value}">${opt.label}</button>`;
    }
    html += '</div>';
  } else if (q.type === 'text') {
    html += `<input class="quiz-input" id="quiz-text-input" type="text" maxlength="40" placeholder="${q.placeholder}" value="${state.answers[q.id] || ''}">`;
  } else if (q.type === 'textarea') {
    html += `<textarea class="quiz-input" id="quiz-text-input" maxlength="300" placeholder="${q.placeholder}">${state.answers[q.id] || ''}</textarea>`;
    html += `<div class="quiz-hint">Isso fica só entre vocês — usado apenas nesta conversa, no seu navegador.</div>`;
  }
  container.innerHTML = html;

  if (q.type === 'choice') {
    container.querySelectorAll('.quiz-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.answers[q.id] = btn.dataset.value;
        renderQuizStep();
      });
    });
  } else {
    const input = el('quiz-text-input');
    input.addEventListener('input', () => { state.answers[q.id] = input.value; updateNavButtons(); });
  }

  el('btn-back').style.visibility = state.step === 0 ? 'hidden' : 'visible';
  el('btn-next').textContent = state.step === QUIZ.length - 1 ? 'Gerar' : 'Próximo';
  updateNavButtons();
}

function updateNavButtons() {
  const q = QUIZ[state.step];
  const answered = !q.required || !!(state.answers[q.id] && String(state.answers[q.id]).trim());
  el('btn-next').disabled = !answered;
}

function goNext() {
  if (state.step < QUIZ.length - 1) {
    state.step++;
    renderQuizStep();
  } else {
    finishQuiz();
  }
}
function goBack() {
  if (state.step > 0) {
    state.step--;
    renderQuizStep();
  }
}

function buildCharacterFromAnswers() {
  const a = state.answers;
  const archetype = a.archetype || 'doce';
  const costumeId = pick(COSTUME_POOL[a.costumeGroup] || COSTUME_POOL.casual);
  const herName = (a.herName || '').trim() || pick(NAME_POOL[archetype]);
  return {
    archetype,
    hairColor: a.hairColor || 'Brown',
    hairStyleId: Number(a.hairStyleId || 1),
    costumeId,
    accessoryIds: a.glasses === 'yes' ? ['glasses'] : [],
    herName,
    userName: (a.userName || '').trim() || 'você',
    aboutUser: (a.aboutUser || '').trim(),
  };
}

function finishQuiz() {
  state.character = buildCharacterFromAnswers();
  showScreen('screen-generating');
  const msgs = [
    'Escolhendo a personalidade certa…',
    'Ajustando o visual…',
    'Dando os últimos retoques…',
  ];
  let i = 0;
  el('generating-text').textContent = msgs[0];
  const interval = setInterval(() => {
    i++;
    if (i < msgs.length) el('generating-text').textContent = msgs[i];
  }, 550);
  setTimeout(() => {
    clearInterval(interval);
    renderReveal();
    showScreen('screen-reveal');
  }, 1800);
}

// ---------------- Reveal ----------------
function renderReveal() {
  const c = state.character;
  el('reveal-name').textContent = c.herName;
  const archetypeLabel = (Personalities.BANKS[c.archetype] || {}).label || '';
  el('reveal-trait').textContent = archetypeLabel;

  const fb = state.fullbodyOptions;
  const fbSelection = {
    hairStyleId: fb.hairStyles[c.hairStyleId % fb.hairStyles.length] ? fb.hairStyles[c.hairStyleId % fb.hairStyles.length].id : fb.hairStyles[0].id,
    hairColor: fb.hairStyles[0].front[c.hairColor] ? c.hairColor : Object.keys(fb.hairStyles[0].front)[0],
    costumeId: matchFullbodyCostume(fb, c.costumeId),
    expressionId: 'smile-1' in fb.expressions ? 'smile-1' : Object.keys(fb.expressions)[0],
  };
  const layers = Compositor.buildFullbodyLayers(fb, fbSelection);
  Compositor.render(el('reveal-figure'), fb.canvas, layers);
}

function matchFullbodyCostume(fb, halfbodyCostumeId) {
  const key = halfbodyCostumeId.replace(/-\d+(-copy)?$/, '');
  const found = fb.costumes.find((c) => c.id.includes(key) || key.includes(c.id.replace(/-\d+$/, '')));
  return found ? found.id : fb.costumes[0].id;
}

// ---------------- Chat ----------------
function currentHalfbodySelection(expressionId) {
  const c = state.character;
  return {
    hairStyleId: c.hairStyleId,
    hairColor: c.hairColor,
    costumeId: c.costumeId,
    expressionId: expressionId || 'normal',
    blushId: 'blush1',
    accessoryIds: c.accessoryIds,
  };
}

function renderChatFigure(expressionId) {
  state.currentSelection = currentHalfbodySelection(expressionId);
  const layers = Compositor.buildHalfbodyLayers(state.halfbodyOptions, state.currentSelection);
  Compositor.render(el('chat-figure'), state.halfbodyOptions.canvas, layers);
}

// ---- "Talking" mouth-flap + idle blink, built from the existing expression
// art (no new assets): cycles through open/closed-mouth frames while a
// message is being delivered, then settles on the emotional expression.
const TALK_FRAMES = ['normal', 'smile-1', 'surprised'];
const TALK_FRAME_MS = 170;
const BLINK_EXPRESSION = 'happy-2'; // only frame with closed eyes in the pack
const BLINK_MS = 120;

function talkDurationFor(text) {
  return Math.min(4200, Math.max(900, text.length * 45));
}

function talkAnimation(text, targetExpression, onSettled) {
  state.isTalking = true;
  let frame = 0;
  const durationMs = talkDurationFor(text);
  const iv = setInterval(() => {
    renderChatFigure(TALK_FRAMES[frame % TALK_FRAMES.length]);
    frame++;
  }, TALK_FRAME_MS);
  setTimeout(() => {
    clearInterval(iv);
    state.isTalking = false;
    state.settledExpression = targetExpression;
    renderChatFigure(targetExpression);
    if (onSettled) onSettled();
  }, durationMs);
}

function scheduleBlink() {
  const delay = 2800 + Math.random() * 3200;
  setTimeout(() => {
    if (!state.isTalking && el('screen-chat').classList.contains('active')) {
      const settled = state.settledExpression || 'normal';
      renderChatFigure(BLINK_EXPRESSION);
      setTimeout(() => renderChatFigure(settled), BLINK_MS);
    }
    scheduleBlink();
  }, delay);
}

function ensureBlinkLoop() {
  if (state.blinkLoopStarted) return;
  state.blinkLoopStarted = true;
  scheduleBlink();
}

function appendMessage(who, text) {
  const div = document.createElement('div');
  div.className = 'msg ' + who;
  div.textContent = text;
  el('chat-messages').appendChild(div);
  el('chat-messages').scrollTop = el('chat-messages').scrollHeight;
  state.messages.push({ who, text });
  saveState();
}

function startChat() {
  const c = state.character;
  el('chat-name').textContent = c.herName;
  el('typing-name').textContent = c.herName;
  el('chat-messages').innerHTML = '';
  state.messages = [];
  state.settledExpression = 'normal';
  renderChatFigure('normal');
  showScreen('screen-chat');
  el('chat-input').focus();
  ensureBlinkLoop();

  const opening = Personalities.openingLine(c.archetype, c.userName, c.aboutUser);
  showTyping(true);
  setTimeout(() => {
    showTyping(false);
    talkAnimation(opening, 'smile-1', () => appendMessage('her', opening));
  }, 900);
}

function showTyping(on) {
  el('typing-indicator').style.display = on ? 'block' : 'none';
}

function handleUserMessage(text) {
  appendMessage('me', text);
  const c = state.character;
  const { text: replyText, expression, delay } = Personalities.reply(c.archetype, text, c.userName);
  showTyping(true);
  setTimeout(() => {
    showTyping(false);
    talkAnimation(replyText, expression, () => appendMessage('her', replyText));
  }, delay);
}

// ---------------- Persistence ----------------
function saveState() {
  if (!state.character) return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    character: state.character,
    messages: state.messages,
  }));
}
function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) { return null; }
}
function clearSavedState() {
  localStorage.removeItem(STORAGE_KEY);
}

async function resumeSavedChat(saved) {
  state.character = saved.character;
  state.messages = [];
  state.settledExpression = 'normal';
  el('chat-name').textContent = saved.character.herName;
  el('typing-name').textContent = saved.character.herName;
  el('chat-messages').innerHTML = '';
  renderChatFigure('normal');
  (saved.messages || []).forEach((m) => appendMessage(m.who, m.text));
  showScreen('screen-chat');
  ensureBlinkLoop();
}

// ---------------- Wiring ----------------
function resetToWelcome() {
  clearSavedState();
  state.step = 0;
  state.answers = {};
  state.character = null;
  state.messages = [];
  el('btn-continue').style.display = 'none';
  showScreen('screen-welcome');
}

document.addEventListener('DOMContentLoaded', async () => {
  await loadOptions();

  const saved = loadSavedState();
  if (saved && saved.character) {
    el('btn-continue').style.display = 'inline-block';
    el('btn-continue').addEventListener('click', () => resumeSavedChat(saved));
  }

  el('btn-start').addEventListener('click', () => {
    state.step = 0;
    state.answers = {};
    showScreen('screen-quiz');
    renderQuizStep();
  });

  el('btn-next').addEventListener('click', goNext);
  el('btn-back').addEventListener('click', goBack);
  el('btn-chat').addEventListener('click', startChat);
  el('btn-redo').addEventListener('click', () => {
    state.step = 0;
    state.answers = {};
    showScreen('screen-quiz');
    renderQuizStep();
  });
  el('btn-restart').addEventListener('click', resetToWelcome);

  el('chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = el('chat-input');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    handleUserMessage(text);
  });
});
