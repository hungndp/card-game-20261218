// engine.js — the pure rules of Ashen Tide Ledger. No DOM, no timers:
// the browser renders what this returns, and the headless playtest in
// Node imports the same file to simulate a hundred full duels.
// Every action returns a list of events ({kind, amount, target, text})
// so the renderer can animate damage numbers, shakes and flourishes.

import { CARDS, CARD_BY_ID, RARITY } from './data-cards.js';
import { FOE_BY_ID, RELIC_BY_ID } from './data-foes.js';
import { chooseIntent, intentDamage } from './ai.js';
import { makeRng } from './rng.js';

export const HAND_SIZE = 5;
export const BASE_ENERGY = 3;

function blankStatus() {
  return { burn: 0, chill: 0, venom: 0, weak: 0, vuln: 0 };
}

// A deck entry is {id, up} — up = sharpened at a forge (+3 to its numbers).
export function makeDeck(ids) {
  return ids.map((id) => ({ id, up: 0 }));
}

export function cardOf(entry) {
  return CARD_BY_ID[entry.id];
}

// The fx string of a possibly-sharpened card: every number grows by up.
export function effectiveFx(entry) {
  const card = cardOf(entry);
  if (!entry.up) return card.fx;
  return card.fx.replace(/(\d+)/g, (m) => String(Number(m) + entry.up * 1));
}

export function newDuel({ deck, foeId, hp, maxHp, relics = [], seed = 1, foeScale = 0 }) {
  const rng = makeRng(seed);
  const def = FOE_BY_ID[foeId];
  // Playtest tuning: a drafted deck melts the printed HP in ~4 turns, so
  // duels scale foe life up 60% and higher tiers start with Strength —
  // fights should last 6-10 turns, long enough for intents to matter.
  const foeHp = Math.round(def.hp * 1.6 * (1 + foeScale * 0.18));
  const state = {
    rng,
    turn: 1,
    over: false,
    winner: null,
    goldEarned: 0,
    cardsPlayed: 0,
    resonances: 0,
    log: [`${def.name} — ${def.line}`],
    player: {
      hp, maxHp, block: 0, energy: BASE_ENERGY, strength: 0, dexterity: 0,
      status: blankStatus(),
      drawPile: rng.shuffle(deck.slice()),
      hand: [], discard: [], exhausted: [],
      suitsThisTurn: {}, firstAttackUsed: false, candleUsed: false,
    },
    foe: {
      def, name: def.name, tier: def.tier, hp: foeHp, maxHp: foeHp,
      block: 0, strength: Math.floor(foeScale / 3) + Math.max(0, def.tier - 2),
      status: blankStatus(),
      patternIdx: 0, charging: false, intent: null,
      handBacks: 4, // the foe's own hand, shown face-down on the table
    },
    relics: relics.slice(),
  };
  const events = [];
  applyRelicsAtDuelStart(state, events);
  state.foe.intent = chooseIntent(state, rng);
  startPlayerTurn(state, events, true);
  return { state, events };
}

function hasRelic(state, id) {
  return state.relics.includes(id);
}

function applyRelicsAtDuelStart(state, events) {
  const p = state.player;
  const f = state.foe;
  for (const id of state.relics) {
    const relic = RELIC_BY_ID[id];
    if (!relic || relic.hook !== 'duelStart') continue;
    if (id === 'ember-charm') { f.status.burn += 3; events.push(ev('burn', 3, 'foe', 'Ember Charm kindles the foe')); }
    if (id === 'thorn-seed') { p.block += 4; events.push(ev('guard', 4, 'player', 'Thorn Seed sprouts Guard')); }
    if (id === 'frost-heart') { f.status.chill += 2; events.push(ev('chill', 2, 'foe', 'Frost Heart chills the foe')); }
    if (id === 'venom-vial') { f.status.venom += 2; events.push(ev('venom', 2, 'foe', 'Venom Vial seeps')); }
    if (id === 'war-banner') { p.strength += 1; events.push(ev('buff', 1, 'player', 'War Banner: +1 Strength')); }
    if (id === 'aegis-shard') { p.dexterity += 1; events.push(ev('buff', 1, 'player', 'Aegis Shard: +1 Dexterity')); }
    if (id === 'bone-dice') {
      if (state.rng.chance(0.5)) { p.strength += 1; events.push(ev('buff', 1, 'player', 'Bone Dice: +1 Strength')); }
      else { p.dexterity += 1; events.push(ev('buff', 1, 'player', 'Bone Dice: +1 Dexterity')); }
    }
  }
}

function ev(kind, amount, target, text) {
  return { kind, amount, target, text };
}

function log(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function drawCards(state, n, events) {
  const p = state.player;
  for (let i = 0; i < n; i++) {
    if (p.drawPile.length === 0) {
      if (p.discard.length === 0) break;
      p.drawPile = state.rng.shuffle(p.discard);
      p.discard = [];
      log(state, 'Discard shuffled back into the deck.');
    }
    if (p.hand.length >= 10) break;
    p.hand.push(p.drawPile.pop());
  }
  if (events) events.push(ev('draw', n, 'player', `Draw ${n}`));
}

function startPlayerTurn(state, events, first = false) {
  const p = state.player;
  if (!first) {
    p.block = 0;
    state.turn += 1;
  }
  p.energy = BASE_ENERGY;
  p.suitsThisTurn = {};
  if (first && hasRelic(state, 'hourglass')) p.energy += 1;
  if (state.turn % 3 === 0 && hasRelic(state, 'tide-pearl')) {
    drawCards(state, HAND_SIZE + 1, events);
    log(state, 'Tide Pearl: an extra card washes in.');
  } else {
    drawCards(state, first ? HAND_SIZE : HAND_SIZE - p.hand.length, events);
  }
  decayStatuses(p.status);
  // Hexes on the player collect too: Burn and Venom tick as your
  // turn begins, so a hexing foe is a clock you must race or cleanse.
  if (!first && (p.status.burn > 0 || p.status.venom > 0)) {
    const tick = p.status.burn + p.status.venom;
    p.hp = Math.max(0, p.hp - tick);
    if (p.status.burn > 0) p.status.burn -= 1;
    events.push(ev('burnTick', tick, 'player', `Hexes sear you for ${tick}`));
    log(state, `Burn and venom sear you for ${tick}.`);
    checkEnd(state, events);
  }
}

function decayStatuses(status) {
  if (status.weak > 0) status.weak -= 1;
  if (status.vuln > 0) status.vuln -= 1;
}

// Damage from player to foe. Returns actual HP lost (for Drain).
function damageFoe(state, base, events, { pierce = false, source = '' } = {}) {
  const p = state.player;
  const f = state.foe;
  let dmg = base + p.strength;
  if (p.status.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (f.status.vuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  let through = dmg;
  if (!pierce && f.block > 0) {
    const blocked = Math.min(f.block, dmg);
    f.block -= blocked;
    through = dmg - blocked;
    if (blocked > 0) events.push(ev('blocked', blocked, 'foe', `${f.name} Guard absorbs ${blocked}`));
  }
  f.hp = Math.max(0, f.hp - through);
  events.push(ev(pierce ? 'pierce' : 'damage', through, 'foe',
    `${source || 'Hit'} for ${through}`));
  log(state, `${source || 'You hit'} ${f.name} for ${through}.`);
  checkEnd(state, events);
  return through;
}

// Damage from foe to player. Returns actual HP lost.
function damagePlayer(state, base, events, source) {
  const p = state.player;
  const f = state.foe;
  let dmg = base + f.strength - (f.status.chill || 0);
  if (f.status.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (p.status.vuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  let through = dmg;
  if (p.block > 0) {
    const blocked = Math.min(p.block, dmg);
    p.block -= blocked;
    through = dmg - blocked;
    if (blocked > 0) events.push(ev('blocked', blocked, 'player', `Your Guard absorbs ${blocked}`));
  }
  if (through > 0 && hasRelic(state, 'wool-cloak')) through = Math.max(0, through - 1);
  p.hp = Math.max(0, p.hp - through);
  events.push(ev('damage', through, 'player', `${source} hits you for ${through}`));
  log(state, `${source} hits you for ${through}.`);
  if (p.hp > 0 && p.hp < 15 && hasRelic(state, 'saint-candle') && !p.candleUsed) {
    p.candleUsed = true;
    p.hp = Math.min(p.maxHp, p.hp + 8);
    events.push(ev('heal', 8, 'player', "Saint's Candle flares: heal 8"));
  }
  checkEnd(state, events);
  return through;
}

function healPlayer(state, n, events, source) {
  const p = state.player;
  const healed = Math.min(n, p.maxHp - p.hp);
  p.hp += healed;
  events.push(ev('heal', healed, 'player', `${source}: heal ${healed}`));
  log(state, `You heal ${healed}.`);
}

function checkEnd(state, events) {
  if (state.over) return;
  if (state.foe.hp <= 0) {
    state.over = true;
    state.winner = 'player';
    const gold = 18 + state.foe.tier * 12 + state.rng.int(10)
      + (hasRelic(state, 'gilded-coin') ? 15 : 0);
    state.goldEarned = gold;
    events.push(ev('win', gold, 'player', `${state.foe.name} falls. +${gold} gold`));
    log(state, `${state.foe.name} falls. The ledger smiles: +${gold} gold.`);
  } else if (state.player.hp <= 0) {
    state.over = true;
    state.winner = 'foe';
    events.push(ev('loss', 0, 'player', 'The ledger closes on you.'));
    log(state, 'You fall. The ledger closes.');
  }
}

// Play the card at hand index i. Returns {ok, events, reason}.
export function playCard(state, i) {
  const events = [];
  if (state.over) return { ok: false, events, reason: 'The duel is over.' };
  const p = state.player;
  const entry = p.hand[i];
  if (!entry) return { ok: false, events, reason: 'No card there.' };
  const card = cardOf(entry);
  if (card.cost > p.energy) return { ok: false, events, reason: 'Not enough energy.' };

  p.energy -= card.cost;
  p.hand.splice(i, 1);
  state.cardsPlayed += 1;
  events.push(ev('play', card.cost, 'player', `Play ${card.name}`));
  log(state, `You play ${card.name}.`);

  const fx = effectiveFx(entry);
  const drain = fx.includes('drain');
  let dealt = 0;
  dealt += applyFx(state, fx, events, card, 1);
  if (fx.includes('echo')) {
    events.push(ev('echo', 0, 'foe', `${card.name} echoes…`));
    dealt += applyFx(state, fx, events, card, 0.5, true);
  }
  if (drain && dealt > 0 && !state.over) healPlayer(state, dealt, events, 'Drain');

  // Glass Dagger: first Attack of the duel bites harder (applied as a
  // bonus strike so the log stays honest about where damage came from).
  if (card.type === 'Attack' && !p.firstAttackUsed) {
    p.firstAttackUsed = true;
    if (hasRelic(state, 'glass-dagger') && !state.over) {
      damageFoe(state, 4, events, { source: 'Glass Dagger' });
    }
  }

  if (fx.includes('exh')) p.exhausted.push(entry);
  else p.discard.push(entry);

  // Resonance: third card of one suit in a turn triggers the suit bonus.
  p.suitsThisTurn[card.suit] = (p.suitsThisTurn[card.suit] || 0) + 1;
  if (p.suitsThisTurn[card.suit] === 3 && !state.over) {
    triggerResonance(state, card.suit, events);
  }
  return { ok: true, events };
}

function triggerResonance(state, suit, events) {
  const p = state.player;
  const f = state.foe;
  const boost = hasRelic(state, 'echo-bell') ? 2 : 0;
  state.resonances += 1;
  if (suit === 'ember') {
    f.status.burn += 3 + boost;
    events.push(ev('resonance', 3 + boost, 'foe', `KINDLE RESONANCE: +${3 + boost} Burn`));
  } else if (suit === 'tide') {
    drawCards(state, 2, events);
    events.push(ev('resonance', 2, 'player', 'FLOW RESONANCE: draw 2'));
  } else if (suit === 'thorn') {
    p.block += 8 + boost;
    f.status.venom += 2;
    events.push(ev('resonance', 8 + boost, 'player', `BLOOM RESONANCE: +${8 + boost} Guard, +2 Venom`));
  } else if (suit === 'star') {
    p.energy += 1;
    p.strength += 1;
    events.push(ev('resonance', 1, 'player', 'ALIGN RESONANCE: +1 energy, +1 Strength'));
  }
  if (hasRelic(state, 'star-lens')) p.energy += 1;
  log(state, `${suit.toUpperCase()} RESONANCE!`);
}

// Apply one fx string. scale<1 is the Echo repeat (damage tokens only).
// Returns total HP damage dealt to the foe.
function applyFx(state, fx, events, card, scale, damageOnly = false) {
  const p = state.player;
  const f = state.foe;
  let dealt = 0;
  for (const tok of fx.split(' ')) {
    if (state.over) break;
    const m = tok.match(/^([a-z]+)(\d+)?(?:x(\d+))?$/);
    if (!m) continue;
    const [, key, a, b] = m;
    const n = a ? Number(a) : 0;
    const scaled = Math.max(1, Math.ceil(n * scale));
    if (key === 'd') dealt += damageFoe(state, scaled, events, { source: card.name });
    else if (key === 'p') dealt += damageFoe(state, scaled, events, { pierce: true, source: card.name });
    else if (key === 'h') {
      for (let hit = 0; hit < n && !state.over; hit++) {
        dealt += damageFoe(state, Math.max(1, Math.ceil(Number(b) * scale)), events, { source: card.name });
      }
    } else if (damageOnly) {
      continue;
    } else if (key === 'b') {
      p.block += n + p.dexterity;
      events.push(ev('guard', n + p.dexterity, 'player', `+${n + p.dexterity} Guard`));
    } else if (key === 'dr') drawCards(state, n, events);
    else if (key === 'e') { p.energy += n; events.push(ev('energy', n, 'player', `+${n} energy`)); }
    else if (key === 'heal') healPlayer(state, n, events, card.name);
    else if (key === 'burn') { f.status.burn += n; events.push(ev('burn', n, 'foe', `+${n} Burn`)); }
    else if (key === 'chill') { f.status.chill += n; events.push(ev('chill', n, 'foe', `+${n} Chill`)); }
    else if (key === 'venom') { f.status.venom += n; events.push(ev('venom', n, 'foe', `+${n} Venom`)); }
    else if (key === 'weak') { f.status.weak += n; events.push(ev('weak', n, 'foe', `Foe Weak ${n}`)); }
    else if (key === 'vuln') { f.status.vuln += n; events.push(ev('vuln', n, 'foe', `Foe Vulnerable ${n}`)); }
    else if (key === 'str') { p.strength += n; events.push(ev('buff', n, 'player', `+${n} Strength`)); }
    else if (key === 'dex') { p.dexterity += n; events.push(ev('buff', n, 'player', `+${n} Dexterity`)); }
    else if (key === 'gold') { state.goldEarned += n; events.push(ev('gold', n, 'player', `+${n} gold`)); }
    else if (key === 'shatter') dealt += damageFoe(state, f.status.chill * 2, events, { source: 'Shatter' });
    else if (key === 'reap') dealt += damageFoe(state, f.status.venom * 2, events, { source: 'Reap' });
    else if (key === 'cleanse') {
      p.status.weak = 0; p.status.vuln = 0; p.status.burn = 0; p.status.venom = 0;
      events.push(ev('cleanse', 0, 'player', 'Cleansed'));
    }
  }
  return dealt;
}

// End the player's turn: discard (Retain stays), foe status ticks, foe
// performs its telegraphed intent, then a fresh player turn begins.
export function endTurn(state) {
  const events = [];
  if (state.over) return { ok: false, events };
  const p = state.player;
  const f = state.foe;

  p.hand = p.hand.filter((entry) => {
    if (effectiveFx(entry).includes('ret')) return true;
    p.discard.push(entry);
    return false;
  });

  // Burn bites at the start of the foe's turn, then fades by one.
  if (f.status.burn > 0) {
    const burnDmg = f.status.burn;
    f.hp = Math.max(0, f.hp - burnDmg);
    f.status.burn -= 1;
    events.push(ev('burnTick', burnDmg, 'foe', `Burn sears ${f.name} for ${burnDmg}`));
    log(state, `Burn sears ${f.name} for ${burnDmg}.`);
    checkEnd(state, events);
    if (state.over) return { ok: true, events };
  }

  // Frozen: 5+ Chill cancels an attack intent outright.
  const intent = f.intent;
  const frozen = f.status.chill >= 5
    && ['atk', 'big', 'multi', 'drain'].includes(intent.kind);
  if (frozen) {
    f.status.chill = 0;
    events.push(ev('frozen', 0, 'foe', `${f.name} is FROZEN solid!`));
    log(state, `${f.name} is frozen solid — its attack shatters.`);
  } else {
    performIntent(state, intent, events);
    if (state.over) return { ok: true, events };
  }

  // Venom never fades; it collects at the end of the foe's turn.
  if (f.status.venom > 0 && !state.over) {
    f.hp = Math.max(0, f.hp - f.status.venom);
    events.push(ev('venomTick', f.status.venom, 'foe', `Venom drains ${f.name} for ${f.status.venom}`));
    log(state, `Venom drains ${f.name} for ${f.status.venom}.`);
    checkEnd(state, events);
    if (state.over) return { ok: true, events };
  }
  if (f.status.chill > 0) f.status.chill -= 1;
  decayStatuses(f.status);
  f.block = 0;
  f.intent = chooseIntent(state, state.rng);
  f.handBacks = 3 + state.rng.int(3);
  startPlayerTurn(state, events);
  return { ok: true, events };
}

function performIntent(state, intent, events) {
  const p = state.player;
  const f = state.foe;
  if (intent.kind === 'atk' || intent.kind === 'big') {
    damagePlayer(state, intent.n, events, f.name);
  } else if (intent.kind === 'multi') {
    for (let hit = 0; hit < intent.hits && !state.over; hit++) {
      damagePlayer(state, intent.n, events, f.name);
    }
  } else if (intent.kind === 'drain') {
    const lost = damagePlayer(state, intent.n, events, f.name);
    if (lost > 0) {
      f.hp = Math.min(f.maxHp, f.hp + lost);
      events.push(ev('heal', lost, 'foe', `${f.name} drains ${lost} life`));
    }
  } else if (intent.kind === 'guard') {
    f.block += intent.n;
    events.push(ev('guard', intent.n, 'foe', `${f.name} gains ${intent.n} Guard`));
    log(state, `${f.name} hunkers behind ${intent.n} Guard.`);
  } else if (intent.kind === 'buff') {
    f.strength += intent.n;
    events.push(ev('buff', intent.n, 'foe', `${f.name} Strength +${intent.n}`));
    log(state, `${f.name} grows stronger (+${intent.n} Strength).`);
  } else if (intent.kind === 'hex') {
    p.status[intent.status] = (p.status[intent.status] || 0) + intent.n;
    events.push(ev('hex', intent.n, 'player', `${f.name} hexes you: ${intent.label}`));
    log(state, `${f.name} hexes you (${intent.label}).`);
  } else if (intent.kind === 'charge') {
    events.push(ev('charge', 0, 'foe', `${f.name} is charging a heavy blow…`));
    log(state, `${f.name} winds up. Something heavy is coming.`);
  }
}

// Draft offer: 3 cards, rarity-weighted, leaning toward the champion's
// suits so a build identity forms instead of a soup.
export function draftOffer(rng, champion, count = 3) {
  const pool = [];
  for (const card of CARDS) {
    let w = RARITY[card.rarity].weight;
    if (card.suit === champion.suit) w *= 2.2;
    else if (card.suit === champion.splash) w *= 1.4;
    pool.push({ card, w });
  }
  const offer = [];
  while (offer.length < count) {
    const total = pool.reduce((s, x) => s + x.w, 0);
    let roll = rng.next() * total;
    for (const x of pool) {
      roll -= x.w;
      if (roll <= 0) {
        if (!offer.includes(x.card)) offer.push(x.card);
        break;
      }
    }
  }
  return offer;
}

export function randomRelic(rng, owned) {
  const left = Object.values(RELIC_BY_ID).filter((r) => !owned.includes(r.id));
  return left.length ? rng.pick(left) : null;
}

export { intentDamage };
