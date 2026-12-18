// save.js — meta progression and settings in localStorage: lifetime
// record, champion unlocks by wins, best Abyss depth, sound/speed/shake.
// Everything degrades gracefully where storage is unavailable.

const KEY = 'ashen-tide-ledger-v1';

const DEFAULTS = {
  wins: 0, losses: 0, duels: 0, laddersWon: 0, bestAbyss: 0,
  resonances: 0, cardsPlayed: 0, goldEarned: 0,
  championWins: {}, seenCards: [],
  settings: { sound: true, fast: false, shake: true, advice: true },
};

let cache = null;

export function loadSave() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? { ...structuredClone(DEFAULTS), ...JSON.parse(raw) } : structuredClone(DEFAULTS);
    cache.settings = { ...DEFAULTS.settings, ...(cache.settings || {}) };
  } catch {
    cache = structuredClone(DEFAULTS);
  }
  return cache;
}

export function persistSave() {
  try {
    localStorage.setItem(KEY, JSON.stringify(loadSave()));
  } catch {
    // Private mode / storage off: the game still plays, nothing persists.
  }
}

export function recordDuel({ won, championId, resonances = 0, cardsPlayed = 0, gold = 0 }) {
  const save = loadSave();
  save.duels += 1;
  if (won) {
    save.wins += 1;
    save.championWins[championId] = (save.championWins[championId] || 0) + 1;
  } else {
    save.losses += 1;
  }
  save.resonances += resonances;
  save.cardsPlayed += cardsPlayed;
  save.goldEarned += gold;
  persistSave();
  return save;
}

export function recordAbyss(depth) {
  const save = loadSave();
  if (depth > save.bestAbyss) {
    save.bestAbyss = depth;
    persistSave();
  }
  return save.bestAbyss;
}

export function recordLadderWin() {
  const save = loadSave();
  save.laddersWon += 1;
  persistSave();
}

export function markCardsSeen(ids) {
  const save = loadSave();
  const seen = new Set(save.seenCards);
  for (const id of ids) seen.add(id);
  save.seenCards = [...seen];
  persistSave();
}

export function setSetting(name, value) {
  const save = loadSave();
  save.settings[name] = value;
  persistSave();
  return save.settings;
}

// Titles earned by lifetime wins — shown on the title screen ledger.
export function rankTitle(save) {
  if (save.laddersWon >= 3) return 'Auditor of the Ashen Tide';
  if (save.laddersWon >= 1) return 'Ledger-Breaker';
  if (save.wins >= 40) return 'Master of Four Suits';
  if (save.wins >= 20) return 'Resonance Adept';
  if (save.wins >= 10) return 'Seasoned Duelist';
  if (save.wins >= 3) return 'Card Sharp';
  if (save.wins >= 1) return 'First Ink';
  return 'Unwritten';
}
