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
  const player = activeCreature();
  const opp = currentBattle.opponent;

  document.getElementById('battle-opp-name').textContent = opp.name;
  document.getElementById('battle-opp-sprite').src = opp.sprite;
  setHpBar(document.getElementById('battle-opp-hp-fill'), opp.hp, opp.maxHp);

  document.getElementById('battle-player-name').textContent = creatureDisplayName(player);
  document.getElementById('battle-player-sprite').src = player.sprite;
  setHpBar(document.getElementById('battle-player-hp-fill'), player.hp, player.maxHp);
  setXpBar(document.getElementById('battle-level-label'), document.getElementById('battle-xp-fill'), player);
}

// Adds XP, applying as many level-ups as it crosses in one go. Crossing from
// level MAX_MATH_LEVEL (8) into 9 either evolves the creature (if it has a
// next stage, restarting the curriculum at level 1) or — once it's fully
// evolved — just keeps leveling past 8 with no cap, and the first time that
// happens rewards a new wild Pokémon (a Poké Ball) for the player's collection.
function awardXp(creature, amount) {
  creature.xp += amount;
  let evolved = null;
  let caughtSpeciesId = null;
  let notepadHintDue = false;

  while (creature.xp >= XP_PER_LEVEL) {
    creature.xp -= XP_PER_LEVEL;
    const wasAtCap = creature.level === MAX_MATH_LEVEL;
    creature.level += 1;
    creature.maxHp += LEVEL_UP_HP_BONUS;
    creature.hp = creature.maxHp;

    // One-time tip, the first time any owned Pokémon ever reaches level 3 —
    // marked immediately so it can never fire twice, even if this creature
    // later evolves (resetting to level 1) and climbs back through level 3.
    if (creature.level === 3 && !SAVE.flags.notepadHintShown) {
      SAVE.flags.notepadHintShown = true;
      notepadHintDue = true;
    }

    if (wasAtCap) {
      if (hasNextEvolution(creature.id)) {
        const nextBase = CREATURES[pickNextEvolutionId(creature.id)];
        evolved = { from: CREATURES[creature.id].name, to: nextBase.name };
        creature.id = nextBase.id;
        creature.type = nextBase.type;
        creature.sprite = nextBase.sprite;
        creature.moves = nextBase.moves;
        creature.level = 1;
      } else {
        caughtSpeciesId = WILD_CREATURE_IDS[randInt(0, WILD_CREATURE_IDS.length - 1)];
      }
    }
  }
  return { evolved, caughtSpeciesId, notepadHintDue };
}

// Plays the evolution flash on the player's battle sprite, swapping to the
// new art mid-flash, then shows a message before handing control back.
function playEvolutionSequence(evolved, onDone) {
  const player = activeCreature();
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
    document.getElementById('battle-player-name').textContent = creatureDisplayName(player);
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

// Shown once, the first time a fully-evolved Pokémon hits level 9 — deferred
// until the battle itself finishes (see returnToTownAfterBattle). The player
// taps the Poké Ball themselves to open it (clearer for a young player than
// an autoplaying text message), then it flashes and the catch is revealed,
// added to the collection, and named (defaulting to its species name — see
// promptNickname in main.js).
const CATCH_OPEN_MS = 750;

function playNewPokemonSequence(speciesId, onDone) {
  const base = CREATURES[speciesId];
  const pokemon = createPokemon(speciesId);
  SAVE.game.pokemon.push(pokemon);
  persist();

  openModal(`
    <h2>${t('newPokeballTitle')}</h2>
    <div class="catch-stage">
      <div class="catch-flash" id="catch-flash"></div>
      <img class="catch-pokeball idle-bounce" id="catch-pokeball" src="assets/sprites/pokeball.png" alt="">
      <img class="catch-creature" id="catch-creature-sprite" src="${base.sprite}" alt="${base.name}" hidden>
    </div>
    <p class="npc-text" id="catch-message">${t('catchTapMsg')}</p>
    <div id="catch-actions"></div>
  `);

  document.getElementById('catch-pokeball').addEventListener('click', function openBall() {
    this.classList.remove('idle-bounce');
    this.classList.add('opening');

    setTimeout(() => {
      document.getElementById('catch-pokeball').hidden = true;
      document.getElementById('catch-flash').classList.add('flashing');

      const spriteEl = document.getElementById('catch-creature-sprite');
      spriteEl.hidden = false;
      spriteEl.classList.add('pop-in');

      document.getElementById('catch-message').innerHTML =
        t('newPokeballMsg', { creature: base.name }) + '<br><br>' + t('switchPokemonTip');
      document.getElementById('catch-actions').innerHTML =
        `<button class="rpg-btn rpg-btn-primary" id="btn-caught-continue" style="margin-top:14px;">${t('next')}</button>`;
      document.getElementById('btn-caught-continue').onclick = () => {
        closeModal();
        promptNickname(pokemon, base.name, onDone);
      };
    }, CATCH_OPEN_MS);
  }, { once: true });
}

function showMoveSelection() {
  document.getElementById('battle-question').hidden = true;
  document.getElementById('battle-message').textContent = t('chooseMove');

  const movesEl = document.getElementById('battle-moves');
  movesEl.hidden = false;
  movesEl.innerHTML = '';

  const playerMoves = activeCreature().moves;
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
  const question = generateQuestion(tier, activeCreature().level);
  currentBattle.pendingTier = tier;
  currentBattle.pendingQuestion = question;
  currentBattle.typedAnswer = '';

  hideNotepadHint();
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

  if (currentBattle.notepadHintPending) {
    currentBattle.notepadHintPending = false;
    showNotepadHint();
  }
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
    else if (e.key === 'Enter') {
      // Only treat Enter as "submit" when it's typed blind (no keypad button
      // focused) — a TV remote/keyboard user who arrow-navigated onto a
      // specific keypad button (see remote-nav.js) needs Enter to press
      // THAT button instead, so it can still type digits one at a time.
      const focusedKeypadBtn = document.activeElement && document.activeElement.closest && document.activeElement.closest('#keypad');
      if (!focusedKeypadBtn) { pressKeypad('submit'); e.preventDefault(); }
    }
  });
}

function submitAnswer(chosenValue) {
  const { pendingTier: tier, pendingQuestion: question, opponent } = currentBattle;
  const player = activeCreature();
  const playerName = creatureDisplayName(player);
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
    message = t('correctMsg', { player: playerName, opp: opponent.name, move, dmg });
    if (label === 'super') message += t('superEffective');
    if (label === 'weak') message += t('notVeryEffective');
    currentBattle.pendingXpResult = awardXp(player, MOVE_TIERS[tier].xp);
    if (currentBattle.pendingXpResult.notepadHintDue) currentBattle.notepadHintPending = true;
  } else {
    const range = MOVE_TIERS[tier].wrongDmg;
    const dmg = randInt(range[0], range[1]);
    player.hp = Math.max(0, player.hp - dmg);
    const move = moveName(opponent.moves[tier]);
    message = t('wrongMsg', { player: playerName, opp: opponent.name, move, dmg });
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
  const player = activeCreature();

  const xpResult = currentBattle.pendingXpResult;
  currentBattle.pendingXpResult = null;

  // A new-Pokémon-caught reward is deferred until the battle itself is over
  // (see returnToTownAfterBattle) instead of interrupting the fight —
  // evolution still plays right away, mid-battle, as before.
  if (xpResult && xpResult.caughtSpeciesId) {
    currentBattle.pendingCatch = xpResult.caughtSpeciesId;
  }

  if (xpResult && xpResult.evolved) {
    playEvolutionSequence(xpResult.evolved, proceedAfterAnswer);
    return;
  }

  if (opponent.hp <= 0) {
    handleVictory();
  } else if (player.hp <= 0) {
    handleDefeat();
  } else {
    showMoveSelection();
  }
}

// Shared by handleVictory/handleDefeat: plays the deferred Poké Ball reveal
// (if one was earned mid-battle) before actually returning to town, so it
// never interrupts an ongoing fight. preTownSetup runs right before the
// screen switch either way (handleDefeat uses it to heal/reposition).
function returnToTownAfterBattle(preTownSetup) {
  const pendingCatch = currentBattle && currentBattle.pendingCatch;
  if (pendingCatch) {
    currentBattle.pendingCatch = null;
    playNewPokemonSequence(pendingCatch, () => returnToTownAfterBattle(preTownSetup));
    return;
  }
  if (preTownSetup) preTownSetup();
  currentBattle = null;
  showScreen('screen-town');
  renderTown();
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
  document.getElementById('btn-battle-end').onclick = () => returnToTownAfterBattle();
}

function handleDefeat() {
  const { opponent } = currentBattle;
  const player = activeCreature();

  playBgm(null);

  document.getElementById('battle-question').hidden = true;
  document.getElementById('battle-message').textContent = t('playerFainted', { creature: creatureDisplayName(player) });
  const movesEl = document.getElementById('battle-moves');
  movesEl.hidden = false;
  movesEl.innerHTML = `<button class="rpg-btn rpg-btn-primary" id="btn-battle-end">${t('defeatContinue')}</button>`;
  document.getElementById('btn-battle-end').onclick = () => {
    returnToTownAfterBattle(() => {
      player.hp = player.maxHp;
      SAVE.game.position = { x: HEALER_POS.x, y: Math.min(MAP_ROWS - 2, HEALER_POS.y + 1) };
      persist();
    });
  };
}
