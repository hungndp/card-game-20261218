// screens.js — every full-screen view except the duel table itself:
// title, champion select, ladder map, draft reward, shop, roadside
// event, rest, codex, help, settings, deck viewer, win and loss.
// Each builder fills a container and wires buttons to callbacks.

import { CARDS, CHAMPIONS, SUITS, KEYWORD_HELP, cardText } from './data-cards.js';
import { MODES, LADDER, RELIC_BY_ID } from './data-foes.js';
import { cardOf } from './engine.js';
import { el, cardElement } from './render.js';
import { rankTitle } from './save.js';

export const GAME_TITLE = 'ASHEN TIDE LEDGER — 72 cards · 12 foes · 18 relics · 3 modes';

function heading(container, title, sub) {
  container.appendChild(el('div', 'screen-heading', title));
  if (sub) container.appendChild(el('div', 'screen-sub', sub));
}

function actionRow(container, buttons) {
  const row = el('div', 'screen-actions');
  for (const [label, cls, fn] of buttons) {
    const btn = el('button', `menu-btn ${cls || ''}`, label);
    btn.addEventListener('click', fn);
    row.appendChild(btn);
  }
  container.appendChild(row);
  return row;
}

export function titleScreen(container, save, cb) {
  container.innerHTML = '';
  const suits = el('div', 'title-suits');
  suits.innerHTML = '<span class="s-ember">▲</span><span class="s-tide">●</span>'
    + '<span class="s-thorn">◆</span><span class="s-star">✦</span>';
  container.appendChild(suits);

  const title = el('div', 'game-title');
  title.innerHTML = 'ASHEN <span class="tide-word">TIDE</span><br>LEDGER';
  container.appendChild(title);

  const ledger = el('div', 'title-ledger');
  ledger.innerHTML = '<b>72 cards</b> · <b>12 foes</b> · <b>18 relics</b> · '
    + '<b>4 champions</b> · <b>3 modes</b> — a roguelike card duel';
  container.appendChild(ledger);

  container.appendChild(el('div', 'title-tagline',
    'Every foe telegraphs its next move. Read the intent, spend your energy, '
    + 'chain three cards of one suit for Resonance, and draft the deck that '
    + 'beats THE AUDITOR — who has read every card you have ever played.'));

  const modes = el('div', 'mode-row');
  for (const mode of MODES) {
    const card = el('button', 'mode-card');
    card.appendChild(el('div', 'mode-glyph', mode.glyph));
    card.appendChild(el('h2', '', mode.name));
    card.appendChild(el('p', '', mode.text));
    card.addEventListener('click', () => cb.onMode(mode.id));
    modes.appendChild(card);
  }
  container.appendChild(modes);

  const footer = el('div', 'title-footer');
  const links = [
    ['▶ How to play', cb.onHelp],
    ['▤ Codex — all 72 cards', cb.onCodex],
    ['⚙ Settings', cb.onSettings],
  ];
  for (const [label, fn] of links) {
    const btn = el('button', 'menu-btn', label);
    btn.addEventListener('click', fn);
    footer.appendChild(btn);
  }
  container.appendChild(footer);

  const record = el('div', 'record-line');
  record.innerHTML = `Lifetime ledger: <b>${save.wins} wins</b> · ${save.losses} losses · `
    + `${save.laddersWon} ladders conquered · best Abyss depth <b>${save.bestAbyss}</b> · `
    + `rank: <b>${rankTitle(save)}</b> · cards discovered <b>${save.seenCards.length}/72</b>`;
  container.appendChild(record);
}

export function championScreen(container, mode, cb) {
  container.innerHTML = '';
  const modeName = MODES.find((m) => m.id === mode).name;
  heading(container, 'CHOOSE YOUR CHAMPION',
    `${modeName}. Each champion starts with a 12-card deck leaning on one suit `
    + 'and splashing a second — Resonance combos differ from the first hand.');
  const row = el('div', 'champion-row');
  for (const champ of CHAMPIONS) {
    const suit = SUITS[champ.suit];
    const splash = SUITS[champ.splash];
    const card = el('button', `champion-card suit-${champ.suit}`);
    card.appendChild(el('div', 'champion-face', suit.shape));
    card.appendChild(el('h2', '', champ.name));
    card.appendChild(el('div', 'champ-title', champ.title));
    card.appendChild(el('div', 'champ-stats', `♥ ${champ.hp} life · 12-card deck`));
    card.appendChild(el('div', 'champ-suits',
      `${suit.shape} ${suit.name} + ${splash.shape} ${splash.name} — ${suit.resonance}`));
    card.addEventListener('click', () => cb.onChampion(champ));
    row.appendChild(card);
  }
  container.appendChild(row);
  actionRow(container, [['← Back to title', '', cb.onBack]]);
}

const RUNG_META = {
  duel: ['⚔', 'Duel'], event: ['☾', 'Event'], shop: ['◉', 'Shop'],
  rest: ['✚', 'Rest'], boss: ['⚖', 'THE AUDITOR'],
};

export function ladderScreen(container, run, cb) {
  container.innerHTML = '';
  heading(container, 'THE LEDGER LADDER',
    'Twelve rungs between you and THE AUDITOR. Draft after every win; '
    + 'shops, shrines and strange doors wait between the duels.');
  const track = el('div', '');
  track.id = 'ladder-track';
  LADDER.forEach((rung, i) => {
    const [glyph, label] = RUNG_META[rung.kind];
    const node = el('div', `rung${i < run.rung ? ' done' : ''}${i === run.rung ? ' current' : ''}${rung.kind === 'boss' ? ' boss' : ''}`);
    node.appendChild(el('div', 'rung-node', i < run.rung ? '✓' : glyph));
    node.appendChild(el('div', 'rung-label', rung.tier ? `${label} · T${rung.tier}` : label));
    track.appendChild(node);
  });
  container.appendChild(track);
  const status = el('div', 'map-status');
  status.innerHTML = `${run.champion.name} · <b>♥ ${run.hp}/${run.maxHp}</b> · `
    + `<b>◉ ${run.gold} gold</b> · deck of <b>${run.deck.length} cards</b> · `
    + `${run.relics.length} relics · rung <b>${Math.min(run.rung + 1, 12)} of 12</b>`;
  container.appendChild(status);
  const next = LADDER[run.rung];
  const nextLabel = next ? RUNG_META[next.kind][1] : 'Done';
  actionRow(container, [
    [`▶ Face rung ${run.rung + 1}: ${nextLabel}`, 'primary', cb.onAdvance],
    ['▤ View deck', '', cb.onDeck],
    ['✕ Abandon run', '', cb.onAbandon],
  ]);
}

export function draftScreen(container, { title, sub, offer, goldLine }, cb) {
  container.innerHTML = '';
  container.appendChild(el('div', 'reward-banner', title));
  const subEl = el('div', 'reward-sub');
  subEl.innerHTML = sub;
  container.appendChild(subEl);
  const grid = el('div', 'card-grid draft-row');
  for (const card of offer) {
    const slot = el('div', 'card-slot');
    const node = cardElement({ id: card.id, up: 0 }, {
      onClick: () => cb.onPick(card),
    });
    slot.appendChild(node);
    grid.appendChild(slot);
  }
  container.appendChild(grid);
  if (goldLine) {
    const line = el('div', 'reward-sub');
    line.innerHTML = goldLine;
    container.appendChild(line);
  }
  actionRow(container, [['Skip — take 25 gold instead', '', cb.onSkip]]);
}

export function shopScreen(container, run, stock, cb) {
  container.innerHTML = '';
  heading(container, '◉ THE NIGHT SHOP',
    `You carry ${run.gold} gold. Cards join your deck at once; `
    + 'the relic shelf is first come, first served.');
  const grid = el('div', 'card-grid draft-row');
  for (const item of stock) {
    const slot = el('div', 'card-slot');
    if (item.kind === 'card') {
      const node = cardElement({ id: item.card.id, up: 0 }, {
        extraClass: item.sold || run.gold < item.price ? 'unaffordable' : '',
        onClick: () => cb.onBuy(item),
      });
      slot.appendChild(node);
      slot.appendChild(el('div', 'card-price',
        item.sold ? 'SOLD' : `◉ ${item.price} gold`));
    } else {
      const relic = RELIC_BY_ID[item.relicId];
      const panel = el('div', 'event-panel');
      panel.style.width = '252px';
      panel.style.marginTop = '0';
      panel.appendChild(el('div', 'event-glyph', relic.glyph));
      panel.appendChild(el('h2', '', relic.name));
      panel.appendChild(el('p', '', relic.text));
      const buy = el('button', 'menu-btn primary',
        item.sold ? 'SOLD' : `Buy — ◉ ${item.price}`);
      buy.disabled = item.sold || run.gold < item.price;
      buy.addEventListener('click', () => cb.onBuy(item));
      panel.appendChild(buy);
      slot.appendChild(panel);
    }
    grid.appendChild(slot);
  }
  container.appendChild(grid);
  actionRow(container, [
    [`✚ Heal 16 — ◉ ${cb.healPrice}`, '', cb.onHeal],
    ['▶ Leave the shop', 'primary', cb.onLeave],
  ]);
}

export function eventScreen(container, event, result, cb) {
  container.innerHTML = '';
  const panel = el('div', 'event-panel');
  panel.appendChild(el('div', 'event-glyph', event.glyph));
  panel.appendChild(el('h2', '', event.name));
  panel.appendChild(el('p', '', event.text));
  if (result === null) {
    const choices = el('div', 'event-choices');
    event.choices.forEach((choice, i) => {
      const btn = el('button', 'event-choice', choice.label);
      if (cb.canAfford && !cb.canAfford(choice)) btn.disabled = true;
      btn.addEventListener('click', () => cb.onChoice(i));
      choices.appendChild(btn);
    });
    panel.appendChild(choices);
  } else {
    panel.appendChild(el('div', 'event-result', result));
    const row = el('div', 'screen-actions');
    const btn = el('button', 'menu-btn primary', '▶ Continue the climb');
    btn.addEventListener('click', cb.onContinue);
    row.appendChild(btn);
    panel.appendChild(row);
  }
  container.appendChild(panel);
}

export function restScreen(container, run, cb) {
  container.innerHTML = '';
  const panel = el('div', 'event-panel');
  panel.appendChild(el('div', 'event-glyph', '✚'));
  panel.appendChild(el('h2', '', 'A Quiet Landing'));
  panel.appendChild(el('p', '',
    `No foe, no hex, no ledger — just a fire and time to think. `
    + `You are at ${run.hp}/${run.maxHp} life with ${run.deck.length} cards.`));
  const choices = el('div', 'event-choices');
  const options = [
    ['Rest — heal 30% of your life', cb.onRest],
    ['Sharpen — upgrade a random card (+3 to its numbers)', cb.onSharpen],
    ['Study — add a random card to your deck', cb.onStudy],
  ];
  for (const [label, fn] of options) {
    const btn = el('button', 'event-choice', label);
    btn.addEventListener('click', fn);
    choices.appendChild(btn);
  }
  panel.appendChild(choices);
  container.appendChild(panel);
}

export function endScreen(container, { won, title, sub, stats }, cb) {
  container.innerHTML = '';
  container.appendChild(el('div', `end-glyph ${won ? 'win' : 'loss'}`, won ? '⚖' : '☠'));
  container.appendChild(el('div', `end-banner ${won ? 'win' : 'loss'}`, title));
  const subEl = el('div', 'reward-sub');
  subEl.innerHTML = sub;
  container.appendChild(subEl);
  const row = el('div', 'end-stats');
  for (const [num, label] of stats) {
    const stat = el('div', 'end-stat');
    stat.appendChild(el('div', 'num', String(num)));
    stat.appendChild(el('div', 'lbl', label));
    row.appendChild(stat);
  }
  container.appendChild(row);
  actionRow(container, [
    ['▶ Play again', 'primary', cb.onAgain],
    ['☰ Title screen', '', cb.onTitle],
  ]);
}

export function codexScreen(container, save, cb) {
  container.innerHTML = '';
  heading(container, '▤ THE CODEX — 72 CARDS',
    `Four suits, told apart by colour and shape: ▲ Ember burns, ● Tide flows, `
    + `◆ Thorn poisons, ✦ Star combos. Discovered so far: ${save.seenCards.length}/72.`);
  const grid = el('div', 'codex-grid');
  for (const card of CARDS) {
    const seen = save.seenCards.includes(card.id);
    grid.appendChild(cardElement({ id: card.id, up: 0 }, {
      extraClass: seen ? '' : 'unseen',
    }));
  }
  container.appendChild(grid);
  actionRow(container, [['← Back', 'primary', cb.onBack]]);
}

export function helpScreen(container, cb) {
  container.innerHTML = '';
  heading(container, 'HOW TO PLAY', 'Five minutes to learn, a whole ladder to master.');
  const panel = el('div', 'help-panel');
  panel.innerHTML = `
    <h3>THE DUEL</h3>
    <p>You and the foe take turns. On your turn you have <b>3 energy</b> and a
    hand of <b>5 cards</b>. Click a card (or press <kbd>1</kbd>–<kbd>9</kbd>) to play it;
    press <kbd>Space</kbd> or the gold button to end your turn. Reduce the foe to
    <b>0 life</b> before it does the same to you.</p>
    <h3>READ THE INTENT</h3>
    <p>The bubble above the foe is its <b>next move, face up</b> — attack, guard,
    hex or a charging heavy blow. That is the whole game: if 18 damage is
    coming, Guard is worth more than one more attack. Foes bend their
    patterns when hurt, when you turtle, or when you are nearly dead.</p>
    <h3>RESONANCE</h3>
    <p>Play <b>3 cards of one suit</b> in a single turn to trigger its bonus:
    ▲ Ember kindles +3 Burn · ● Tide draws 2 · ◆ Thorn blooms +8 Guard and
    +2 Venom · ✦ Star aligns +1 energy and +1 Strength. Draft toward a suit
    and Resonance becomes your engine.</p>
    <h3>THE LADDER</h3>
    <p>Twelve rungs: duels, shops, shrines, strange doors, and
    <b>THE AUDITOR</b> at the top. After every win, draft 1 of 3 cards.
    Relics bend the rules for the whole run. Death ends the run — the
    lifetime ledger on the title screen remembers.</p>
    <h3>KEYWORDS</h3>`;
  const table = el('table', 'keyword-table');
  for (const [word, def] of KEYWORD_HELP) {
    const tr = el('tr');
    tr.appendChild(el('td', '', word));
    tr.appendChild(el('td', '', def));
    table.appendChild(tr);
  }
  panel.appendChild(table);
  panel.insertAdjacentHTML('beforeend', `
    <h3>KEYS</h3>
    <p><kbd>1</kbd>–<kbd>9</kbd> play a card · <kbd>Space</kbd> end turn ·
    <kbd>D</kbd> view deck · <kbd>H</kbd> help · <kbd>Esc</kbd> back.
    Mouse works for everything.</p>`);
  container.appendChild(panel);
  actionRow(container, [['← Back', 'primary', cb.onBack]]);
}

export function settingsScreen(container, settings, cb) {
  container.innerHTML = '';
  heading(container, '⚙ SETTINGS', 'Kept in your browser, applied at once.');
  const rows = [
    ['sound', 'Sound', 'Synthesized card slides, hits and chimes (WebAudio).'],
    ['fast', 'Fast animations', 'Shorter card flights for veteran duelists.'],
    ['shake', 'Screen shake', 'The table trembles on heavy hits.'],
    ['advice', 'Intent advice', 'A hint line under the foe intent bubble.'],
  ];
  for (const [key, label, small] of rows) {
    const row = el('div', 'setting-row');
    const text = el('div', 'setting-text');
    text.appendChild(el('span', '', label));
    text.appendChild(el('small', '', small));
    row.appendChild(text);
    const btn = el('button', `toggle-btn${settings[key] ? ' on' : ''}`,
      settings[key] ? 'ON' : 'OFF');
    btn.addEventListener('click', () => cb.onToggle(key));
    row.appendChild(btn);
    container.appendChild(row);
  }
  actionRow(container, [['← Back', 'primary', cb.onBack]]);
}

export function deckScreen(container, deck, title, cb) {
  container.innerHTML = '';
  heading(container, title, `${deck.length} cards. Sharpened cards carry a ✦+ and bigger numbers.`);
  const list = el('div', 'deck-list');
  const sorted = deck.slice().sort((a, b) => {
    const ca = cardOf(a); const cb2 = cardOf(b);
    return ca.suit.localeCompare(cb2.suit) || ca.cost - cb2.cost
      || ca.name.localeCompare(cb2.name);
  });
  for (const entry of sorted) {
    const card = cardOf(entry);
    const row = el('div', 'deck-row');
    row.appendChild(el('span', 'cost-dot', String(card.cost)));
    row.appendChild(el('span', 'deck-card-name',
      `${SUITS[card.suit].shape} ${card.name}${entry.up ? ' +' : ''}`));
    row.appendChild(el('span', 'deck-card-text', cardText(card)));
    list.appendChild(row);
  }
  container.appendChild(list);
  actionRow(container, [['← Back', 'primary', cb.onBack]]);
}
