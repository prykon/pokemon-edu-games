let configChoice = { lang: 'en', gender: 'boy', mathOps: ['add', 'sub'], digits: 2 };

function initTitleScreen() {
  setLang(SAVE.profile.lang || 'en');
  applyStaticTranslations();

  const continueBtn = document.getElementById('btn-continue');
  if (SAVE.game.started) {
    continueBtn.hidden = false;
  } else {
    continueBtn.hidden = true;
  }

  showScreen('screen-title');
}

function resetConfigForm() {
  configChoice = {
    lang: currentLang,
    gender: 'boy',
    mathOps: [...(SAVE.settings ? SAVE.settings.mathOps : DEFAULT_MATH_SETTINGS.mathOps)],
    digits: SAVE.settings ? SAVE.settings.digits : DEFAULT_MATH_SETTINGS.digits
  };

  document.querySelectorAll('#lang-group .choice-btn').forEach(b => {
    b.classList.toggle('selected', b.getAttribute('data-value') === configChoice.lang);
  });
  document.querySelectorAll('#gender-group .choice-btn').forEach(b => {
    b.classList.toggle('selected', b.getAttribute('data-value') === configChoice.gender);
  });
  // Math ops/digits are no longer user-selectable — difficulty is driven by
  // the player's level curriculum instead (see data.js LEVEL_UNLOCKS).
  // document.querySelectorAll('#mathops-group .choice-btn').forEach(b => {
  //   b.classList.toggle('selected', configChoice.mathOps.includes(b.getAttribute('data-value')));
  // });
  // document.querySelectorAll('#digits-group .choice-btn').forEach(b => {
  //   b.classList.toggle('selected', Number(b.getAttribute('data-value')) === configChoice.digits);
  // });
  document.getElementById('input-name').value = SAVE.profile.name || '';
  document.getElementById('input-age').value = SAVE.profile.age || 8;
  document.getElementById('config-error').hidden = true;
}

function setupConfigScreen() {
  document.querySelectorAll('#lang-group .choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      configChoice.lang = btn.getAttribute('data-value');
      document.querySelectorAll('#lang-group .choice-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      setLang(configChoice.lang);
      applyStaticTranslations();
    });
  });

  document.querySelectorAll('#gender-group .choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      configChoice.gender = btn.getAttribute('data-value');
      document.querySelectorAll('#gender-group .choice-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
  });

  // Math ops/digits are no longer user-selectable — difficulty is driven by
  // the player's level curriculum instead (see data.js LEVEL_UNLOCKS).
  // document.querySelectorAll('#mathops-group .choice-btn').forEach(btn => {
  //   btn.addEventListener('click', () => {
  //     const value = btn.getAttribute('data-value');
  //     const isSelected = configChoice.mathOps.includes(value);
  //     if (isSelected && configChoice.mathOps.length === 1) return;
  //     if (isSelected) {
  //       configChoice.mathOps = configChoice.mathOps.filter(v => v !== value);
  //       btn.classList.remove('selected');
  //     } else {
  //       configChoice.mathOps.push(value);
  //       btn.classList.add('selected');
  //     }
  //   });
  // });
  //
  // document.querySelectorAll('#digits-group .choice-btn').forEach(btn => {
  //   btn.addEventListener('click', () => {
  //     configChoice.digits = Number(btn.getAttribute('data-value'));
  //     document.querySelectorAll('#digits-group .choice-btn').forEach(b => b.classList.remove('selected'));
  //     btn.classList.add('selected');
  //   });
  // });

  document.getElementById('btn-config-next').addEventListener('click', () => {
    const name = document.getElementById('input-name').value.trim();
    const age = parseInt(document.getElementById('input-age').value, 10);
    const errEl = document.getElementById('config-error');

    if (!name) {
      errEl.textContent = t('errorName');
      errEl.hidden = false;
      return;
    }
    if (!age || age < 4 || age > 16) {
      errEl.textContent = t('errorAge');
      errEl.hidden = false;
      return;
    }
    // if (!configChoice.mathOps.length) {
    //   errEl.textContent = t('errorMathOps');
    //   errEl.hidden = false;
    //   return;
    // }
    errEl.hidden = true;

    SAVE.profile.name = name;
    SAVE.profile.age = age;
    SAVE.profile.gender = configChoice.gender;
    SAVE.profile.lang = configChoice.lang;
    SAVE.settings = { mathOps: [...configChoice.mathOps], digits: configChoice.digits, sfxVolume: SAVE.settings.sfxVolume, musicVolume: SAVE.settings.musicVolume };
    setLang(configChoice.lang);
    persist();
    applyStaticTranslations();

    renderStarterScreen();
    showScreen('screen-starter');
  });
}

let selectedStarterId = null;

function renderStarterScreen() {
  selectedStarterId = null;
  applyStaticTranslations();
  document.getElementById('screen-starter').querySelector('h2').textContent = t('starterTitle');
  const subEl = document.getElementById('screen-starter').querySelector('.npc-text');
  subEl.textContent = t('starterSub', { name: SAVE.profile.name });

  const container = document.getElementById('starter-cards');
  container.innerHTML = '';

  STARTER_IDS.forEach(id => {
    const c = CREATURES[id];
    const card = document.createElement('div');
    card.className = 'starter-card';
    card.tabIndex = 0; // focusable for remote-nav.js (divs don't take focus by default)
    card.innerHTML = `
      <img class="sprite" src="${c.sprite}" alt="${c.name}">
      <div class="info">
        <strong>${c.name}</strong>
        <span class="type-badge" style="background:${TYPE_COLORS[c.type]}">${t(c.type) || c.type}</span>
      </div>
    `;
    card.addEventListener('click', () => {
      selectedStarterId = id;
      container.querySelectorAll('.starter-card').forEach(el => el.classList.remove('selected'));
      card.classList.add('selected');
      renderStarterConfirmButton();
    });
    container.appendChild(card);
  });

  renderStarterConfirmButton();
}

function renderStarterConfirmButton() {
  let btn = document.getElementById('btn-confirm-starter');
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'btn-confirm-starter';
    btn.className = 'rpg-btn rpg-btn-primary';
    document.getElementById('screen-starter').querySelector('.panel').appendChild(btn);
  }
  if (selectedStarterId) {
    const c = CREATURES[selectedStarterId];
    btn.hidden = false;
    btn.textContent = t('chooseThisOne', { creature: c.name });
    btn.onclick = () => confirmStarter(selectedStarterId);
  } else {
    btn.hidden = true;
  }
}

function confirmStarter(id) {
  const base = CREATURES[id];
  SAVE.game.starterId = id;
  const pokemon = createPokemon(id);
  SAVE.game.pokemon = [pokemon];
  SAVE.game.activeIndex = 0;
  SAVE.game.position = { ...SPAWN_POS };
  SAVE.game.started = true;
  persist();

  promptNickname(pokemon, base.name, () => showTownIntroThenEnter(creatureDisplayName(pokemon)));
}

// Lets the player give a Pokémon a custom nickname (or keep its species
// name as-is) — used both for the starter and for any later catch (see
// playNewPokemonSequence in battle.js) and for renaming via the "My
// Pokémon" menu (see openPokemonMenu in town.js).
function promptNickname(pokemon, defaultName, onDone) {
  openModal(`
    <h2>${t('nameYourPokemon')}</h2>
    <div class="field-row">
      <label>${t('nicknameLabel')}</label>
      <input type="text" id="input-nickname" maxlength="12" autocomplete="off" value="${escapeHtml(pokemon.nickname || defaultName)}">
    </div>
    <button class="rpg-btn rpg-btn-primary" id="btn-confirm-nickname">${t('next')}</button>
  `);
  const input = document.getElementById('input-nickname');
  input.focus();
  input.select();
  document.getElementById('btn-confirm-nickname').onclick = () => {
    const value = input.value.trim();
    pokemon.nickname = (value && value !== defaultName) ? value : null;
    persist();
    closeModal();
    if (onDone) onDone();
  };
}

function showTownIntroThenEnter(creatureName) {
  openModal(`
    <p class="npc-text">${t('confirmStarter', { creature: creatureName })}</p>
    <button class="rpg-btn rpg-btn-primary" id="modal-close-btn">${t('close')}</button>
  `);
  document.getElementById('modal-close-btn').onclick = () => {
    closeModal();
    showScreen('screen-town');
    renderTown();
  };
}

function setupTitleScreen() {
  document.getElementById('btn-continue').addEventListener('click', () => {
    showScreen('screen-town');
    renderTown();
  });

  document.getElementById('btn-newgame').addEventListener('click', () => {
    if (SAVE.game.started) {
      openModal(`
        <p class="npc-text">${t('resetConfirm')}</p>
        <button class="rpg-btn rpg-btn-primary" id="btn-ng-yes">${t('yes')}</button>
        <button class="rpg-btn" id="btn-ng-no">${t('no')}</button>
      `);
      document.getElementById('btn-ng-yes').onclick = () => {
        closeModal();
        SAVE = defaultSave();
        persist();
        resetConfigForm();
        showScreen('screen-config');
      };
      document.getElementById('btn-ng-no').onclick = closeModal;
    } else {
      resetConfigForm();
      showScreen('screen-config');
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initTitleScreen();
  setupTitleScreen();
  setupConfigScreen();
  setupTownControls();
  setupSchoolControls();
  setupKeypad();
  setupNotepad();
});
