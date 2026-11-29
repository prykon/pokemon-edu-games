// ---------- Types ----------
const TYPE_COLORS = {
  fire: '#e67e22',
  water: '#3498db',
  grass: '#27ae60',
  electric: '#f1c40f',
  rock: '#8d6e63',
  normal: '#95a5a6'
};

// key beats value
const TYPE_ADVANTAGE = {
  fire: 'grass',
  water: 'fire',
  grass: 'water',
  electric: 'water',
  rock: 'fire',
  normal: null
};

function typeMultiplier(attackerType, defenderType) {
  if (TYPE_ADVANTAGE[attackerType] === defenderType) return { mult: 1.25, label: 'super' };
  if (TYPE_ADVANTAGE[defenderType] === attackerType) return { mult: 0.75, label: 'weak' };
  return { mult: 1, label: 'normal' };
}

// ---------- Moves ----------
// Real move names, with their official English/Spanish localizations.
const MOVE_NAMES = {
  tackle:        { en: 'Tackle',        es: 'Placaje' },
  scratch:       { en: 'Scratch',       es: 'Arañazo' },
  ember:         { en: 'Ember',         es: 'Ascuas' },
  flamethrower:  { en: 'Flamethrower',  es: 'Lanzallamas' },
  flame_wheel:   { en: 'Flame Wheel',   es: 'Rueda Fuego' },
  water_gun:     { en: 'Water Gun',     es: 'Pistola Agua' },
  hydro_pump:    { en: 'Hydro Pump',    es: 'Hidrobomba' },
  vine_whip:     { en: 'Vine Whip',     es: 'Látigo Cepa' },
  razor_leaf:    { en: 'Razor Leaf',    es: 'Hoja Afilada' },
  solar_beam:    { en: 'Solar Beam',    es: 'Rayo Solar' },
  absorb:        { en: 'Absorb',        es: 'Absorber' },
  mega_drain:    { en: 'Mega Drain',    es: 'Megaagotar' },
  giga_drain:    { en: 'Giga Drain',    es: 'Gigadrenado' },
  thunder_shock: { en: 'Thunder Shock', es: 'Impactrueno' },
  thunderbolt:   { en: 'Thunderbolt',   es: 'Rayo' },
  thunder:       { en: 'Thunder',       es: 'Trueno' },
  rock_throw:    { en: 'Rock Throw',    es: 'Lanzarrocas' },
  rock_slide:    { en: 'Rock Slide',    es: 'Avalancha' },
  earthquake:    { en: 'Earthquake',    es: 'Terremoto' },
  psybeam:       { en: 'Psybeam',       es: 'Psicorrayo' },
  quick_attack:  { en: 'Quick Attack',  es: 'Ataque Rápido' },
  hyper_beam:    { en: 'Hyper Beam',    es: 'Hiperrayo' }
};

function moveName(moveId) {
  const m = MOVE_NAMES[moveId];
  if (!m) return moveId;
  return m[currentLang] || m.en;
}

// ---------- Creatures ----------
// moves: the real move each Pokémon uses for the easy/medium/hard attack tiers.
const CREATURES = {
  bulbasaur: {
    id: 'bulbasaur', name: 'Bulbasaur', type: 'grass', sprite: 'assets/sprites/bulbasaur.png',
    moves: { easy: 'vine_whip', medium: 'razor_leaf', hard: 'solar_beam' }
  },
  charmander: {
    id: 'charmander', name: 'Charmander', type: 'fire', sprite: 'assets/sprites/charmander.png',
    moves: { easy: 'scratch', medium: 'ember', hard: 'flamethrower' }
  },
  squirtle: {
    id: 'squirtle', name: 'Squirtle', type: 'water', sprite: 'assets/sprites/squirtle.png',
    moves: { easy: 'tackle', medium: 'water_gun', hard: 'hydro_pump' }
  },
  pikachu: {
    id: 'pikachu', name: 'Pikachu', type: 'electric', sprite: 'assets/sprites/pikachu.png',
    moves: { easy: 'thunder_shock', medium: 'thunderbolt', hard: 'thunder' }
  },
  growlithe: {
    id: 'growlithe', name: 'Growlithe', type: 'fire', sprite: 'assets/sprites/growlithe.png',
    moves: { easy: 'ember', medium: 'flame_wheel', hard: 'flamethrower' }
  },
  oddish: {
    id: 'oddish', name: 'Oddish', type: 'grass', sprite: 'assets/sprites/oddish.png',
    moves: { easy: 'absorb', medium: 'mega_drain', hard: 'giga_drain' }
  },
  geodude: {
    id: 'geodude', name: 'Geodude', type: 'rock', sprite: 'assets/sprites/geodude.png',
    moves: { easy: 'rock_throw', medium: 'rock_slide', hard: 'earthquake' }
  },
  psyduck: {
    id: 'psyduck', name: 'Psyduck', type: 'water', sprite: 'assets/sprites/psyduck.png',
    moves: { easy: 'water_gun', medium: 'psybeam', hard: 'hydro_pump' }
  },
  eevee: {
    id: 'eevee', name: 'Eevee', type: 'normal', sprite: 'assets/sprites/eevee.png',
    moves: { easy: 'tackle', medium: 'quick_attack', hard: 'hyper_beam' }
  }
};

const STARTER_IDS = ['charmander', 'squirtle', 'bulbasaur'];

// ---------- Trainers ----------
// pos: {x,y} on the town grid
const TRAINERS = [
  { id: 't1', name: 'Mika',  creature: 'pikachu',   maxHp: 60,  pos: { x: 6, y: 1 } },
  { id: 't2', name: 'Leo',   creature: 'growlithe', maxHp: 75,  pos: { x: 2, y: 2 } },
  { id: 't3', name: 'Ana',   creature: 'oddish',    maxHp: 90,  pos: { x: 1, y: 5 } },
  { id: 't4', name: 'Rocky', creature: 'geodude',   maxHp: 110, pos: { x: 7, y: 5 } },
  { id: 't5', name: 'Nova',  creature: 'psyduck',   maxHp: 130, pos: { x: 8, y: 3 } },
  { id: 't6', name: 'Champion Dex', creature: 'eevee', maxHp: 160, pos: { x: 5, y: 7 } }
];

const HEALER_POS = { x: 1, y: 3 };
const SPAWN_POS = { x: 5, y: 6 };

// ---------- Town map ----------
// T=tree(blocked) .=grass H=healer building (walkable) numbers unused here (trainers placed via TRAINERS)
const TOWN_MAP_RAW = [
  "TTTTTTTTTTT",
  "T.........T",
  "T.........T",
  "T.........T",
  "T.........T",
  "T.........T",
  "T.........T",
  "T....S....T",
  "TTTTTTTTTTT"
];

const MAP_COLS = TOWN_MAP_RAW[0].length;
const MAP_ROWS = TOWN_MAP_RAW.length;

function tileAt(x, y) {
  if (y < 0 || y >= MAP_ROWS || x < 0 || x >= MAP_COLS) return 'T';
  return TOWN_MAP_RAW[y][x];
}

function isWalkable(x, y) {
  const c = tileAt(x, y);
  return c !== 'T';
}

// ---------- Move tiers / damage ----------
const MOVE_TIERS = {
  easy:   { correctDmg: [8, 12],  wrongDmg: [4, 6] },
  medium: { correctDmg: [15, 20], wrongDmg: [9, 12] },
  hard:   { correctDmg: [25, 32], wrongDmg: [16, 20] }
};

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleArr(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- Math question generation ----------
function ageBand(age) {
  if (age <= 6) return 'young';
  if (age <= 8) return 'kid';
  if (age <= 10) return 'tween';
  return 'teen';
}

function makeChoices(correct, spread) {
  const set = new Set([correct]);
  while (set.size < 4) {
    let offset = randInt(1, spread) * (Math.random() < 0.5 ? -1 : 1);
    let val = correct + offset;
    if (val < 0) val = correct + Math.abs(offset);
    set.add(val);
  }
  return shuffleArr(Array.from(set));
}

function addGen(maxA, maxB) {
  const a = randInt(1, maxA), b = randInt(1, maxB);
  return { text: `${a} + ${b} = ?`, answer: a + b, spread: Math.max(3, Math.round((a + b) * 0.2)) };
}

function subGen(maxA) {
  const a = randInt(2, maxA);
  const b = randInt(1, a);
  return { text: `${a} - ${b} = ?`, answer: a - b, spread: Math.max(3, Math.round(a * 0.2)) };
}

function missingAddendGen(maxSum) {
  const sum = randInt(4, maxSum);
  const a = randInt(1, sum - 1);
  return { text: `${a} + ? = ${sum}`, answer: sum - a, spread: 3 };
}

function mulGen(maxA, maxB) {
  const a = randInt(2, maxA), b = randInt(2, maxB);
  return { text: `${a} × ${b} = ?`, answer: a * b, spread: Math.max(5, Math.round(a * b * 0.25)) };
}

function divGen(maxDivisor, maxQuotient) {
  const b = randInt(2, maxDivisor);
  const q = randInt(2, maxQuotient);
  const a = b * q;
  return { text: `${a} ÷ ${b} = ?`, answer: q, spread: Math.max(3, Math.round(q * 0.3)) };
}

function percentGen() {
  const percents = [10, 20, 25, 50, 75];
  const p = percents[randInt(0, percents.length - 1)];
  const bases = [20, 40, 60, 80, 100, 120, 200];
  const base = bases[randInt(0, bases.length - 1)];
  const answer = (p / 100) * base;
  return { text: `${p}% ${currentLang === 'es' ? 'de' : 'of'} ${base} = ?`, answer, spread: Math.max(5, Math.round(answer * 0.3)) };
}

function wordProblemGen() {
  const templates = currentLang === 'es' ? [
    (a, b) => ({ text: `Tenés ${a} caramelos y comprás ${b} más. ¿Cuántos tenés?`, answer: a + b }),
    (a, b) => ({ text: `Hay ${a} Pokémon en el campo y se van ${b}. ¿Cuántos quedan?`, answer: a - b }),
    (a, b) => ({ text: `${a} cajas con ${b} manzanas cada una. ¿Cuántas manzanas en total?`, answer: a * b })
  ] : [
    (a, b) => ({ text: `You have ${a} candies and buy ${b} more. How many now?`, answer: a + b }),
    (a, b) => ({ text: `There are ${a} Pokémon in the field and ${b} leave. How many remain?`, answer: a - b }),
    (a, b) => ({ text: `${a} boxes with ${b} apples each. How many apples in total?`, answer: a * b })
  ];
  const tmplIdx = randInt(0, templates.length - 1);
  let a, b, result;
  if (tmplIdx === 2) { a = randInt(2, 12); b = randInt(2, 9); }
  else { a = randInt(10, 50); b = randInt(1, a - 1 || 1); }
  result = templates[tmplIdx](a, b);
  return { text: result.text, answer: result.answer, spread: Math.max(5, Math.round(result.answer * 0.25)) };
}

function pickOne(fns) {
  return fns[randInt(0, fns.length - 1)]();
}

const QGEN = {
  young: {
    easy:   () => addGen(5, 5),
    medium: () => subGen(10),
    hard:   () => missingAddendGen(10)
  },
  kid: {
    easy:   () => addGen(20, 20),
    medium: () => pickOne([() => mulGen(5, 5), () => subGen(30)]),
    hard:   () => mulGen(9, 9)
  },
  tween: {
    easy:   () => mulGen(10, 10),
    medium: () => pickOne([() => addGen(99, 99), () => divGen(10, 10)]),
    hard:   () => pickOne([() => mulGen(20, 9), () => divGen(12, 12)])
  },
  teen: {
    easy:   () => mulGen(12, 12),
    medium: () => mulGen(25, 12),
    hard:   () => pickOne([() => percentGen(), () => wordProblemGen()])
  }
};

function generateQuestion(tier, age) {
  const band = ageBand(age);
  const gen = QGEN[band][tier]();
  const choices = makeChoices(gen.answer, gen.spread || 5);
  return { text: gen.text, answer: gen.answer, choices };
}
