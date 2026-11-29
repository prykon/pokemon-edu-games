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
    game: {
      starterId: null,
      creature: null,   // { id, name, type, sprite, maxHp, hp, level }
      position: { ...SPAWN_POS },
      defeatedTrainers: [],
      started: false
    },
    stats: {
      easy: { correct: 0, wrong: 0 },
      medium: { correct: 0, wrong: 0 },
      hard: { correct: 0, wrong: 0 }
    }
  };
}

let SAVE = loadSave() || defaultSave();

function persist() {
  writeSave(SAVE);
}

function recordAnswer(tier, isCorrect) {
  if (!SAVE.stats[tier]) SAVE.stats[tier] = { correct: 0, wrong: 0 };
  if (isCorrect) SAVE.stats[tier].correct++;
  else SAVE.stats[tier].wrong++;
  persist();
}
