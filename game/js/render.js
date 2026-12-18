// render.js — turns engine state into DOM: card faces, HP bars, status
// chips, the foe's face-down hand, energy orbs and the combat log.

import { SUITS, RARITY, cardText } from './data-cards.js';
import { cardOf, effectiveFx } from './engine.js';

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// One card face. entry = {id, up}; opts: {keyHint, onClick, extraClass}
export function cardElement(entry, opts = {}) {
  const card = cardOf(entry);
  const suit = SUITS[card.suit];
  const node = el('div', `card suit-${card.suit} ${opts.extraClass || ''}`);
  node.dataset.cardId = card.id;
  node.title = `${card.name} — ${cardText(card)}`;

  const cost = el('div', 'card-cost', String(card.cost));
  const gem = el('div', 'card-rarity');
  gem.style.background = RARITY[card.rarity].gem;
  gem.title = RARITY[card.rarity].label;

  const inner = el('div', 'card-inner');
  inner.appendChild(el('div', 'card-name', card.name + (entry.up ? ' +' : '')));

  const art = el('div', 'card-art', suit.shape);
  inner.appendChild(art);

  const typeRow = el('div', 'card-type-row');
  typeRow.appendChild(el('span', '', `${suit.name} ${card.type}`));
  typeRow.appendChild(el('span', 'suit-shape', suit.shape));
  inner.appendChild(typeRow);

  // Rules text reflects sharpening: rebuild from the effective fx.
  const shown = entry.up ? { ...card, fx: effectiveFx(entry) } : card;
  inner.appendChild(el('div', 'card-text', cardText(shown)));

  if (card.kw) {
    const kwRow = el('div', 'card-keywords');
    for (const kw of card.kw.split(' ')) kwRow.appendChild(el('span', 'kw-chip', kw));
    inner.appendChild(kwRow);
  }
  inner.appendChild(el('div', 'card-flavour', card.flavour));

  node.append(cost, gem, inner);
  if (entry.up) node.appendChild(el('div', 'up-badge', '✦+'));
  if (opts.keyHint) node.appendChild(el('div', 'key-hint', opts.keyHint));
  if (opts.onClick) node.addEventListener('click', opts.onClick);
  if (opts.onHover) node.addEventListener('mouseenter', opts.onHover);
  return node;
}

const STATUS_META = [
  ['burn', '▲ Burn', 'status-burn'],
  ['chill', '❄ Chill', 'status-chill'],
  ['venom', '☠ Venom', 'status-venom'],
  ['weak', '▽ Weak', 'status-weak'],
  ['vuln', '◎ Vulnerable', 'status-vuln'],
];

export function statusChips(status, strength = 0, dexterity = 0) {
  const row = el('div', 'status-row');
  for (const [key, label, cls] of STATUS_META) {
    if (status[key] > 0) row.appendChild(el('span', `status-chip ${cls}`, `${label} ${status[key]}`));
  }
  if (strength > 0) row.appendChild(el('span', 'status-chip status-buff', `↑ Strength ${strength}`));
  if (strength < 0) row.appendChild(el('span', 'status-chip status-weak', `↓ Strength ${strength}`));
  if (dexterity > 0) row.appendChild(el('span', 'status-chip status-buff', `⬡ Dexterity ${dexterity}`));
  return row;
}

export function setHpBar(fillEl, textEl, hp, maxHp) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  fillEl.style.width = `${pct}%`;
  textEl.textContent = `${hp} / ${maxHp} LIFE`;
}

export function setGuardBadge(badgeEl, block) {
  badgeEl.textContent = `⬡ ${block}`;
  badgeEl.classList.toggle('zero', block <= 0);
  badgeEl.title = block > 0 ? `${block} Guard blocks the next damage` : 'No Guard';
}

export function renderFoeHand(container, count) {
  container.innerHTML = '';
  const mid = (count - 1) / 2;
  for (let i = 0; i < count; i++) {
    const back = el('div', 'foe-card-back', '⚖');
    back.style.transform = `rotate(${(i - mid) * 7}deg) translateY(${Math.abs(i - mid) * 3}px)`;
    back.title = "The foe's hand — its next card is the intent above";
    container.appendChild(back);
  }
}

export function renderEnergy(container, energy, maxEnergy) {
  container.innerHTML = '';
  const total = Math.max(maxEnergy, energy);
  for (let i = 0; i < total; i++) {
    const orb = el('div', `energy-orb${i < energy ? '' : ' spent'}`, '✦');
    container.appendChild(orb);
  }
}

export function renderLog(container, lines) {
  container.innerHTML = '';
  const tail = lines.slice(-7);
  tail.forEach((line, i) => {
    const div = el('div', i === tail.length - 1 ? 'latest' : '', line);
    container.appendChild(div);
  });
}

export function renderRelics(container, relics, relicById) {
  container.innerHTML = '';
  if (relics.length === 0) {
    container.appendChild(el('div', 'relic-empty', 'No relics yet. Win duels, open doors.'));
    return;
  }
  for (const id of relics) {
    const relic = relicById[id];
    if (!relic) continue;
    const row = el('div', 'relic-row');
    row.title = relic.text;
    row.appendChild(el('span', 'relic-glyph', relic.glyph));
    row.appendChild(el('span', '', relic.name));
    container.appendChild(row);
  }
}

// Fan geometry for a hand of n cards: rotation and lift per index.
export function fanTransform(i, n) {
  const mid = (n - 1) / 2;
  const offset = i - mid;
  return {
    rot: offset * Math.min(5.5, 26 / Math.max(1, n)),
    y: Math.abs(offset) * Math.abs(offset) * 2.4,
    z: i + 1,
  };
}
