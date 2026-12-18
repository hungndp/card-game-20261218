// main.js — controller for Ashen Tide Ledger. Owns the run state
// (mode, champion, deck, gold, relics, ladder rung), drives duels
// through engine.js, translates engine events into animation + sound,
// and routes between the table and the full-screen views.

import { CHAMPIONS, SUITS, CARDS } from './data-cards.js';
import { FOES, LADDER, EVENTS, RELIC_BY_ID } from './data-foes.js';
import {
  newDuel, playCard, endTurn, makeDeck, cardOf, draftOffer, randomRelic,
} from './engine.js';
import { intentDamage, intentAdvice } from './ai.js';
import { makeRng, todaySeed } from './rng.js';
import { sfx, setSoundEnabled, startDrone, stopDrone } from './audio.js';
import {
  initFx, burst, confettiRain, emberDrift, floatText, shake, flashEl,
  elementCenter, setShakeEnabled,
} from './fx.js';
import {
  cardElement, statusChips, setHpBar, setGuardBadge, renderFoeHand,
  renderEnergy, renderLog, renderRelics, fanTransform,
} from './render.js';
import * as Screens from './screens.js';
import {
  loadSave, recordDuel, recordAbyss, recordLadderWin, markCardsSeen,
  setSetting,
} from './save.js';

const $ = (id) => document.getElementById(id);
const screenLayer = $('screen-layer');
const save = loadSave();

let run = null;      // {mode, champion, deck, hp, maxHp, gold, relics, rung, depth, rng}
let duel = null;     // engine state
let busy = false;    // animation lock so clicks cannot double-spend energy
let lastScreen = null;

const delay = (ms) => new Promise((r) => setTimeout(r, save.settings.fast ? ms / 2.4 : ms));

function applySettings() {
  setSoundEnabled(save.settings.sound);
  setShakeEnabled(save.settings.shake);
  $('btn-sound').textContent = save.settings.sound ? '♪ Sound' : '♪ Muted';
}

function toast(text) {
  const node = $('toast');
  node.textContent = text;
  node.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => node.classList.remove('show'), 2400);
}

function showScreen(builder) {
  lastScreen = builder;
  screenLayer.className = 'screen active';
  builder(screenLayer);
}

function hideScreen() {
  screenLayer.className = 'screen';
  screenLayer.innerHTML = '';
  lastScreen = null;
}

function setRunStatus(text) {
  $('run-status').textContent = text;
  $('gold-display').textContent = `◉ ${run ? run.gold : 0}`;
}

// ---------------- title / mode / champion ----------------

function goTitle() {
  duel = null;
  run = null;
  setRunStatus('72 cards · 12 foes · 18 relics · 3 modes');
  renderIdleTable();
  showScreen((c) => Screens.titleScreen(c, loadSave(), {
    onMode: (mode) => { sfx.click(); goChampion(mode); },
    onHelp: () => showScreen((c2) => Screens.helpScreen(c2, { onBack: goTitle })),
    onCodex: () => showScreen((c2) => Screens.codexScreen(c2, loadSave(), { onBack: goTitle })),
    onSettings: () => goSettings(goTitle),
  }));
  startDrone();
  emberDrift();
}

function goSettings(back) {
  showScreen((c) => Screens.settingsScreen(c, loadSave().settings, {
    onToggle: (key) => {
      setSetting(key, !loadSave().settings[key]);
      applySettings();
      sfx.click();
      goSettings(back);
    },
    onBack: back,
  }));
}

function goChampion(mode) {
  showScreen((c) => Screens.championScreen(c, mode, {
    onChampion: (champ) => startRun(mode, champ),
    onBack: goTitle,
  }));
}

function startRun(mode, champ) {
  stopDrone();
  const seed = mode === 'abyss' ? todaySeed() : `${mode}-${Date.now()}`;
  run = {
    mode, champion: champ,
    deck: makeDeck(champ.deck),
    hp: champ.hp, maxHp: champ.hp,
    gold: 60, relics: [], rung: 0, depth: 0,
    rng: makeRng(seed), duelsWon: 0,
  };
  markCardsSeen(champ.deck);
  sfx.win();
  if (mode === 'ladder') goLadder();
  else if (mode === 'quick') goQuickPick();
  else startDuel(pickFoe(1), { abyss: true });
}

function goQuickPick() {
  // Quick Duel: choose your tier, get a foe from it, one duel, glory.
  showScreen((c) => {
    c.innerHTML = '';
    const panel = document.createElement('div');
    panel.className = 'event-panel';
    panel.innerHTML = '<div class="event-glyph">⚔</div><h2>Quick Duel</h2>'
      + '<p>One duel, right now. Higher tiers hit harder and pay better '
      + 'in the lifetime ledger. Your champion keeps their starting deck.</p>';
    const choices = document.createElement('div');
    choices.className = 'event-choices';
    const tiers = [
      [1, 'Tier 1 — a fair fight (Imp, Squire, Hound, Witch)'],
      [2, 'Tier 2 — a real test (Golem, Serpent, Matron, Thief)'],
      [3, 'Tier 3 — bring a plan (Knight, Oracle, Devourer)'],
      [4, '⚖ THE AUDITOR — final boss, no ladder required'],
    ];
    for (const [tier, label] of tiers) {
      const btn = document.createElement('button');
      btn.className = 'event-choice';
      btn.textContent = label;
      btn.addEventListener('click', () => startDuel(pickFoe(tier), { quick: true }));
      choices.appendChild(btn);
    }
    panel.appendChild(choices);
    c.appendChild(panel);
  });
}

function pickFoe(tier) {
  const pool = FOES.filter((f) => f.tier === tier);
  return run.rng.pick(pool).id;
}

// ---------------- ladder flow ----------------

function goLadder() {
  setRunStatus(`The Ledger Ladder · rung ${Math.min(run.rung + 1, 12)} of 12 · ${run.champion.name}`);
  renderIdleTable();
  showScreen((c) => Screens.ladderScreen(c, run, {
    onAdvance: advanceLadder,
    onDeck: () => showScreen((c2) => Screens.deckScreen(c2, run.deck, '▤ YOUR DECK', { onBack: goLadder })),
    onAbandon: goTitle,
  }));
}

function advanceLadder() {
  const rung = LADDER[run.rung];
  sfx.click();
  if (!rung) return finishLadder();
  if (rung.kind === 'duel' || rung.kind === 'boss') {
    startDuel(rung.kind === 'boss' ? 'the-auditor' : pickFoe(rung.tier), { ladder: true });
  } else if (rung.kind === 'shop') goShop();
  else if (rung.kind === 'rest') goRest();
  else goEvent();
}

function ladderStepDone() {
  run.rung += 1;
  if (run.rung >= LADDER.length) finishLadder();
  else goLadder();
}

function finishLadder() {
  recordLadderWin();
  confettiRain();
  sfx.win();
  showScreen((c) => Screens.endScreen(c, {
    won: true,
    title: 'LEDGER CONQUERED',
    sub: `THE AUDITOR closes the book and bows. <b>${run.champion.name}</b> `
      + `climbed all 12 rungs with ${run.hp} life to spare.`,
    stats: [
      [run.duelsWon, 'Duels won'], [run.deck.length, 'Cards in deck'],
      [run.relics.length, 'Relics'], [run.gold, 'Gold kept'],
    ],
  }, { onAgain: () => goChampion('ladder'), onTitle: goTitle }));
}

function goRest() {
  showScreen((c) => Screens.restScreen(c, run, {
    onRest: () => {
      const healed = Math.round(run.maxHp * 0.3);
      run.hp = Math.min(run.maxHp, run.hp + healed);
      sfx.heal();
      toast(`Rested: +${healed} life`);
      ladderStepDone();
    },
    onSharpen: () => {
      const entry = run.rng.pick(run.deck);
      entry.up += 1;
      sfx.energy();
      toast(`${cardOf(entry).name} sharpened ✦+`);
      ladderStepDone();
    },
    onStudy: () => {
      const card = run.rng.pick(CARDS);
      run.deck.push({ id: card.id, up: 0 });
      markCardsSeen([card.id]);
      sfx.draw();
      toast(`Studied: ${card.name} joins your deck`);
      ladderStepDone();
    },
  }));
}

function shopStock() {
  const discount = run.relics.includes('merchant-seal') ? 0.75 : 1;
  const offer = draftOffer(run.rng, run.champion, 3);
  const stock = offer.map((card) => ({
    kind: 'card', card, sold: false,
    price: Math.round((card.rarity === 'rare' ? 110 : card.rarity === 'uncommon' ? 75 : 45) * discount),
  }));
  const relic = randomRelic(run.rng, run.relics);
  if (relic) {
    stock.push({ kind: 'relic', relicId: relic.id, sold: false, price: Math.round(130 * discount) });
  }
  return stock;
}

function goShop() {
  const stock = shopStock();
  const healPrice = Math.round(50 * (run.relics.includes('merchant-seal') ? 0.75 : 1));
  const render = () => showScreen((c) => Screens.shopScreen(c, run, stock, {
    healPrice,
    onBuy: (item) => {
      if (item.sold || run.gold < item.price) { sfx.denied(); return; }
      run.gold -= item.price;
      item.sold = true;
      if (item.kind === 'card') {
        run.deck.push({ id: item.card.id, up: 0 });
        markCardsSeen([item.card.id]);
        toast(`${item.card.name} joins your deck`);
      } else {
        gainRelic(item.relicId);
      }
      sfx.coin();
      setRunStatus($('run-status').textContent);
      render();
    },
    onHeal: () => {
      if (run.gold < healPrice || run.hp >= run.maxHp) { sfx.denied(); return; }
      run.gold -= healPrice;
      run.hp = Math.min(run.maxHp, run.hp + 16);
      sfx.heal();
      render();
    },
    onLeave: ladderStepDone,
  }));
  render();
}

function gainRelic(relicId) {
  run.relics.push(relicId);
  if (relicId === 'iron-ledger') {
    run.maxHp += 10;
    run.hp += 10;
  }
  toast(`Relic gained: ${RELIC_BY_ID[relicId].name} ${RELIC_BY_ID[relicId].glyph}`);
  sfx.resonance();
}

function goEvent() {
  const event = run.rng.pick(EVENTS);
  const render = (result) => showScreen((c) => Screens.eventScreen(c, event, result, {
    canAfford: (choice) => {
      const m = choice.effect.match(/^(?:payRelic|bet|buyCard):(\d+)/);
      return !m || run.gold >= Number(m[1]);
    },
    onChoice: (i) => render(applyEvent(event.choices[i].effect)),
    onContinue: ladderStepDone,
  }));
  render(null);
}

function applyEvent(effect) {
  const [kind, a, b] = effect.split(':');
  const n = Number(a) || 0;
  if (kind === 'none') return 'You walk on. The road keeps its secrets.';
  if (kind === 'heal') {
    run.hp = Math.min(run.maxHp, run.hp + n);
    sfx.heal();
    return `Warmth returns. You heal ${n} life (now ${run.hp}/${run.maxHp}).`;
  }
  if (kind === 'payRelic' || kind === 'painRelic') {
    if (kind === 'payRelic') run.gold -= n;
    else run.hp = Math.max(1, run.hp - n);
    const relic = randomRelic(run.rng, run.relics);
    if (!relic) { run.gold += 60; return 'The shrine is empty of relics. It refunds you 60 gold.'; }
    gainRelic(relic.id);
    return `${RELIC_BY_ID[relic.id].glyph} ${relic.name} — ${relic.text}`;
  }
  if (kind === 'bet') {
    run.gold -= n;
    if (run.rng.chance(0.5)) {
      run.gold += Number(b);
      sfx.coin();
      return `The coin lands your way. +${b} gold, and a bow.`;
    }
    sfx.loss();
    return 'The coin does not land your way. He bows anyway.';
  }
  if (kind === 'upgrade') {
    const entry = run.rng.pick(run.deck);
    entry.up += 1;
    sfx.energy();
    return `${cardOf(entry).name} leaves the forge sharper ✦+ (+3 to its numbers).`;
  }
  if (kind === 'thin') {
    if (run.deck.length <= 8) return 'Your deck is too lean to melt. The smith shrugs.';
    const i = run.rng.int(run.deck.length);
    const [gone] = run.deck.splice(i, 1);
    run.gold += n;
    sfx.coin();
    return `${cardOf(gone).name} melts into ${n} gold. A leaner deck draws its best more often.`;
  }
  if (kind === 'rareCard') {
    const rares = CARDS.filter((card) => card.rarity === 'rare');
    const card = run.rng.pick(rares);
    run.deck.push({ id: card.id, up: 0 });
    markCardsSeen([card.id]);
    sfx.resonance();
    return `Between two arguing books: ${card.name} joins your deck.`;
  }
  if (kind === 'buyCard') {
    run.gold -= n;
    const card = run.rng.pick(CARDS);
    run.deck.push({ id: card.id, up: 0 });
    markCardsSeen([card.id]);
    sfx.coin();
    return `The lanterns dim. ${card.name} is yours.`;
  }
  if (kind === 'sellMemory') {
    run.gold += n;
    run.maxHp = Math.max(30, run.maxHp - Number(b));
    run.hp = Math.min(run.hp, run.maxHp);
    sfx.hex();
    return `You cannot recall what you sold. +${n} gold, −${b} max life.`;
  }
  if (kind === 'push') {
    run.hp = Math.max(1, run.hp - n);
    run.gold += Number(b);
    sfx.hit();
    return `Ash in your teeth, gold in your pocket: −${n} life, +${b} gold.`;
  }
  if (kind === 'door') {
    if (run.rng.chance(0.5)) {
      const relic = randomRelic(run.rng, run.relics);
      if (relic) {
        gainRelic(relic.id);
        return `Treasure: ${relic.glyph} ${relic.name} — ${relic.text}`;
      }
      run.gold += 80;
      return 'Treasure: 80 gold in a very smug chest.';
    }
    run.hp = Math.max(1, run.hp - n);
    sfx.hit(true);
    return `Teeth. You lose ${n} life and the oracle looks apologetic.`;
  }
  return 'Nothing happens, beautifully.';
}

// ---------------- duels ----------------

function renderIdleTable() {
  // A dressed table behind menus: champion vs a silhouetted foe.
  const champ = run ? run.champion : CHAMPIONS[0];
  $('foe-portrait').textContent = '⚖';
  $('foe-portrait').style.background = 'radial-gradient(circle at 50% 85%, #ffe9a8, transparent 62%), linear-gradient(180deg, #3b2c10, #171006)';
  $('foe-portrait').style.color = '#ffd257';
  $('foe-name').innerHTML = 'THE AUDITOR <span class="archetype">· FINAL BOSS ·</span>';
  setHpBar($('foe-hp-fill'), $('foe-hp-text'), 130, 130);
  setGuardBadge($('foe-guard'), 0);
  $('foe-status').innerHTML = '';
  renderFoeHand($('foe-hand'), 4);
  $('intent-bubble').textContent = '⚖ Every card is on the record';
  $('intent-bubble').classList.remove('danger');
  $('intent-advice').textContent = 'Climb the ladder. Draft well. Read every intent.';
  renderPlayerHud(champ, run ? run.hp : champ.hp, run ? run.maxHp : champ.hp, 0, null);
  renderEnergy($('energy-orbs'), 3, 3);
  $('hand').innerHTML = '';
  $('combat-log').innerHTML = '<div class="latest">The table is set. Choose a mode above.</div>';
  renderRelics($('relic-list'), run ? run.relics : [], RELIC_BY_ID);
  $('draw-count').textContent = run ? run.deck.length : 12;
  $('discard-count').textContent = '0';
  $('exhaust-count').textContent = '0';
  $('turn-count').textContent = 'ASHEN TIDE';
  $('resonance-meter').textContent = '▲ ● ◆ ✦ — 3 of a suit = Resonance';
  $('end-turn-btn').disabled = true;
}

function renderPlayerHud(champ, hp, maxHp, block, status, strength = 0, dexterity = 0) {
  const suit = SUITS[champ.suit];
  const portrait = $('player-portrait');
  portrait.textContent = suit.shape;
  portrait.style.background = `radial-gradient(circle at 50% 85%, ${suit.glow}, transparent 62%), linear-gradient(180deg, ${suit.deep}, #120d08)`;
  portrait.style.color = '#fff';
  $('player-name').innerHTML = `${champ.name} <span class="suit-tag">${suit.shape} ${suit.name} + ${SUITS[champ.splash].shape} ${SUITS[champ.splash].name}</span>`;
  setHpBar($('player-hp-fill'), $('player-hp-text'), hp, maxHp);
  setGuardBadge($('player-guard'), block);
  $('player-status').innerHTML = '';
  if (status) $('player-status').appendChild(statusChips(status, strength, dexterity));
}

function startDuel(foeId, context) {
  stopDrone();
  hideScreen();
  const scale = context.abyss ? run.depth : 0;
  const { state, events } = newDuel({
    deck: run.deck, foeId, hp: run.hp, maxHp: run.maxHp,
    relics: run.relics, seed: run.rng.int(1e9), foeScale: scale,
  });
  duel = { state, context };
  const modeLabel = run.mode === 'ladder'
    ? `Rung ${run.rung + 1} of 12`
    : run.mode === 'abyss' ? `Abyss depth ${run.depth + 1}` : 'Quick Duel';
  setRunStatus(`${modeLabel} · ${run.champion.name} vs ${state.foe.name}`);
  renderDuel(true);
  playEvents(events);
  toast(`${state.foe.name} — ${state.foe.def.line}`);
}

function renderDuel(dealt = false) {
  const s = duel.state;
  const foe = s.foe;
  const p = s.player;

  const portrait = $('foe-portrait');
  portrait.textContent = foe.def.glyph;
  portrait.style.background = `radial-gradient(circle at 50% 85%, ${foe.def.color}, transparent 62%), linear-gradient(180deg, #241a2e, #120d08)`;
  portrait.style.color = foe.def.color;
  portrait.classList.toggle('frozen', foe.status.chill >= 5);
  $('foe-name').innerHTML = `${foe.name} <span class="archetype">· ${foe.def.archetype.toUpperCase()} · TIER ${foe.tier} ·</span>`;
  setHpBar($('foe-hp-fill'), $('foe-hp-text'), foe.hp, foe.maxHp);
  setGuardBadge($('foe-guard'), foe.block);
  $('foe-status').innerHTML = '';
  $('foe-status').appendChild(statusChips(foe.status, foe.strength, 0));
  renderFoeHand($('foe-hand'), foe.handBacks);

  const intent = foe.intent;
  const dmg = intentDamage(s, intent);
  const bubble = $('intent-bubble');
  bubble.innerHTML = s.over
    ? (s.winner === 'player' ? '✓ Defeated' : '☠ Victorious')
    : `<span class="intent-icon">${intent.icon}</span>${intent.label}`
      + `${dmg > 0 && intent.kind !== 'multi' ? ` · ${dmg} dmg` : ''}`
      + ' <span style="font-weight:normal;font-size:13px">next move</span>';
  bubble.classList.toggle('danger', !s.over && dmg >= p.hp + p.block && dmg > 0);
  $('intent-advice').textContent = !s.over && save.settings.advice
    ? intentAdvice(s, intent) : '';

  renderPlayerHud(run.champion, p.hp, p.maxHp, p.block, p.status, p.strength, p.dexterity);
  renderEnergy($('energy-orbs'), p.energy, 3);
  renderLog($('combat-log'), s.log);
  renderRelics($('relic-list'), run.relics, RELIC_BY_ID);
  $('draw-count').textContent = p.drawPile.length;
  $('discard-count').textContent = p.discard.length;
  $('exhaust-count').textContent = p.exhausted.length;
  $('turn-count').textContent = `TURN ${s.turn}`;
  const suits = Object.entries(p.suitsThisTurn)
    .map(([suit, n]) => `${SUITS[suit].shape}×${n}`).join('  ');
  $('resonance-meter').textContent = suits
    ? `Resonance: ${suits}  (3 of a suit triggers)`
    : 'Resonance: play 3 of one suit';
  $('end-turn-btn').disabled = busy || s.over;
  renderHand(dealt);
}

function renderHand(dealt = false) {
  const s = duel.state;
  const hand = $('hand');
  hand.innerHTML = '';
  s.player.hand.forEach((entry, i) => {
    const card = cardOf(entry);
    const fan = fanTransform(i, s.player.hand.length);
    const affordable = card.cost <= s.player.energy && !s.over;
    const node = cardElement(entry, {
      keyHint: String(i + 1),
      extraClass: `${affordable ? 'playable' : 'unaffordable'}${dealt ? ' dealt' : ''}`,
      onClick: () => onPlayCard(i, node),
      onHover: () => sfx.hover(),
    });
    node.style.setProperty('--fan-rot', `${fan.rot}deg`);
    node.style.setProperty('--fan-y', `${fan.y}px`);
    node.style.zIndex = fan.z;
    if (dealt) node.style.animationDelay = `${i * 70}ms`;
    hand.appendChild(node);
  });
  if (dealt && s.player.hand.length) sfx.deal();
}

const EVENT_FX = {
  damage: (e, anchor) => { floatText(anchor, `−${e.amount}`, 'damage'); sfx.hit(e.amount >= 14); if (e.amount >= 14) shake(2); else if (e.amount >= 8) shake(1); },
  pierce: (e, anchor) => { floatText(anchor, `−${e.amount} PIERCE`, 'pierce'); sfx.pierce(); },
  blocked: (e, anchor) => { floatText(anchor, `⬡ −${e.amount}`, 'blocked'); sfx.blocked(); },
  heal: (e, anchor) => { floatText(anchor, `+${e.amount} ♥`, 'heal'); sfx.heal(); },
  guard: (e, anchor) => { floatText(anchor, `+${e.amount} ⬡`, 'guard'); sfx.guard(); },
  burn: (e, anchor) => { floatText(anchor, `▲ Burn ${e.amount}`, 'burn'); sfx.burn(); },
  burnTick: (e, anchor) => { floatText(anchor, `▲ −${e.amount}`, 'burnTick'); sfx.burn(); },
  chill: (e, anchor) => { floatText(anchor, `❄ Chill ${e.amount}`, 'chill'); sfx.chill(); },
  venom: (e, anchor) => { floatText(anchor, `☠ Venom ${e.amount}`, 'venom'); sfx.venom(); },
  venomTick: (e, anchor) => { floatText(anchor, `☠ −${e.amount}`, 'venomTick'); sfx.venom(); },
  weak: (e, anchor) => floatText(anchor, '▽ Weak', 'hex'),
  vuln: (e, anchor) => floatText(anchor, '◎ Vulnerable', 'hex'),
  hex: (e, anchor) => { floatText(anchor, e.text.split(': ')[1] || 'Hexed', 'hex'); sfx.hex(); },
  buff: (e, anchor) => { floatText(anchor, e.text.split(': ')[1] || '↑', 'guard'); sfx.energy(); },
  energy: (e, anchor) => { floatText(anchor, `+${e.amount} ✦`, 'guard'); sfx.energy(); },
  gold: (e, anchor) => { floatText(anchor, `+${e.amount} ◉`, 'gold'); sfx.coin(); },
  draw: () => sfx.draw(),
  resonance: (e, anchor) => {
    floatText(anchor, e.text, 'resonance');
    sfx.resonance();
    const c = elementCenter(anchor);
    burst(c.x, c.y, { count: 42, colors: ['#ffd257', '#ff6a3d', '#3db8ff', '#57d977', '#c99aff'], speed: 6.5 });
    shake(1);
  },
  frozen: (e, anchor) => { floatText(anchor, '❄ FROZEN!', 'frozen'); sfx.chill(); },
  charge: (e, anchor) => { floatText(anchor, '◉ CHARGING…', 'hex'); sfx.hex(); },
  echo: (e, anchor) => floatText(anchor, '✦ Echo…', 'resonance'),
  cleanse: (e, anchor) => { floatText(anchor, '✚ Cleansed', 'heal'); sfx.heal(); },
};

async function playEvents(events) {
  for (const e of events) {
    if (e.kind === 'play' || e.kind === 'win' || e.kind === 'loss') continue;
    const anchor = e.target === 'foe' ? $('foe-portrait') : $('player-portrait');
    const fx = EVENT_FX[e.kind];
    if (fx) {
      fx(e, anchor);
      if (e.kind === 'damage' || e.kind === 'pierce') {
        flashEl(anchor);
        const c = elementCenter(anchor);
        burst(c.x, c.y, {
          count: Math.min(34, 10 + e.amount),
          colors: e.target === 'foe' ? ['#ff6a3d', '#ffd257', '#fff3c4'] : ['#ff5c7a', '#e8452c', '#ffd9d0'],
          speed: 4.6, shape: 'tri',
        });
      }
    }
    renderDuel();
    await delay(210);
  }
  renderDuel();
}

async function onPlayCard(i, node) {
  if (busy || !duel || duel.state.over) return;
  const entry = duel.state.player.hand[i];
  if (!entry) return;
  if (cardOf(entry).cost > duel.state.player.energy) {
    sfx.denied();
    if (node) {
      node.classList.add('denied');
      setTimeout(() => node.classList.remove('denied'), 300);
    }
    toast('Not enough energy — end the turn or play cheaper.');
    return;
  }
  busy = true;
  sfx.play();
  if (node) node.classList.add('playing');
  await delay(300);
  const result = playCard(duel.state, i);
  if (result.ok) {
    sfx.snap();
    renderDuel();
    await playEvents(result.events);
  }
  busy = false;
  renderDuel();
  if (duel.state.over) await finishDuel();
}

async function onEndTurn() {
  if (busy || !duel || duel.state.over) return;
  busy = true;
  sfx.click();
  renderDuel();
  const result = endTurn(duel.state);
  await playEvents(result.events);
  busy = false;
  renderDuel(true);
  if (duel.state.over) await finishDuel();
}

async function finishDuel() {
  const s = duel.state;
  const won = s.winner === 'player';
  run.hp = Math.max(0, s.player.hp);
  recordDuel({
    won, championId: run.champion.id,
    resonances: s.resonances, cardsPlayed: s.cardsPlayed,
    gold: won ? s.goldEarned : 0,
  });
  markCardsSeen(run.deck.map((e) => e.id));
  await delay(650);

  if (!won) {
    sfx.loss();
    shake(2);
    const depth = run.mode === 'abyss' ? run.depth : 0;
    if (run.mode === 'abyss') recordAbyss(depth);
    showScreen((c) => Screens.endScreen(c, {
      won: false,
      title: 'THE LEDGER CLOSES',
      sub: `<b>${s.foe.name}</b> wins this page. ${run.champion.name} falls `
        + `on turn ${s.turn} — but the lifetime ledger keeps every lesson. `
        + 'Read the intent, Guard the heavy turns, draft toward Resonance.',
      stats: [
        [s.turn, 'Turns survived'], [s.cardsPlayed, 'Cards played'],
        [s.resonances, 'Resonances'], [run.mode === 'abyss' ? depth : run.duelsWon, run.mode === 'abyss' ? 'Abyss depth' : 'Duels won'],
      ],
    }, { onAgain: () => goChampion(run.mode), onTitle: goTitle }));
    return;
  }

  run.duelsWon += 1;
  run.gold += s.goldEarned;
  if (run.relics.includes('vampire-ink')) {
    run.hp = Math.min(run.maxHp, run.hp + 6);
  }
  sfx.win();
  confettiRain();
  setRunStatus($('run-status').textContent);

  if (duel.context.quick) {
    showScreen((c) => Screens.endScreen(c, {
      won: true,
      title: 'VICTORY',
      sub: `<b>${s.foe.name}</b> is beaten in ${s.turn} turns. `
        + `The ledger records it: +${s.goldEarned} gold, ${s.resonances} Resonance${s.resonances === 1 ? '' : 's'}.`,
      stats: [
        [s.turn, 'Turns'], [s.cardsPlayed, 'Cards played'],
        [s.resonances, 'Resonances'], [`${run.hp}`, 'Life left'],
      ],
    }, { onAgain: () => goChampion('quick'), onTitle: goTitle }));
    return;
  }

  // Ladder / Abyss: draft 1 of 3, then continue.
  const offer = draftOffer(run.rng, run.champion, 3);
  markCardsSeen(offer.map((card) => card.id));
  const bossDown = duel.context.ladder && LADDER[run.rung]?.kind === 'boss';
  showScreen((c) => Screens.draftScreen(c, {
    title: bossDown ? '⚖ THE AUDITOR FALLS' : 'VICTORY — DRAFT A CARD',
    sub: `<b>${s.foe.name}</b> defeated in ${s.turn} turns · <b>+${s.goldEarned} gold</b> · `
      + `you stand at <b>♥ ${run.hp}/${run.maxHp}</b>. Choose one card for your deck.`,
    offer,
    goldLine: run.mode === 'abyss'
      ? `Abyss depth <b>${run.depth + 1}</b> cleared. The next foe is stronger; you heal 8 between depths.`
      : `Deck: <b>${run.deck.length} cards</b> · gold: <b>◉ ${run.gold}</b> · relics: <b>${run.relics.length}</b>`,
  }, {
    onPick: (card) => {
      run.deck.push({ id: card.id, up: 0 });
      sfx.resonance();
      toast(`${card.name} joins your deck (${run.deck.length} cards)`);
      afterDraft();
    },
    onSkip: () => {
      run.gold += 25;
      sfx.coin();
      afterDraft();
    },
  }));
}

function afterDraft() {
  if (run.mode === 'abyss') {
    run.depth += 1;
    recordAbyss(run.depth);
    run.hp = Math.min(run.maxHp, run.hp + 8);
    if (run.depth % 3 === 0) {
      const relic = randomRelic(run.rng, run.relics);
      if (relic) gainRelic(relic.id);
    }
    const tier = Math.min(4, 1 + Math.floor(run.depth / 3));
    startDuel(pickFoe(tier), { abyss: true });
  } else {
    ladderStepDone();
  }
}

// ---------------- wiring ----------------

$('end-turn-btn').addEventListener('click', onEndTurn);
$('btn-title').addEventListener('click', () => { sfx.click(); goTitle(); });
$('btn-help').addEventListener('click', () => {
  const back = lastScreen || (duel ? hideScreen : goTitle);
  showScreen((c) => Screens.helpScreen(c, { onBack: back }));
});
$('btn-deck').addEventListener('click', () => {
  if (!run) { toast('Start a mode first — your deck appears here.'); return; }
  const back = lastScreen || hideScreen;
  showScreen((c) => Screens.deckScreen(c, run.deck, '▤ YOUR DECK', { onBack: back }));
});
$('btn-sound').addEventListener('click', () => {
  setSetting('sound', !loadSave().settings.sound);
  applySettings();
  if (loadSave().settings.sound) sfx.click();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (lastScreen && duel && !duel.state.over) hideScreen();
    return;
  }
  if (screenLayer.classList.contains('active')) return;
  if (!duel || duel.state.over) return;
  if (e.key >= '1' && e.key <= '9') {
    const i = Number(e.key) - 1;
    const node = $('hand').children[i];
    if (node) onPlayCard(i, node);
  } else if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    onEndTurn();
  } else if (e.key.toLowerCase() === 'd') {
    $('btn-deck').click();
  } else if (e.key.toLowerCase() === 'h') {
    $('btn-help').click();
  }
});

// ---------------- screenshot scenes ----------------
// Deterministic, seeded states rendered by the real game code so the
// maker's screenshots show actual play: #shot=battle|title|win|loss|map
function shotScene(name) {
  const champ = CHAMPIONS[0];
  run = {
    mode: 'ladder', champion: champ,
    deck: makeDeck([...champ.deck, 'ember-10', 'ember-15', 'star-9', 'tide-10', 'thorn-10']),
    hp: 47, maxHp: 72, gold: 184,
    relics: ['ember-charm', 'glass-dagger', 'star-lens', 'wool-cloak'],
    rung: 9, depth: 0, rng: makeRng('screenshot-seed'), duelsWon: 6,
  };
  markCardsSeen(run.deck.map((e) => e.id));

  if (name === 'title') { goTitle(); return; }
  if (name === 'map') { run.rung = 7; goLadder(); return; }
  if (name === 'win' || name === 'loss') {
    const won = name === 'win';
    renderIdleTable();
    if (won) confettiRain();
    showScreen((c) => Screens.endScreen(c, {
      won,
      title: won ? 'LEDGER CONQUERED' : 'THE LEDGER CLOSES',
      sub: won
        ? 'THE AUDITOR closes the book and bows. <b>Kael, Ashen Duelist</b> climbed all 12 rungs with 23 life to spare.'
        : '<b>Ash Knight</b> wins this page. Kael falls on turn 9 — but the lifetime ledger keeps every lesson.',
      stats: won
        ? [[8, 'Duels won'], [19, 'Cards in deck'], [5, 'Relics'], [184, 'Gold kept']]
        : [[9, 'Turns survived'], [31, 'Cards played'], [4, 'Resonances'], [6, 'Duels won']],
    }, { onAgain: goTitle, onTitle: goTitle }));
    return;
  }
  // battle: mid-duel vs the Ash Knight, heavy intent telegraphed,
  // statuses stacked, a Resonance one card away.
  const { state } = newDuel({
    deck: run.deck, foeId: 'ash-knight', hp: 47, maxHp: 72,
    relics: run.relics, seed: 20261218,
  });
  duel = { state, context: { ladder: true } };
  state.turn = 6;
  state.foe.hp = 41;
  state.foe.block = 6;
  state.foe.status.burn = 4;
  state.foe.status.venom = 3;
  state.foe.status.vuln = 1;
  state.foe.intent = { kind: 'big', n: 24, label: 'HEAVY 24', icon: '☠' };
  state.foe.handBacks = 4;
  state.player.hp = 47;
  state.player.block = 9;
  state.player.energy = 2;
  state.player.strength = 2;
  state.player.suitsThisTurn = { ember: 2 };
  state.player.hand = makeDeck(['ember-10', 'ember-4', 'star-9', 'tide-5', 'ember-15']);
  state.player.drawPile = makeDeck(['ember-2', 'star-3', 'tide-1', 'thorn-2', 'ember-7', 'star-1', 'ember-3']);
  state.player.discard = makeDeck(['ember-1', 'star-5', 'ember-8', 'tide-3']);
  state.log = [
    'Ash Knight — His oath outlived his kingdom by centuries.',
    'You play Pyre Sigil. +1 Strength.',
    'Burn sears Ash Knight for 5.',
    'Ash Knight hits you for 11.',
    'You play Cinder Jab. Hit for 8.',
    'Ash Knight winds up. Something heavy is coming.',
  ];
  setRunStatus('Rung 10 of 12 · Kael, Ashen Duelist vs Ash Knight');
  hideScreen();
  renderDuel(false);
}

// ---------------- boot ----------------
initFx();
applySettings();
const shot = new URLSearchParams(location.hash.slice(1)).get('shot')
  || (location.hash.startsWith('#shot=') ? location.hash.slice(6) : null);
if (shot) shotScene(shot);
else goTitle();
