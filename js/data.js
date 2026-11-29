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
const SPAWN_POS = { x: 5, y: 3 };

// ---------- Town map ----------
// Pixel size of one logical tile for the camera-follow renderer (town.js).
// Map pixel size = MAP_COLS*TILE_PX x MAP_ROWS*TILE_PX = 1408 x 1152.
const TILE_PX = 128;
// Visual size of the sprites standing on a tile (the --tile-px CSS var) —
// kept smaller than TILE_PX so characters don't fill the whole tile footprint.
const SPRITE_PX = 82;

// Directional walk-cycle frames for the girl player character (from May's
// Pokémon Emerald overworld sprite sheet). There's no separate "right" set —
// it reuses the "left" frames mirrored horizontally (see .facing-right in CSS).
const GIRL_WALK_FRAMES = {
  down: [
    'assets/sprites/overworld/girl_walk/down_0.png',
    'assets/sprites/overworld/girl_walk/down_1.png',
    'assets/sprites/overworld/girl_walk/down_2.png'
  ],
  up: [
    'assets/sprites/overworld/girl_walk/up_0.png',
    'assets/sprites/overworld/girl_walk/up_1.png',
    'assets/sprites/overworld/girl_walk/up_2.png'
  ],
  left: [
    'assets/sprites/overworld/girl_walk/left_0.png',
    'assets/sprites/overworld/girl_walk/left_1.png',
    'assets/sprites/overworld/girl_walk/left_2.png'
  ]
};

// Directional walk-cycle frames for the boy player character (from Brendan's
// Pokémon Emerald overworld sprite sheet). There's no separate "right" set —
// it reuses the "left" frames mirrored horizontally (see .mirrored in CSS).
// Unlike the girl's set, frame 0 (not 1) is this sheet's neutral standing pose.
const BOY_WALK_FRAMES = {
  down: [
    'assets/sprites/overworld/boy_walk/down_0.png',
    'assets/sprites/overworld/boy_walk/down_1.png',
    'assets/sprites/overworld/boy_walk/down_2.png'
  ],
  up: [
    'assets/sprites/overworld/boy_walk/up_0.png',
    'assets/sprites/overworld/boy_walk/up_1.png',
    'assets/sprites/overworld/boy_walk/up_2.png'
  ],
  left: [
    'assets/sprites/overworld/boy_walk/left_0.png',
    'assets/sprites/overworld/boy_walk/left_1.png',
    'assets/sprites/overworld/boy_walk/left_2.png'
  ]
};

// T=tree(blocked) .=grass H=healer building (walkable) numbers unused here (trainers placed via TRAINERS)
const TOWN_MAP_RAW = [
  "TTTTTTTTTTT",
  "T.........T",
  "T.........T",
  "T....S....T",
  "T.........T",
  "T.........T",
  "T.........T",
  "T.........T",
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

// ---------- Math question generation ----------
// Driven by the user's math settings (SAVE.settings): which operations are
// enabled, and how many digits the numbers should have.
//
// Each attack tier is a fixed question *format*:
//   easy   - a plain equation
//   medium - the same kind of math, phrased as a written word problem
//   hard   - addition/subtraction, always at the configured digit size

const DEFAULT_MATH_SETTINGS = { mathOps: ['add', 'sub'], digits: 2 };

function pickOp(ops) {
  return ops[randInt(0, ops.length - 1)];
}

function digitRange(digits) {
  const d = digits || 2;
  if (d <= 1) return [1, 9];
  return [Math.pow(10, d - 1), Math.pow(10, d) - 1];
}

function genAdd(digits) {
  const [min, max] = digitRange(digits);
  const a = randInt(min, max), b = randInt(min, max);
  return { a, b, op: '+', answer: a + b };
}

function genSub(digits) {
  const [min, max] = digitRange(digits);
  const a = randInt(min, max);
  const b = randInt(digits <= 1 ? 0 : min, a);
  return { a, b, op: '-', answer: a - b };
}

function genMult(digits) {
  const [min, max] = digitRange(digits);
  const a = randInt(min, max);
  const b = randInt(2, 9);
  return { a, b, op: '×', answer: a * b };
}

function genDiv(digits) {
  const [min, max] = digitRange(digits);
  const b = randInt(2, 9);
  const qMin = Math.max(1, Math.ceil(min / b));
  const qMax = Math.max(qMin, Math.floor(max / b));
  const q = randInt(qMin, qMax);
  return { a: b * q, b, op: '÷', answer: q };
}

// Returns { a, b, op, answer } for a random operation among the enabled ones.
function coreProblem(settings) {
  const ops = (settings && settings.mathOps && settings.mathOps.length) ? settings.mathOps : DEFAULT_MATH_SETTINGS.mathOps;
  const digits = (settings && settings.digits) || DEFAULT_MATH_SETTINGS.digits;
  switch (pickOp(ops)) {
    case 'add': return genAdd(digits);
    case 'sub': return genSub(digits);
    case 'mult': return genMult(digits);
    case 'div': return genDiv(digits);
    default: return genAdd(digits);
  }
}

function wordProblemText(a, b, op) {
  const es = currentLang === 'es';
  if (op === '+') {
    return es ? `Tenés ${a} Pokémon y atrapás ${b} más. ¿Cuántos tenés ahora?`
              : `You have ${a} Pokémon and catch ${b} more. How many do you have now?`;
  }
  if (op === '-') {
    return es ? `Tenés ${a} Pokémon y le regalás ${b} a un amigo. ¿Cuántos te quedan?`
              : `You have ${a} Pokémon and give ${b} to a friend. How many do you have left?`;
  }
  if (op === '×') {
    return es ? `Hay ${a} cajas con ${b} manzanas cada una. ¿Cuántas manzanas hay en total?`
              : `There are ${a} boxes with ${b} apples each. How many apples in total?`;
  }
  return es ? `Tenés ${a} caramelos para repartir en partes iguales entre ${b} amigos. ¿Cuántos recibe cada uno?`
            : `You have ${a} candies to share equally among ${b} friends. How many does each friend get?`;
}

function equationQuestion(settings) {
  const p = coreProblem(settings);
  return { text: `${p.a} ${p.op} ${p.b} = ?`, answer: p.answer, a: p.a, b: p.b, op: p.op };
}

function wordProblemQuestion(settings) {
  const p = coreProblem(settings);
  return { text: wordProblemText(p.a, p.b, p.op), answer: p.answer, a: p.a, b: p.b, op: p.op };
}

function hardQuestion(settings) {
  const digits = (settings && settings.digits) || DEFAULT_MATH_SETTINGS.digits;
  const p = pickOp(['+', '-']) === '+' ? genAdd(digits) : genSub(digits);
  return { text: `${p.a} ${p.op} ${p.b} = ?`, answer: p.answer, a: p.a, b: p.b, op: p.op };
}

function generateQuestion(tier, settings) {
  if (tier === 'easy') return equationQuestion(settings);
  if (tier === 'medium') return wordProblemQuestion(settings);
  return hardQuestion(settings);
}
