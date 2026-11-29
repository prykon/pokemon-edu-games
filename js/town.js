const TRAINER_EMOJI = {
  t1: '🎀', t2: '🧢', t3: '👩‍🌾', t4: '🧔', t5: '🧜‍♀️', t6: '🏆'
};

let facing = 'down';

function getTrainerAt(x, y) {
  return TRAINERS.find(tr => tr.pos.x === x && tr.pos.y === y) || null;
}

function isHealerAt(x, y) {
  return HEALER_POS.x === x && HEALER_POS.y === y;
}

function renderTown() {
  const map = document.getElementById('town-map');
  map.style.gridTemplateColumns = `repeat(${MAP_COLS}, 1fr)`;
  map.style.gridTemplateRows = `repeat(${MAP_ROWS}, 1fr)`;
  map.innerHTML = '';

  for (let y = 0; y < MAP_ROWS; y++) {
    for (let x = 0; x < MAP_COLS; x++) {
      const cell = document.createElement('div');
      const raw = tileAt(x, y);
      let baseClass = 'tile-grass';
      if (raw === 'T') baseClass = 'tile-tree';
      if (isHealerAt(x, y)) baseClass = 'tile-building';
      if ((x + y) % 2 === 0 && baseClass === 'tile-grass') baseClass += ' alt';
      cell.className = 'tile ' + baseClass;

      const trainer = getTrainerAt(x, y);
      if (trainer && raw !== 'T') {
        const defeated = SAVE.game.defeatedTrainers.includes(trainer.id);
        cell.classList.add('tile-npc');
        if (defeated) cell.classList.add('tile-defeated');
        const span = document.createElement('span');
        span.className = 'npc-emoji';
        span.textContent = TRAINER_EMOJI[trainer.id] || '🧑';
        cell.appendChild(span);
      }

      if (SAVE.game.position.x === x && SAVE.game.position.y === y) {
        cell.classList.add('tile-player');
        const span = document.createElement('span');
        span.className = 'player-emoji';
        span.textContent = SAVE.profile.gender === 'girl' ? '👧' : '👦';
        cell.appendChild(span);
      }

      map.appendChild(cell);
    }
  }

  updateTownHud();
  fitTownMap();
}

function fitTownMap() {
  const wrap = document.getElementById('town-map-wrap');
  const map = document.getElementById('town-map');
  if (!wrap || !map) return;

  const availW = wrap.clientWidth;
  const availH = wrap.clientHeight;
  if (!availW || !availH) return;

  const ratio = MAP_COLS / MAP_ROWS;
  let w, h;
  if (availW / availH > ratio) {
    h = availH;
    w = h * ratio;
  } else {
    w = availW;
    h = w / ratio;
  }

  map.style.width = Math.floor(w) + 'px';
  map.style.height = Math.floor(h) + 'px';
  map.style.setProperty('--tile-size', (w / MAP_COLS) + 'px');
}

function updateTownHud() {
  document.getElementById('hud-player-name').textContent = SAVE.profile.name;
  const creature = SAVE.game.creature;
  if (creature) {
    document.getElementById('hud-creature-name').textContent = creature.name;
    setHpBar(document.getElementById('hud-hp-fill'), creature.hp, creature.maxHp);
  }
}

function offsetFor(dir) {
  switch (dir) {
    case 'up': return { dx: 0, dy: -1 };
    case 'down': return { dx: 0, dy: 1 };
    case 'left': return { dx: -1, dy: 0 };
    case 'right': return { dx: 1, dy: 0 };
    default: return { dx: 0, dy: 0 };
  }
}

function movePlayer(dir) {
  if (document.getElementById('modal-overlay').hidden === false) return;
  facing = dir;
  const { dx, dy } = offsetFor(dir);
  const nx = SAVE.game.position.x + dx;
  const ny = SAVE.game.position.y + dy;

  const trainer = getTrainerAt(nx, ny);
  if (trainer) {
    interactWithTrainer(trainer);
    return;
  }
  if (!isWalkable(nx, ny)) return;

  SAVE.game.position = { x: nx, y: ny };
  persist();
  renderTown();

  if (isHealerAt(nx, ny)) {
    healAtCenter();
  }
}

function interactFacing() {
  const { dx, dy } = offsetFor(facing);
  const fx = SAVE.game.position.x + dx;
  const fy = SAVE.game.position.y + dy;
  const trainer = getTrainerAt(fx, fy);
  if (trainer) {
    interactWithTrainer(trainer);
    return;
  }
  if (isHealerAt(fx, fy)) {
    healAtCenter();
    return;
  }
  showTownMessage(t('nothingHere'));
}

function showTownMessage(text, onClose) {
  openModal(`
    <p class="npc-text">${text}</p>
    <button class="rpg-btn rpg-btn-primary" id="modal-close-btn">${t('close')}</button>
  `);
  document.getElementById('modal-close-btn').onclick = () => {
    closeModal();
    if (onClose) onClose();
  };
}

function healAtCenter() {
  const creature = SAVE.game.creature;
  const wasFull = creature.hp >= creature.maxHp;
  creature.hp = creature.maxHp;
  persist();
  updateTownHud();
  if (!wasFull) {
    showTownMessage(t('healerGreeting') + '<br><br>' + t('healerDone', { creature: creature.name }));
  }
}

function interactWithTrainer(trainer) {
  const defeated = SAVE.game.defeatedTrainers.includes(trainer.id);
  if (defeated) {
    showTownMessage(t('trainerDefeatedAlready', { trainer: trainer.name }));
    return;
  }
  const oppBase = CREATURES[trainer.creature];
  showTownMessage(
    t('trainerIntro', { trainer: trainer.name, name: SAVE.profile.name, creature: oppBase.name }),
    () => startBattle(trainer)
  );
}

function setupTownControls() {
  document.querySelectorAll('.dpad-btn[data-dir]').forEach(btn => {
    btn.addEventListener('click', () => movePlayer(btn.getAttribute('data-dir')));
  });
  document.getElementById('btn-interact').addEventListener('click', interactFacing);

  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('screen-town').classList.contains('active')) return;
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      w: 'up', s: 'down', a: 'left', d: 'right' };
    if (map[e.key]) { movePlayer(map[e.key]); e.preventDefault(); }
    if (e.key === ' ' || e.key === 'Enter') { interactFacing(); e.preventDefault(); }
  });

  document.getElementById('btn-menu').addEventListener('click', openPauseMenu);

  window.addEventListener('resize', fitTownMap);
  window.addEventListener('orientationchange', () => setTimeout(fitTownMap, 100));
}

function openPauseMenu() {
  const s = SAVE.stats;
  const totalCorrect = s.easy.correct + s.medium.correct + s.hard.correct;
  const totalWrong = s.easy.wrong + s.medium.wrong + s.hard.wrong;
  const totalAnswered = totalCorrect + totalWrong;
  const acc = totalAnswered ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  openModal(`
    <h2>${t('pauseTitle')}</h2>
    <div class="stats-row"><span>${t('trainersBeaten')}</span><span>${SAVE.game.defeatedTrainers.length} / ${TRAINERS.length}</span></div>
    <h2 style="margin-top:14px;">${t('statsTitle')}</h2>
    <div class="stats-row"><span>${t('totalCorrect')}</span><span>${totalCorrect}</span></div>
    <div class="stats-row"><span>${t('totalWrong')}</span><span>${totalWrong}</span></div>
    <div class="stats-row"><span>${t('accuracy')}</span><span>${acc}%</span></div>
    <p class="npc-text" style="margin-top:10px;">${t('byDifficulty')}</p>
    <div class="stats-row"><span>${t('easy')}</span><span>${s.easy.correct} / ${s.easy.correct + s.easy.wrong}</span></div>
    <div class="stats-row"><span>${t('medium')}</span><span>${s.medium.correct} / ${s.medium.correct + s.medium.wrong}</span></div>
    <div class="stats-row"><span>${t('hard')}</span><span>${s.hard.correct} / ${s.hard.correct + s.hard.wrong}</span></div>

    <div class="field-row" style="margin-top:14px;">
      <label>${t('changeLanguage')}</label>
      <div class="choice-group">
        <button class="choice-btn" id="pause-lang-en">English</button>
        <button class="choice-btn" id="pause-lang-es">Español</button>
      </div>
    </div>

    <button class="rpg-btn rpg-btn-primary" id="btn-resume">${t('resume')}</button>
    <button class="rpg-btn" id="btn-reset-game">${t('resetGame')}</button>
  `);

  document.getElementById('btn-resume').onclick = closeModal;
  document.getElementById('pause-lang-en').onclick = () => { switchLanguage('en'); openPauseMenu(); };
  document.getElementById('pause-lang-es').onclick = () => { switchLanguage('es'); openPauseMenu(); };
  document.getElementById('btn-reset-game').onclick = () => {
    openModal(`
      <p class="npc-text">${t('resetConfirm')}</p>
      <button class="rpg-btn rpg-btn-primary" id="btn-reset-yes">${t('yes')}</button>
      <button class="rpg-btn" id="btn-reset-no">${t('no')}</button>
    `);
    document.getElementById('btn-reset-yes').onclick = () => {
      clearSave();
      window.location.reload();
    };
    document.getElementById('btn-reset-no').onclick = openPauseMenu;
  };
}

function switchLanguage(lang) {
  SAVE.profile.lang = lang;
  setLang(lang);
  persist();
  applyStaticTranslations();
  renderTown();
}
