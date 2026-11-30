const STORAGE_KEY = 'monsterquest_save_v1';

function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    console.warn('Failed to load save', e);
    return null;
  }
}

function writeSave(save) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch (e) {
    console.warn('Failed to write save', e);
  }
}

function clearSave() {
  localStorage.removeItem(STORAGE_KEY);
}

function defaultSave() {
  return {
    profile: { name: '', gender: 'boy', age: 8, lang: 'en' },
    settings: { mathOps: [...DEFAULT_MATH_SETTINGS.mathOps], digits: DEFAULT_MATH_SETTINGS.digits, sfxVolume: 1, musicVolume: 1 },
    game: {
      starterId: null,
      pokemon: [],       // all owned Pokémon; see createPokemon() in data.js
      activeIndex: 0,    // index into pokemon[] of the one that walks/battles
      position: { ...SPAWN_POS },
      started: false
    },
    stats: {
      easy: { correct: 0, wrong: 0 },
      medium: { correct: 0, wrong: 0 },
      hard: { correct: 0, wrong: 0 },
      trainersBeaten: 0,
      byRecipe: {}   // { "<recipeKey>": { correct, wrong } } — see data.js recipeKey/recipeLabelFor
    }
  };
}

function migrateSave(save) {
  // Old saves kept a single game.creature object; fold it into the new
  // owned-Pokémon collection so existing players keep their starter as-is.
  if (!save.game.pokemon) {
    const legacy = save.game.creature;
    save.game.pokemon = legacy ? [legacy] : [];
    save.game.activeIndex = 0;
    delete save.game.creature;
  }
  if (save.game.activeIndex === undefined) save.game.activeIndex = 0;

  save.game.pokemon.forEach(creature => {
    if (creature.id && CREATURES[creature.id]) {
      const base = CREATURES[creature.id];
      creature.sprite = base.sprite;
      creature.moves = base.moves;
      creature.type = base.type;
    }
    // Replaced by nickname||speciesName (see creatureDisplayName in data.js);
    // old saves only ever had the species name cached here anyway.
    delete creature.name;
    if (creature.nickname === undefined) creature.nickname = null;
    if (creature.xp === undefined) creature.xp = 0;
    if (creature.level === undefined) creature.level = 1;
  });
  if (!save.settings) {
    save.settings = { mathOps: [...DEFAULT_MATH_SETTINGS.mathOps], digits: DEFAULT_MATH_SETTINGS.digits, sfxVolume: 1, musicVolume: 1 };
  }
  if (save.settings.sfxVolume === undefined) {
    save.settings.sfxVolume = 1;
  }
  if (save.settings.musicVolume === undefined) {
    save.settings.musicVolume = 1;
  }
  if (save.stats.trainersBeaten === undefined) {
    save.stats.trainersBeaten = 0;
  }
  if (!save.stats.byRecipe) {
    save.stats.byRecipe = {};
  }
  return save;
}

let SAVE = migrateSave(loadSave() || defaultSave());

function persist() {
  writeSave(SAVE);
}

// The Pokémon that currently walks around town and battles.
function activeCreature() {
  return SAVE.game.pokemon[SAVE.game.activeIndex] || null;
}

function recordAnswer(tier, isCorrect) {
  if (!SAVE.stats[tier]) SAVE.stats[tier] = { correct: 0, wrong: 0 };
  if (isCorrect) SAVE.stats[tier].correct++;
  else SAVE.stats[tier].wrong++;
  persist();
}

// Tracks accuracy per math skill (operation + digit count), so the Stats
// screen can surface exactly which kind of problem is giving trouble.
function recordRecipeStat(key, isCorrect) {
  if (!SAVE.stats.byRecipe[key]) SAVE.stats.byRecipe[key] = { correct: 0, wrong: 0 };
  if (isCorrect) SAVE.stats.byRecipe[key].correct++;
  else SAVE.stats.byRecipe[key].wrong++;
  persist();
}
