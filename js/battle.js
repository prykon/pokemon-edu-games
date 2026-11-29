let currentBattle = null;

const HIT_SFX = new Audio('assets/audio/hit.mp3');

// Shakes the hit creature and pulses it red, and plays the hit sound.
// Removing then re-adding the class (with a reflow in between) is what lets
// this replay on back-to-back hits instead of only animating once.
function playHitEffect(who) {
  const sprite = document.getElementById(who === 'opponent' ? 'battle-opp-sprite' : 'battle-player-sprite');
  sprite.classList.remove('hit-flash');
  void sprite.offsetWidth;
  sprite.classList.add('hit-flash');
  sprite.addEventListener('animationend', () => sprite.classList.remove('hit-flash'), { once: true });

  const volume = SAVE.settings.sfxVolume;
  if (volume > 0) {
    HIT_SFX.volume = volume;
    HIT_SFX.currentTime = 0;
    HIT_SFX.play().catch(() => {});
  }
}

function startBattle(trainer) {
  const oppBase = CREATURES[trainer.creature];
  currentBattle = {
    trainer,
    opponent: { name: oppBase.name, type: oppBase.type, sprite: oppBase.sprite, moves: oppBase.moves, maxHp: trainer.maxHp, hp: trainer.maxHp }
  };
  showScreen('screen-battle');
  renderBattleField();
  showMoveSelection();
}

function renderBattleField() {
  const player = SAVE.game.creature;
  const opp = currentBattle.opponent;

  document.getElementById('battle-opp-name').textContent = opp.name;
  document.getElementById('battle-opp-sprite').src = opp.sprite;
  setHpBar(document.getElementById('battle-opp-hp-fill'), opp.hp, opp.maxHp);

  document.getElementById('battle-player-name').textContent = player.name;
  document.getElementById('battle-player-sprite').src = player.sprite;
  setHpBar(document.getElementById('battle-player-hp-fill'), player.hp, player.maxHp);
  setXpBar(document.getElementById('battle-level-label'), document.getElementById('battle-xp-fill'), player);
}

// Adds XP, applying as many level-ups as it crosses in one go. Past level
// MAX_MATH_LEVEL, the creature evolves (if it has a next stage) and always
// restarts the curriculum at level 1, evolved or not.
function awardXp(creature, amount) {
  creature.xp += amount;
  let evolved = null;

  while (creature.xp >= XP_PER_LEVEL) {
    creature.xp -= XP_PER_LEVEL;
    creature.level += 1;
    creature.maxHp += LEVEL_UP_HP_BONUS;
    creature.hp = creature.maxHp;

    if (creature.level > MAX_MATH_LEVEL) {
      const chain = EVOLUTION_CHAINS[SAVE.game.starterId];
      const stageIndex = chain.indexOf(creature.id);
      if (stageIndex >= 0 && stageIndex < chain.length - 1) {
        const nextBase = CREATURES[chain[stageIndex + 1]];
        evolved = { from: creature.name, to: nextBase.name };
        creature.id = nextBase.id;
        creature.name = nextBase.name;
        creature.type = nextBase.type;
        creature.sprite = nextBase.sprite;
        creature.moves = nextBase.moves;
      }
      creature.level = 1;
    }
  }
  return { evolved };
}

// Plays the evolution flash on the player's battle sprite, swapping to the
// new art mid-flash, then shows a message before handing control back.
function playEvolutionSequence(evolved, onDone) {
  const player = SAVE.game.creature;
  document.getElementById('battle-question').hidden = true;
  document.getElementById('battle-message').textContent = t('evolvingMsg', { from: evolved.from, to: evolved.to });
  const movesEl = document.getElementById('battle-moves');
  movesEl.hidden = true;

  const sprite = document.getElementById('battle-player-sprite');
  sprite.classList.remove('evolving');
  void sprite.offsetWidth;
  sprite.classList.add('evolving');

  setTimeout(() => {
    sprite.src = player.sprite;
    document.getElementById('battle-player-name').textContent = player.name;
  }, 1200);

  setTimeout(() => {
    sprite.classList.remove('evolving');
    renderBattleField();
    document.getElementById('battle-message').textContent = t('evolvedMsg', { from: evolved.from, to: evolved.to });
    movesEl.hidden = false;
    movesEl.innerHTML = `<button class="rpg-btn rpg-btn-primary" id="btn-evolve-continue">${t('next')}</button>`;
    document.getElementById('btn-evolve-continue').onclick = onDone;
  }, 2400);
}

function showMoveSelection() {
  document.getElementById('battle-question').hidden = true;
  document.getElementById('battle-message').textContent = t('chooseMove');

  const movesEl = document.getElementById('battle-moves');
  movesEl.hidden = false;
  movesEl.innerHTML = '';

  const playerMoves = SAVE.game.creature.moves;
  const tiers = [
    { key: 'easy', label: moveName(playerMoves.easy) },
    { key: 'medium', label: moveName(playerMoves.medium) },
    { key: 'hard', label: moveName(playerMoves.hard) }
  ];

  tiers.forEach(tier => {
    const range = MOVE_TIERS[tier.key].correctDmg;
    const btn = document.createElement('button');
    btn.className = `move-btn tier-${tier.key}`;
    btn.innerHTML = `<span>${tier.label}</span><span>${t('moveDesc', { min: range[0], max: range[1] })}</span>`;
    btn.onclick = () => selectMove(tier.key);
    movesEl.appendChild(btn);
  });
}

const MAX_ANSWER_DIGITS = 5;

function selectMove(tier) {
  const question = generateQuestion(tier, SAVE.game.creature.level);
  currentBattle.pendingTier = tier;
  currentBattle.pendingQuestion = question;
  currentBattle.typedAnswer = '';

  document.getElementById('battle-moves').hidden = true;
  document.getElementById('battle-message').textContent = t('answerQuestion');

  const qEl = document.getElementById('battle-question');
  qEl.hidden = false;
  document.getElementById('question-text').textContent = question.text;
  document.getElementById('keypad').hidden = false;
  setNotepadProblem(question.a, question.b, question.op);

  const display = document.getElementById('answer-display');
  display.classList.remove('correct', 'wrong');
  updateAnswerDisplay();

  document.querySelectorAll('.keypad-btn').forEach(b => { b.disabled = false; });
}

function updateAnswerDisplay() {
  const display = document.getElementById('answer-display');
  display.textContent = currentBattle.typedAnswer || ' ';
}

function pressKeypad(key) {
  if (!currentBattle || !currentBattle.pendingQuestion) return;

  if (key === 'clear') {
    currentBattle.typedAnswer = currentBattle.typedAnswer.slice(0, -1);
    updateAnswerDisplay();
  } else if (key === 'submit') {
    if (currentBattle.typedAnswer === '') return;
    submitAnswer(Number(currentBattle.typedAnswer));
  } else {
    if (currentBattle.typedAnswer.length >= MAX_ANSWER_DIGITS) return;
    currentBattle.typedAnswer += key;
    updateAnswerDisplay();
  }
}

function setupKeypad() {
  document.querySelectorAll('.keypad-btn[data-key]').forEach(btn => {
    btn.addEventListener('click', () => pressKeypad(btn.getAttribute('data-key')));
  });
  document.getElementById('btn-submit-answer').addEventListener('click', () => pressKeypad('submit'));

  document.addEventListener('keydown', (e) => {
    if (document.getElementById('battle-question').hidden) return;
    if (/^[0-9]$/.test(e.key)) { pressKeypad(e.key); e.preventDefault(); }
    else if (e.key === 'Backspace') { pressKeypad('clear'); e.preventDefault(); }
    else if (e.key === 'Enter') { pressKeypad('submit'); e.preventDefault(); }
  });
}

function submitAnswer(chosenValue) {
  const { pendingTier: tier, pendingQuestion: question, opponent } = currentBattle;
  const player = SAVE.game.creature;
  const isCorrect = chosenValue === question.answer;

  document.getElementById('keypad').hidden = true;
  document.getElementById('notepad').hidden = true;
  document.getElementById('battle-box').classList.remove('notepad-mode');
  document.getElementById('answer-display').classList.add(isCorrect ? 'correct' : 'wrong');

  recordAnswer(tier, isCorrect);
  recordRecipeStat(question.recipeKey, isCorrect);

  let message;
  if (isCorrect) {
    const range = MOVE_TIERS[tier].correctDmg;
    const base = randInt(range[0], range[1]);
    const { mult, label } = typeMultiplier(player.type, opponent.type);
    const dmg = Math.round(base * mult);
    opponent.hp = Math.max(0, opponent.hp - dmg);
    const move = moveName(player.moves[tier]);
    message = t('correctMsg', { player: player.name, opp: opponent.name, move, dmg });
    if (label === 'super') message += t('superEffective');
    if (label === 'weak') message += t('notVeryEffective');
    currentBattle.pendingXpResult = awardXp(player, MOVE_TIERS[tier].xp);
  } else {
    const range = MOVE_TIERS[tier].wrongDmg;
    const dmg = randInt(range[0], range[1]);
    player.hp = Math.max(0, player.hp - dmg);
    const move = moveName(opponent.moves[tier]);
    message = t('wrongMsg', { player: player.name, opp: opponent.name, move, dmg });
    message += t('correctAnswerWas', { answer: question.answer });
  }

  persist();
  renderBattleField();
  playHitEffect(isCorrect ? 'opponent' : 'player');
  document.getElementById('battle-message').textContent = message;

  const movesEl = document.getElementById('battle-moves');
  movesEl.hidden = false;
  movesEl.innerHTML = `<button class="rpg-btn rpg-btn-primary" id="btn-battle-continue">${t('next')}</button>`;
  document.getElementById('btn-battle-continue').onclick = proceedAfterAnswer;
}

function proceedAfterAnswer() {
  const { opponent } = currentBattle;
  const player = SAVE.game.creature;

  const xpResult = currentBattle.pendingXpResult;
  if (xpResult && xpResult.evolved) {
    currentBattle.pendingXpResult = null;
    playEvolutionSequence(xpResult.evolved, proceedAfterAnswer);
    return;
  }
  currentBattle.pendingXpResult = null;

  if (opponent.hp <= 0) {
    handleVictory();
  } else if (player.hp <= 0) {
    handleDefeat();
  } else {
    showMoveSelection();
  }
}

function handleVictory() {
  const { trainer, opponent } = currentBattle;

  playBgm(BGM_VICTORY);

  SAVE.stats.trainersBeaten++;
  persist();

  const message = t('opponentFainted', { creature: opponent.name, trainer: trainer.name }) +
    '<br><br>' + t('trainerVictoryTown', { trainer: trainer.name, name: SAVE.profile.name });

  document.getElementById('battle-question').hidden = true;
  document.getElementById('battle-message').innerHTML = message;
  const movesEl = document.getElementById('battle-moves');
  movesEl.hidden = false;
  movesEl.innerHTML = `<button class="rpg-btn rpg-btn-primary" id="btn-battle-end">${t('victoryContinue')}</button>`;
  document.getElementById('btn-battle-end').onclick = () => {
    currentBattle = null;
    showScreen('screen-town');
    renderTown();
  };
}

function handleDefeat() {
  const { opponent } = currentBattle;
  const player = SAVE.game.creature;

  playBgm(null);

  document.getElementById('battle-question').hidden = true;
  document.getElementById('battle-message').textContent = t('playerFainted', { creature: player.name });
  const movesEl = document.getElementById('battle-moves');
  movesEl.hidden = false;
  movesEl.innerHTML = `<button class="rpg-btn rpg-btn-primary" id="btn-battle-end">${t('defeatContinue')}</button>`;
  document.getElementById('btn-battle-end').onclick = () => {
    player.hp = player.maxHp;
    SAVE.game.position = { x: HEALER_POS.x, y: Math.min(MAP_ROWS - 2, HEALER_POS.y + 1) };
    persist();
    currentBattle = null;
    showScreen('screen-town');
    renderTown();
  };
}
