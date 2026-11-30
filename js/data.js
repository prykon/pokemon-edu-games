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
  },

  // Evolved forms — reached by any owned Pokémon leveling up past level 8
  // (see EVOLUTION_CHAINS / EEVEE_EVOLUTIONS below). Keep the same moves as
  // their base form (moves are just flavor text here — damage only depends
  // on the attacking creature's type, not the move's), but a real type of
  // their own where it canonically differs from the base form (e.g. Vaporeon
  // is Water even though Eevee is Normal).
  ivysaur: {
    id: 'ivysaur', name: 'Ivysaur', type: 'grass', sprite: 'assets/sprites/ivysaur.png',
    moves: { easy: 'vine_whip', medium: 'razor_leaf', hard: 'solar_beam' }
  },
  venusaur: {
    id: 'venusaur', name: 'Venusaur', type: 'grass', sprite: 'assets/sprites/venusaur.png',
    moves: { easy: 'vine_whip', medium: 'razor_leaf', hard: 'solar_beam' }
  },
  charmeleon: {
    id: 'charmeleon', name: 'Charmeleon', type: 'fire', sprite: 'assets/sprites/charmeleon.png',
    moves: { easy: 'scratch', medium: 'ember', hard: 'flamethrower' }
  },
  charizard: {
    id: 'charizard', name: 'Charizard', type: 'fire', sprite: 'assets/sprites/charizard.png',
    moves: { easy: 'scratch', medium: 'ember', hard: 'flamethrower' }
  },
  wartortle: {
    id: 'wartortle', name: 'Wartortle', type: 'water', sprite: 'assets/sprites/wartortle.png',
    moves: { easy: 'tackle', medium: 'water_gun', hard: 'hydro_pump' }
  },
  blastoise: {
    id: 'blastoise', name: 'Blastoise', type: 'water', sprite: 'assets/sprites/blastoise.png',
    moves: { easy: 'tackle', medium: 'water_gun', hard: 'hydro_pump' }
  },

  // Gen 1 evolutions of the non-starter wild species. See EVOLUTION_CHAINS
  // and EEVEE_EVOLUTIONS for which base form leads to which of these.
  raichu: {
    id: 'raichu', name: 'Raichu', type: 'electric', sprite: 'assets/sprites/raichu.png',
    moves: { easy: 'thunder_shock', medium: 'thunderbolt', hard: 'thunder' }
  },
  arcanine: {
    id: 'arcanine', name: 'Arcanine', type: 'fire', sprite: 'assets/sprites/arcanine.png',
    moves: { easy: 'ember', medium: 'flame_wheel', hard: 'flamethrower' }
  },
  gloom: {
    id: 'gloom', name: 'Gloom', type: 'grass', sprite: 'assets/sprites/gloom.png',
    moves: { easy: 'absorb', medium: 'mega_drain', hard: 'giga_drain' }
  },
  vileplume: {
    id: 'vileplume', name: 'Vileplume', type: 'grass', sprite: 'assets/sprites/vileplume.png',
    moves: { easy: 'absorb', medium: 'mega_drain', hard: 'giga_drain' }
  },
  graveler: {
    id: 'graveler', name: 'Graveler', type: 'rock', sprite: 'assets/sprites/graveler.png',
    moves: { easy: 'rock_throw', medium: 'rock_slide', hard: 'earthquake' }
  },
  golem: {
    id: 'golem', name: 'Golem', type: 'rock', sprite: 'assets/sprites/golem.png',
    moves: { easy: 'rock_throw', medium: 'rock_slide', hard: 'earthquake' }
  },
  golduck: {
    id: 'golduck', name: 'Golduck', type: 'water', sprite: 'assets/sprites/golduck.png',
    moves: { easy: 'water_gun', medium: 'psybeam', hard: 'hydro_pump' }
  },
  vaporeon: {
    id: 'vaporeon', name: 'Vaporeon', type: 'water', sprite: 'assets/sprites/vaporeon.png',
    moves: { easy: 'tackle', medium: 'quick_attack', hard: 'hyper_beam' }
  },
  jolteon: {
    id: 'jolteon', name: 'Jolteon', type: 'electric', sprite: 'assets/sprites/jolteon.png',
    moves: { easy: 'tackle', medium: 'quick_attack', hard: 'hyper_beam' }
  },
  flareon: {
    id: 'flareon', name: 'Flareon', type: 'fire', sprite: 'assets/sprites/flareon.png',
    moves: { easy: 'tackle', medium: 'quick_attack', hard: 'hyper_beam' }
  }
};

const STARTER_IDS = ['charmander', 'squirtle', 'bulbasaur'];

// Each starter's evolution line, in order. Reaching level 9 (i.e. beating
// level 8) advances to the next stage and resets back to level 1. Once a
// creature is on the final stage of its chain (or has no chain at all, e.g.
// a caught wild Pokémon), there's nothing left to evolve into, so instead
// of resetting, leveling just keeps going past 8 with no cap (see awardXp
// in battle.js) and the first time that happens the player is rewarded a
// new wild Pokémon (see WILD_CREATURE_IDS).
const EVOLUTION_CHAINS = {
  bulbasaur: ['bulbasaur', 'ivysaur', 'venusaur'],
  charmander: ['charmander', 'charmeleon', 'charizard'],
  squirtle: ['squirtle', 'wartortle', 'blastoise'],
  pikachu: ['pikachu', 'raichu'],
  growlithe: ['growlithe', 'arcanine'],
  oddish: ['oddish', 'gloom', 'vileplume'],
  geodude: ['geodude', 'graveler', 'golem'],
  psyduck: ['psyduck', 'golduck']
  // eevee is deliberately not here — see EEVEE_EVOLUTIONS below, it branches
  // randomly instead of following one fixed next stage.
};

// Eevee doesn't follow a fixed chain — on leveling past 8 it evolves into a
// uniformly random one of these. Only the Gen 1 trio for now (Vaporeon,
// Jolteon, Flareon); Espeon/Umbreon (Gen 2), Leafeon/Glaceon (Gen 4), and
// Sylveon (Gen 6) can be added once their sprite sheets are processed — see
// the project_evolution_expansion memory.
const EEVEE_EVOLUTIONS = ['vaporeon', 'jolteon', 'flareon'];

// Finds the evolution chain (if any) a given species belongs to, regardless
// of which starter the player picked or how many stages it's climbed.
function findEvolutionChain(speciesId) {
  for (const baseId in EVOLUTION_CHAINS) {
    if (EVOLUTION_CHAINS[baseId].includes(speciesId)) return EVOLUTION_CHAINS[baseId];
  }
  return null;
}

// True if a species has anywhere left to evolve to.
function hasNextEvolution(speciesId) {
  if (speciesId === 'eevee') return true;
  const chain = findEvolutionChain(speciesId);
  return !!chain && chain.indexOf(speciesId) < chain.length - 1;
}

// The species a creature evolves into next. Eevee branches randomly; every
// other chain is a fixed sequence. Only call this when hasNextEvolution()
// is true for the same speciesId.
function pickNextEvolutionId(speciesId) {
  if (speciesId === 'eevee') return EEVEE_EVOLUTIONS[randInt(0, EEVEE_EVOLUTIONS.length - 1)];
  const chain = findEvolutionChain(speciesId);
  return chain[chain.indexOf(speciesId) + 1];
}

// Which species can appear as a random wild/trainer encounter in town —
// the base forms only; evolved forms are reserved for the player's own
// leveled-up starter. Also the reward pool for the new-Pokémon-caught bonus.
const WILD_CREATURE_IDS = ['bulbasaur', 'charmander', 'squirtle', 'pikachu', 'growlithe', 'oddish', 'geodude', 'psyduck', 'eevee'];

// A player-owned Pokémon's display name is its nickname if they set one,
// otherwise its species name — so renaming is optional and old saves (which
// never had nicknames) just keep showing the species name, unchanged.
function creatureDisplayName(creature) {
  return creature.nickname || CREATURES[creature.id].name;
}

// Creates a fresh owned-Pokémon record: the starter, or a new catch awarded
// for maxing out a fully-evolved Pokémon's level.
function createPokemon(speciesId, nickname) {
  const base = CREATURES[speciesId];
  return {
    id: base.id,
    nickname: nickname || null,
    type: base.type,
    sprite: base.sprite,
    moves: base.moves,
    maxHp: 100,
    hp: 100,
    level: 1,
    xp: 0
  };
}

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
// The Trainer's School building — unlike the healer (walkable grass under
// it), this tile is solid so walking into it bumps/interacts like a trainer
// instead of just passing over it (see isWalkable below and interactWithSchool in school.js).
const SCHOOL_POS = { x: 9, y: 1 };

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
  if (c === 'T') return false;
  if (x === SCHOOL_POS.x && y === SCHOOL_POS.y) return false;
  return true;
}

// ---------- Move tiers / damage ----------
const MOVE_TIERS = {
  easy:   { correctDmg: [8, 12],  wrongDmg: [4, 6], xp: 1 },
  medium: { correctDmg: [15, 20], wrongDmg: [9, 12], xp: 2 },
  hard:   { correctDmg: [25, 32], wrongDmg: [16, 20], xp: 3 }
};

// XP needed per level, and the max-HP/heal bonus granted on each level-up.
const XP_PER_LEVEL = 10;
const LEVEL_UP_HP_BONUS = 10;

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ---------- Math question generation ----------
// Difficulty is driven entirely by the player's creature's level (see
// LEVEL_UNLOCKS below), not by user-chosen settings — manual math-ops/digit
// selection has been disabled in favor of this fixed curriculum. Each
// attack tier is just a question *format*:
//   easy / hard - a plain equation
//   medium      - the same kind of math, phrased as a written word problem

const DEFAULT_MATH_SETTINGS = { mathOps: ['add', 'sub'], digits: 2 };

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

// digitsB defaults to 1 (a single-digit multiplier), matching the original
// "times a small number" style; level 6/7 pass a bigger digitsB explicitly.
function genMult(digits, digitsB) {
  const [min, max] = digitRange(digits);
  const a = randInt(min, max);
  let b;
  if (!digitsB || digitsB <= 1) {
    b = randInt(2, 9);
  } else {
    const [minB, maxB] = digitRange(digitsB);
    b = randInt(minB, maxB);
  }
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

function genForRecipe(recipe) {
  switch (recipe.op) {
    case 'add': return genAdd(recipe.digits);
    case 'sub': return genSub(recipe.digits);
    case 'mult': return genMult(recipe.digits, recipe.digitsB);
    case 'div': return genDiv(recipe.digits);
    default: return genAdd(recipe.digits);
  }
}

// What's newly introduced at each level, 1-8 (see LEVEL_UNLOCKS doc at its
// definition for the full table this implements).
const LEVEL_UNLOCKS = {
  1: [{ op: 'add', digits: 1 }],
  2: [{ op: 'sub', digits: 1 }],
  3: [{ op: 'add', digits: 2 }],
  4: [{ op: 'sub', digits: 2 }],
  5: [{ op: 'mult', digits: 1, digitsB: 1 }],
  6: [{ op: 'mult', digits: 2, digitsB: 1 }],
  7: [{ op: 'mult', digits: 2, digitsB: 2 }],
  8: [{ op: 'div', digits: 1 }]
};
const MAX_MATH_LEVEL = 8;

// Question odds: mostly whatever this level just introduced, a good chunk
// of review on the level right before it, and a small chance of anything
// older than that — so the newest skill dominates without old material
// being dropped entirely. If a tier has nothing in it (e.g. there's no
// "previous level" at level 1), its share folds into the next-closest tier
// so the three percentages always add up to 100%.
const CURRENT_LEVEL_PCT = 75;
const PREVIOUS_LEVEL_PCT = 20;
const OTHER_LEVELS_PCT = 5;

function curriculumForLevel(level) {
  const lvl = Math.max(1, Math.min(MAX_MATH_LEVEL, level || 1));
  const currentRecipes = LEVEL_UNLOCKS[lvl] || [];
  const previousRecipes = lvl > 1 ? (LEVEL_UNLOCKS[lvl - 1] || []) : [];
  const otherRecipes = [];
  for (let l = 1; l <= lvl - 2; l++) {
    otherRecipes.push(...(LEVEL_UNLOCKS[l] || []));
  }

  let currentPct = CURRENT_LEVEL_PCT;
  let previousPct = previousRecipes.length ? PREVIOUS_LEVEL_PCT : 0;
  let otherPct = otherRecipes.length ? OTHER_LEVELS_PCT : 0;

  if (!otherRecipes.length) {
    if (previousRecipes.length) previousPct += OTHER_LEVELS_PCT;
    else currentPct += OTHER_LEVELS_PCT;
  }
  if (!previousRecipes.length) {
    currentPct += PREVIOUS_LEVEL_PCT;
  }

  const pool = [];
  currentRecipes.forEach(recipe => pool.push({ recipe, weight: currentPct / currentRecipes.length }));
  previousRecipes.forEach(recipe => pool.push({ recipe, weight: previousPct / previousRecipes.length }));
  otherRecipes.forEach(recipe => pool.push({ recipe, weight: otherPct / otherRecipes.length }));
  return pool;
}

function pickWeightedRecipe(pool) {
  const total = pool.reduce((sum, p) => sum + p.weight, 0);
  let roll = Math.random() * total;
  for (const entry of pool) {
    if (roll < entry.weight) return entry.recipe;
    roll -= entry.weight;
  }
  return pool[pool.length - 1].recipe;
}

// A stable id for a recipe (e.g. "mult_2_1"), used to track per-skill stats
// (see recordRecipeStat/SAVE.stats.byRecipe) and to look up its display
// label (recipeLabelFor).
function recipeKey(recipe) {
  return recipe.digitsB ? `${recipe.op}_${recipe.digits}_${recipe.digitsB}` : `${recipe.op}_${recipe.digits}`;
}

// Every recipe key that can ever appear, in curriculum order — lets the
// Stats screen list skills in a stable order instead of save-insertion order.
const ALL_RECIPE_KEYS = Object.keys(LEVEL_UNLOCKS)
  .sort((a, b) => a - b)
  .flatMap(level => LEVEL_UNLOCKS[level].map(recipeKey));

function recipeLabelFor(key) {
  return t('recipeLabel_' + key);
}

// Reverse lookup from a recipe key (e.g. "mult_2_1") back to its recipe
// definition ({op, digits, digitsB}) — used by the Trainer's School (school.js)
// to generate a fresh example problem for whichever lesson the player picks.
const RECIPE_BY_KEY = {};
Object.values(LEVEL_UNLOCKS).forEach(recipes => {
  recipes.forEach(recipe => { RECIPE_BY_KEY[recipeKey(recipe)] = recipe; });
});

// Returns { a, b, op, answer, recipeKey } for a problem appropriate to this level.
function coreProblem(level) {
  const recipe = pickWeightedRecipe(curriculumForLevel(level));
  return { ...genForRecipe(recipe), recipeKey: recipeKey(recipe) };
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

function equationQuestion(level) {
  const p = coreProblem(level);
  return { text: `${p.a} ${p.op} ${p.b} = ?`, answer: p.answer, a: p.a, b: p.b, op: p.op, recipeKey: p.recipeKey };
}

function wordProblemQuestion(level) {
  const p = coreProblem(level);
  return { text: wordProblemText(p.a, p.b, p.op), answer: p.answer, a: p.a, b: p.b, op: p.op, recipeKey: p.recipeKey };
}

// 'easy' and 'hard' are both plain equations at the same level-driven
// difficulty — the attack tiers are a damage/risk choice, not a difficulty
// choice, now that difficulty is entirely level-based.
function generateQuestion(tier, level) {
  if (tier === 'medium') return wordProblemQuestion(level);
  return equationQuestion(level);
}
