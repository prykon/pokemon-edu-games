// Per-gender walk-sprite config: each sheet's frame set, which frame index is
// its neutral standing pose (differs between the two source sheets), and
// which facing direction needs its "left" frames mirrored to get the other
// horizontal direction (the two sheets were drawn facing opposite ways).
const PLAYER_SPRITE_CONFIG = {
  girl: { frames: GIRL_WALK_FRAMES, neutralFrame: 1, mirrorOnFacing: 'left' },
  boy: { frames: BOY_WALK_FRAMES, neutralFrame: 0, mirrorOnFacing: 'right' }
};

let facing = 'down';
let walkFrame = PLAYER_SPRITE_CONFIG[SAVE.profile.gender === 'boy' ? 'boy' : 'girl'].neutralFrame;
let walkAnimTimer = null;

// Matches the CSS move transition (0.45s) split across the 3 walk frames,
// so a single tile move plays the full step cycle instead of just one frame.
const WALK_STEP_MS = 150;

function animateWalkCycle() {
  const neutralFrame = PLAYER_SPRITE_CONFIG[SAVE.profile.gender === 'boy' ? 'boy' : 'girl'].neutralFrame;
  if (walkAnimTimer) clearInterval(walkAnimTimer);
  const frames = [0, 1, 2];
  let i = 0;
  walkFrame = frames[i];
  updatePlayerImage();
  walkAnimTimer = setInterval(() => {
    i++;
    if (i >= frames.length) {
      clearInterval(walkAnimTimer);
      walkAnimTimer = null;
      walkFrame = neutralFrame; // settle back on the neutral standing pose
      updatePlayerImage();
      return;
    }
    walkFrame = frames[i];
    updatePlayerImage();
  }, WALK_STEP_MS);
}

function getTrainerAt(x, y) {
  return TRAINERS.find(tr => tr.pos.x === x && tr.pos.y === y) || null;
}

function isHealerAt(x, y) {
  return HEALER_POS.x === x && HEALER_POS.y === y;
}

function isSchoolAt(x, y) {
  return SCHOOL_POS.x === x && SCHOOL_POS.y === y;
}

// Sprites are smaller than a tile (SPRITE_PX < TILE_PX), so this offset
// keeps them centered within their tile instead of hugging its top-left corner.
const SPRITE_OFFSET = (TILE_PX - SPRITE_PX) / 2;

function placeSprite(el, x, y) {
  el.style.left = (x * TILE_PX + SPRITE_OFFSET) + 'px';
  el.style.top = (y * TILE_PX + SPRITE_OFFSET) + 'px';
}

// How far (in tiles, Chebyshev distance) a respawned trainer must be from
// the player's current tile, so a fresh encounter can never appear right
// next to them and get walked into by accident right after a battle ends.
const TRAINER_MIN_SPAWN_DISTANCE = 2;

// Reshuffles every trainer's Pokémon and position — called on every town
// render, which covers both "game loads" (new game / continue) and
// "finished a battle" (renderTown() is only ever called at those points).
function respawnTrainers() {
  const creatureIds = WILD_CREATURE_IDS;
  const px = SAVE.game.position.x;
  const py = SAVE.game.position.y;
  const level = activeCreature() ? activeCreature().level : 1;
  const usedPositions = [];

  TRAINERS.forEach(trainer => {
    trainer.creature = creatureIds[randInt(0, creatureIds.length - 1)];
    trainer.maxHp = randInt(50, 70) + (level - 1) * 12;

    let pos;
    let attempts = 0;
    do {
      pos = { x: randInt(1, MAP_COLS - 2), y: randInt(1, MAP_ROWS - 2) };
      attempts++;
    } while (
      attempts < 200 && (
        !isWalkable(pos.x, pos.y) ||
        (pos.x === HEALER_POS.x && pos.y === HEALER_POS.y) ||
        Math.max(Math.abs(pos.x - px), Math.abs(pos.y - py)) < TRAINER_MIN_SPAWN_DISTANCE ||
        usedPositions.some(p => p.x === pos.x && p.y === pos.y)
      )
    );
    trainer.pos = pos;
    usedPositions.push(pos);
  });
}

function renderTown() {
  respawnTrainers();

  const map = document.getElementById('town-map');
  map.innerHTML = '';
  map.style.width = (MAP_COLS * TILE_PX) + 'px';
  map.style.height = (MAP_ROWS * TILE_PX) + 'px';
  map.style.setProperty('--tile-px', SPRITE_PX + 'px');

  const healer = document.createElement('div');
  healer.className = 'town-sprite healer';
  placeSprite(healer, HEALER_POS.x, HEALER_POS.y);
  healer.innerHTML = '<img src="assets/sprites/overworld/pokemon_center.png" alt="">';
  map.appendChild(healer);

  const school = document.createElement('div');
  school.className = 'town-sprite school';
  placeSprite(school, SCHOOL_POS.x, SCHOOL_POS.y);
  school.innerHTML = '<img src="assets/sprites/overworld/school.png" alt="">';
  map.appendChild(school);

  TRAINERS.forEach(trainer => {
    const el = document.createElement('div');
    el.className = 'town-sprite trainer';
    el.id = 'trainer-' + trainer.id;
    placeSprite(el, trainer.pos.x, trainer.pos.y);
    const img = document.createElement('img');
    img.src = CREATURES[trainer.creature].sprite;
    img.alt = CREATURES[trainer.creature].name;
    el.appendChild(img);
    map.appendChild(el);
  });

  const player = document.createElement('div');
  player.className = 'town-sprite player';
  player.id = 'town-player';
  placeSprite(player, SAVE.game.position.x, SAVE.game.position.y);
  const pimg = document.createElement('img');
  pimg.id = 'town-player-img';
  pimg.alt = 'player';
  player.appendChild(pimg);
  map.appendChild(player);
  updatePlayerImage();

  updateTownHud();
  updateCamera();
}

// Picks which sprite image to show for the player: both genders use real
// directional walk-cycle frames, but there's no separate drawn "right" set
// for either — each sheet only has "left" side-profile frames, mirrored for
// the other horizontal direction. Which direction needs mirroring depends on
// which way that sheet's art was actually drawn facing (see
// PLAYER_SPRITE_CONFIG), so it differs between the girl and boy sprites.
function updatePlayerImage() {
  const img = document.getElementById('town-player-img');
  if (!img) return;

  const config = PLAYER_SPRITE_CONFIG[SAVE.profile.gender === 'boy' ? 'boy' : 'girl'];
  const dir = facing === 'right' ? 'left' : facing;
  img.src = config.frames[dir][walkFrame];
  img.parentElement.classList.toggle('mirrored', facing === config.mirrorOnFacing);
}

// A deliberate baseline zoom (independent of viewport size) so the map
// never renders at a flat, zoomed-all-the-way-out 1:1 scale.
const MIN_ZOOM = 1.15;

// Keeps the player centered in the viewport, sliding the map underneath as
// they walk. The map is scaled up — by MIN_ZOOM at minimum, more if needed —
// so it's always at least as large as the viewport in both dimensions; the
// pan is then clamped so a map edge can never scroll inward of the viewport
// edge and expose the wrap's background behind it.
function updateCamera() {
  const wrap = document.getElementById('town-map-wrap');
  const map = document.getElementById('town-map');
  if (!wrap || !map) return;

  const viewportW = wrap.clientWidth;
  const viewportH = wrap.clientHeight;
  const mapW = MAP_COLS * TILE_PX;
  const mapH = MAP_ROWS * TILE_PX;

  const scale = Math.max(MIN_ZOOM, viewportW / mapW, viewportH / mapH);
  const visibleW = viewportW / scale;
  const visibleH = viewportH / scale;

  const playerCenterX = (SAVE.game.position.x + 0.5) * TILE_PX;
  const playerCenterY = (SAVE.game.position.y + 0.5) * TILE_PX;

  const camX = Math.max(0, Math.min(playerCenterX - visibleW / 2, mapW - visibleW));
  const camY = Math.max(0, Math.min(playerCenterY - visibleH / 2, mapH - visibleH));

  map.style.transform = `scale(${scale}) translate(${-camX}px, ${-camY}px)`;
}

// Moves just the player sprite + camera, instead of rebuilding the whole
// map, so the CSS transition can smoothly slide between tiles.
function updatePlayerSprite() {
  const player = document.getElementById('town-player');
  if (!player) return;
  placeSprite(player, SAVE.game.position.x, SAVE.game.position.y);
  animateWalkCycle();
  updateCamera();
  updateTownHud();
}

function updateTownHud() {
  document.getElementById('hud-player-name').textContent = SAVE.profile.name;
  const creature = activeCreature();
  if (creature) {
    document.getElementById('hud-creature-name').textContent = creatureDisplayName(creature);
    setHpBar(document.getElementById('hud-hp-fill'), creature.hp, creature.maxHp);
    setXpBar(document.getElementById('hud-level-label'), document.getElementById('hud-xp-fill'), creature);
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
  const turnedOnly = facing !== dir;
  facing = dir;
  if (turnedOnly) updatePlayerImage();

  const { dx, dy } = offsetFor(dir);
  const nx = SAVE.game.position.x + dx;
  const ny = SAVE.game.position.y + dy;

  const trainer = getTrainerAt(nx, ny);
  if (trainer) {
    interactWithTrainer(trainer);
    return;
  }
  if (isSchoolAt(nx, ny)) {
    interactWithSchool();
    return;
  }
  if (!isWalkable(nx, ny)) return;

  SAVE.game.position = { x: nx, y: ny };
  persist();
  updatePlayerSprite();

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
  if (isSchoolAt(fx, fy)) {
    interactWithSchool();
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

// Heals every owned Pokémon, not just the active one — now that you can
// switch your active battler (see openPokemonMenu), a switched-out Pokémon
// has no other way to recover HP it lost while it was the one battling.
function healAtCenter() {
  const wasFull = SAVE.game.pokemon.every(p => p.hp >= p.maxHp);
  SAVE.game.pokemon.forEach(p => { p.hp = p.maxHp; });
  persist();
  updateTownHud();
  if (!wasFull) {
    showTownMessage(t('healerGreeting') + '<br><br>' + t('healerDone', { creature: creatureDisplayName(activeCreature()) }));
  }
}

function interactWithTrainer(trainer) {
  const oppBase = CREATURES[trainer.creature];
  showTownMessage(
    t('trainerIntro', { trainer: trainer.name, name: SAVE.profile.name, creature: oppBase.name }),
    () => startBattle(trainer)
  );
}

function setupTownControls() {
  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('screen-town').classList.contains('active')) return;
    // While a modal (pause menu, stats, a message box...) is open on top of
    // the map, arrow/accept keys belong to remote-nav.js's generic
    // focus-based navigation of that modal, not to player movement/interact.
    if (document.getElementById('modal-overlay').hidden === false) return;
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      w: 'up', s: 'down', a: 'left', d: 'right' };
    if (map[e.key]) { movePlayer(map[e.key]); e.preventDefault(); }
    if (e.key === ' ' || e.key === 'Enter') { interactFacing(); e.preventDefault(); }
  });

  document.getElementById('btn-menu').addEventListener('click', openPauseMenu);
  document.getElementById('btn-stats').addEventListener('click', openStatsMenu);
  document.getElementById('btn-pokemon').addEventListener('click', openPokemonMenu);
  document.getElementById('btn-howtoplay').addEventListener('click', openHowToPlayMenu);

  window.addEventListener('resize', updateCamera);
  window.addEventListener('orientationchange', () => setTimeout(updateCamera, 100));

  setupSwipeControls();
}

// Touch/pen/mouse swipe-and-hold movement for tablets: once a swipe crosses
// SWIPE_THRESHOLD px in a dominant direction, that direction is locked in and
// repeated on an interval for as long as the pointer stays down — the same
// feel as holding an arrow key (which auto-repeats keydown) rather than a
// one-shot flick per swipe.
function setupSwipeControls() {
  const el = document.getElementById('town-map-wrap');
  if (!el) return;
  const SWIPE_THRESHOLD = 24;
  const REPEAT_MS = 450; // matches the move transition duration

  let active = false;
  let startX = 0;
  let startY = 0;
  let dir = null;
  let repeatTimer = null;

  function stop() {
    active = false;
    dir = null;
    if (repeatTimer) { clearInterval(repeatTimer); repeatTimer = null; }
  }

  el.addEventListener('pointerdown', (e) => {
    if (document.getElementById('modal-overlay').hidden === false) return;
    active = true;
    dir = null;
    startX = e.clientX;
    startY = e.clientY;
    el.setPointerCapture(e.pointerId);
  });

  el.addEventListener('pointermove', (e) => {
    if (!active || dir) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD) return;
    dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    movePlayer(dir);
    repeatTimer = setInterval(() => movePlayer(dir), REPEAT_MS);
  });

  el.addEventListener('pointerup', (e) => {
    const wasTap = active && !dir;
    stop();
    if (wasTap) tapInteractAt(e.clientX, e.clientY);
  });
  el.addEventListener('pointercancel', stop);
  el.addEventListener('pointerleave', stop);
}

// Tapping directly on a trainer or the Pokémon Center interacts with them —
// the touch/mouse equivalent of walking up to one, used instead of a
// dedicated action button (which has been removed in favor of this).
function tapInteractAt(clientX, clientY) {
  if (document.getElementById('modal-overlay').hidden === false) return;
  const target = document.elementFromPoint(clientX, clientY);
  if (!target) return;
  const trainerEl = target.closest('.town-sprite.trainer');
  if (trainerEl) {
    const trainer = TRAINERS.find(tr => 'trainer-' + tr.id === trainerEl.id);
    if (trainer) interactWithTrainer(trainer);
    return;
  }
  if (target.closest('.town-sprite.healer')) {
    healAtCenter();
    return;
  }
  if (target.closest('.town-sprite.school')) {
    interactWithSchool();
  }
}

function openHowToPlayMenu() {
  openModal(`
    <h2>${t('howToPlayTitle')}</h2>
    <p class="npc-text">${t('howToPlayP1')}</p>
    <p class="npc-text" style="margin-top:10px;">${t('howToPlayP2')}</p>
    <p class="npc-text" style="margin-top:10px;">${t('howToPlayP3')}</p>
    <button class="rpg-btn rpg-btn-primary" id="btn-howtoplay-close" style="margin-top:14px;">${t('close')}</button>
  `);
  document.getElementById('btn-howtoplay-close').onclick = closeModal;
}

// Lists every Pokémon the player owns (starter plus any caught as a
// level-9 reward — see playNewPokemonSequence in battle.js), lets them
// rename any of them (including the starter), and switch which one walks
// around town and battles — only the active one ever gains XP/levels/evolves.
function openPokemonMenu() {
  const rows = SAVE.game.pokemon.map((p, i) => {
    const species = CREATURES[p.id];
    const isActive = i === SAVE.game.activeIndex;
    const actionHtml = isActive
      ? `<span class="active-badge">${t('activeLabel')}</span>`
      : `<button class="rpg-btn small-btn" data-switch-index="${i}">${t('switchActive')}</button>`;
    return `
      <div class="stats-row pokemon-row">
        <img class="pokemon-row-sprite" src="${p.sprite}" alt="${species.name}">
        <span class="pokemon-row-info">${escapeHtml(creatureDisplayName(p))} <small>(${species.name}, Lv.${p.level})</small></span>
        ${actionHtml}
        <button class="rpg-btn small-btn" data-rename-index="${i}">${t('rename')}</button>
      </div>`;
  }).join('');

  openModal(`
    <h2>${t('myPokemon')}</h2>
    ${rows}
    <button class="rpg-btn rpg-btn-primary" id="btn-pokemon-close" style="margin-top:14px;">${t('close')}</button>
  `);

  document.querySelectorAll('[data-rename-index]').forEach(btn => {
    btn.onclick = () => {
      const p = SAVE.game.pokemon[Number(btn.getAttribute('data-rename-index'))];
      promptNickname(p, CREATURES[p.id].name, openPokemonMenu);
    };
  });
  document.querySelectorAll('[data-switch-index]').forEach(btn => {
    btn.onclick = () => {
      SAVE.game.activeIndex = Number(btn.getAttribute('data-switch-index'));
      persist();
      updateTownHud();
      openPokemonMenu();
    };
  });
  document.getElementById('btn-pokemon-close').onclick = closeModal;
}

function openStatsMenu() {
  const s = SAVE.stats;
  const totalCorrect = s.easy.correct + s.medium.correct + s.hard.correct;
  const totalWrong = s.easy.wrong + s.medium.wrong + s.hard.wrong;
  const totalAnswered = totalCorrect + totalWrong;
  const acc = totalAnswered ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  // Per math-skill accuracy (operation + digit count), worst-first, so it's
  // obvious at a glance which kind of problem needs the most practice.
  const recipeRows = ALL_RECIPE_KEYS
    .map(key => {
      const rec = s.byRecipe[key] || { correct: 0, wrong: 0 };
      const total = rec.correct + rec.wrong;
      return { key, correct: rec.correct, total, pct: total ? Math.round((rec.correct / total) * 100) : null };
    })
    .filter(r => r.total > 0)
    .sort((a, b) => a.pct - b.pct)
    .map(r => `<div class="stats-row"><span>${recipeLabelFor(r.key)}</span><span>${r.correct} / ${r.total} (${r.pct}%)</span></div>`)
    .join('');

  openModal(`
    <h2>${t('statsBtn')}</h2>
    <div class="stats-row"><span>${t('trainersBeaten')}</span><span>${SAVE.stats.trainersBeaten}</span></div>
    <h2 style="margin-top:14px;">${t('statsTitle')}</h2>
    <div class="stats-row"><span>${t('totalCorrect')}</span><span>${totalCorrect}</span></div>
    <div class="stats-row"><span>${t('totalWrong')}</span><span>${totalWrong}</span></div>
    <div class="stats-row"><span>${t('accuracy')}</span><span>${acc}%</span></div>
    <p class="npc-text" style="margin-top:10px;">${t('byDifficulty')}</p>
    <div class="stats-row"><span>${t('easy')}</span><span>${s.easy.correct} / ${s.easy.correct + s.easy.wrong}</span></div>
    <div class="stats-row"><span>${t('medium')}</span><span>${s.medium.correct} / ${s.medium.correct + s.medium.wrong}</span></div>
    <div class="stats-row"><span>${t('hard')}</span><span>${s.hard.correct} / ${s.hard.correct + s.hard.wrong}</span></div>
    <p class="npc-text" style="margin-top:10px;">${t('byMathSkill')}</p>
    ${recipeRows || `<p class="npc-text">${t('noAttemptsYet')}</p>`}

    <button class="rpg-btn rpg-btn-primary" id="btn-stats-close" style="margin-top:14px;">${t('close')}</button>
  `);

  document.getElementById('btn-stats-close').onclick = closeModal;
}

function openPauseMenu() {
  openModal(`
    <h2>${t('pauseTitle')}</h2>

    <div class="field-row">
      <label>${t('changeLanguage')}</label>
      <div class="choice-group">
        <button class="choice-btn ${currentLang === 'en' ? 'selected' : ''}" id="pause-lang-en">English</button>
        <button class="choice-btn ${currentLang === 'es' ? 'selected' : ''}" id="pause-lang-es">Español</button>
      </div>
    </div>

    <div class="field-row" style="margin-top:14px;">
      <label>${t('sfxVolumeLabel')}</label>
      <input type="range" id="pause-sfx-volume" min="0" max="100" step="5" value="${Math.round(SAVE.settings.sfxVolume * 100)}">
    </div>

    <div class="field-row">
      <label>${t('musicVolumeLabel')}</label>
      <input type="range" id="pause-music-volume" min="0" max="100" step="5" value="${Math.round(SAVE.settings.musicVolume * 100)}">
    </div>

    <button class="rpg-btn rpg-btn-primary" id="btn-resume">${t('resume')}</button>
    <button class="rpg-btn" id="btn-reset-game">${t('resetGame')}</button>
  `);

  document.getElementById('btn-resume').onclick = closeModal;
  document.getElementById('pause-sfx-volume').addEventListener('input', (e) => {
    SAVE.settings.sfxVolume = Number(e.target.value) / 100;
    persist();
  });
  document.getElementById('pause-music-volume').addEventListener('input', (e) => {
    SAVE.settings.musicVolume = Number(e.target.value) / 100;
    persist();
    applyMusicVolume();
  });
  document.getElementById('pause-lang-en').onclick = () => { switchLanguage('en'); openPauseMenu(); };
  document.getElementById('pause-lang-es').onclick = () => { switchLanguage('es'); openPauseMenu(); };

  // Math ops/digits are no longer user-selectable — difficulty is driven by
  // the player's level curriculum instead (see data.js LEVEL_UNLOCKS). The
  // corresponding field-rows (id="pause-mathops-group"/"pause-digits-group")
  // have been removed from the template above; this is the handler code
  // that used to wire them up:
  //
  // document.querySelectorAll('#pause-mathops-group .choice-btn').forEach(btn => {
  //   btn.onclick = () => {
  //     const value = btn.getAttribute('data-value');
  //     const isSelected = SAVE.settings.mathOps.includes(value);
  //     if (isSelected && SAVE.settings.mathOps.length === 1) return;
  //     SAVE.settings.mathOps = isSelected
  //       ? SAVE.settings.mathOps.filter(v => v !== value)
  //       : [...SAVE.settings.mathOps, value];
  //     persist();
  //     openPauseMenu();
  //   };
  // });
  //
  // document.querySelectorAll('#pause-digits-group .choice-btn').forEach(btn => {
  //   btn.onclick = () => {
  //     SAVE.settings.digits = Number(btn.getAttribute('data-value'));
  //     persist();
  //     openPauseMenu();
  //   };
  // });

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
