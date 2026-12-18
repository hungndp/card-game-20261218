// data-foes.js — 12 foes with readable intent patterns, 18 relics,
// 8 roadside events, and the three modes of Ashen Tide Ledger.
// A foe's pattern is a loop of intents the player can learn and counter:
//   atk:N hit for N · big:N heavy telegraphed hit · guard:N gain Guard
//   buff:+N gain Strength · hex:weakN/vulnN/burnN debuff the player
//   drain:N hit and heal · multi:NxM several small hits · charge then big

export const FOES = [
  { id: 'gutter-imp', name: 'Gutter Imp', archetype: 'Trickster', hp: 38, tier: 1, glyph: '♠',
    color: '#ff8a5c', line: 'It fights like it owes you money.',
    pattern: ['atk:6', 'atk:8', 'guard:8', 'atk:7'] },
  { id: 'drowned-squire', name: 'Drowned Squire', archetype: 'Bruiser', hp: 46, tier: 1, glyph: '♣',
    color: '#5cc8ff', line: 'Still polishing a sword of riverweed.',
    pattern: ['atk:9', 'guard:10', 'atk:11', 'atk:7'] },
  { id: 'briar-hound', name: 'Briar Hound', archetype: 'Venom', hp: 42, tier: 1, glyph: '◆',
    color: '#7de08a', line: 'Every bite plants something.',
    pattern: ['atk:5', 'hex:venom2', 'atk:8', 'multi:2x4'] },
  { id: 'candle-witch', name: 'Candle Witch', archetype: 'Hexer', hp: 44, tier: 1, glyph: '▲',
    color: '#ffb347', line: 'She reads fortunes in your burn scars.',
    pattern: ['hex:burn2', 'atk:7', 'guard:9', 'hex:weak2'] },
  { id: 'ledger-golem', name: 'Ledger Golem', archetype: 'Wall', hp: 68, tier: 2, glyph: '■',
    color: '#c9b18a', line: 'It is made of unpaid invoices. All of them.',
    pattern: ['guard:14', 'atk:12', 'buff:+2', 'big:18'] },
  { id: 'tide-serpent', name: 'Tide Serpent', archetype: 'Chill', hp: 62, tier: 2, glyph: '●',
    color: '#3db8ff', line: 'The harbour bell rings when it dreams.',
    pattern: ['atk:10', 'hex:chill2', 'multi:3x4', 'guard:12'] },
  { id: 'thorn-matron', name: 'Thorn Matron', archetype: 'Venom', hp: 66, tier: 2, glyph: '❀',
    color: '#57d977', line: 'She tends the garden. You are compost.',
    pattern: ['hex:venom3', 'atk:11', 'guard:12', 'drain:9'] },
  { id: 'star-thief', name: 'Star Thief', archetype: 'Trickster', hp: 58, tier: 2, glyph: '✦',
    color: '#c99aff', line: 'He stole a constellation and pawned half.',
    pattern: ['multi:3x3', 'hex:vuln2', 'atk:13', 'guard:10'] },
  { id: 'ash-knight', name: 'Ash Knight', archetype: 'Bruiser', hp: 84, tier: 3, glyph: '♞',
    color: '#ff6a3d', line: 'His oath outlived his kingdom by centuries.',
    pattern: ['atk:14', 'guard:14', 'charge', 'big:24'] },
  { id: 'frost-oracle', name: 'Frost Oracle', archetype: 'Hexer', hp: 78, tier: 3, glyph: '❄',
    color: '#9fe8ff', line: 'She has seen your defeat. Twice.',
    pattern: ['hex:weak2', 'atk:12', 'hex:chill3', 'big:20'] },
  { id: 'garden-devourer', name: 'Garden Devourer', archetype: 'Drain', hp: 96, tier: 3, glyph: '✿',
    color: '#3fae5a', line: 'The hedge maze grew teeth last spring.',
    pattern: ['drain:12', 'atk:15', 'guard:16', 'multi:2x8'] },
  { id: 'the-auditor', name: 'THE AUDITOR', archetype: 'Final Boss', hp: 130, tier: 4, glyph: '⚖',
    color: '#ffd257', line: 'Every card you played is on the record.',
    pattern: ['atk:15', 'hex:vuln2', 'guard:18', 'charge', 'big:30', 'drain:14'] },
];

export const FOE_BY_ID = Object.fromEntries(FOES.map((f) => [f.id, f]));

// Relics: passive run-long upgrades. hook names the moment the engine
// checks them; value is the size of the effect.
export const RELICS = [
  { id: 'ember-charm', name: 'Ember Charm', glyph: '▲', hook: 'duelStart', value: 3,
    text: 'At duel start, apply 3 Burn to the foe.' },
  { id: 'tide-pearl', name: 'Tide Pearl', glyph: '●', hook: 'turnStart', value: 1,
    text: 'Every third turn, draw 1 extra card.' },
  { id: 'thorn-seed', name: 'Thorn Seed', glyph: '◆', hook: 'duelStart', value: 4,
    text: 'At duel start, gain 4 Guard that does not fade on turn one.' },
  { id: 'star-lens', name: 'Star Lens', glyph: '✦', hook: 'resonance', value: 1,
    text: 'Resonance also grants +1 energy.' },
  { id: 'iron-ledger', name: 'Iron Ledger', glyph: '▣', hook: 'maxHp', value: 10,
    text: '+10 maximum life, and heal 10 now.' },
  { id: 'gilded-coin', name: 'Gilded Coin', glyph: '◉', hook: 'gold', value: 15,
    text: 'Win 15 extra gold after every duel.' },
  { id: 'vampire-ink', name: 'Vampire Ink', glyph: '✒', hook: 'kill', value: 6,
    text: 'Heal 6 whenever you win a duel.' },
  { id: 'glass-dagger', name: 'Glass Dagger', glyph: '†', hook: 'firstAttack', value: 4,
    text: 'Your first Attack each duel deals +4 damage.' },
  { id: 'wool-cloak', name: 'Wool Cloak', glyph: '☁', hook: 'damageTaken', value: 1,
    text: 'Take 1 less damage from every hit.' },
  { id: 'hourglass', name: 'Cracked Hourglass', glyph: '⧗', hook: 'turnStart', value: 1,
    text: 'On turn one of each duel, gain +1 energy.' },
  { id: 'bone-dice', name: 'Bone Dice', glyph: '⚄', hook: 'duelStart', value: 1,
    text: 'At duel start, gain 1 Strength or 1 Dexterity at random.' },
  { id: 'saint-candle', name: "Saint's Candle", glyph: '♨', hook: 'lowHp', value: 8,
    text: 'Once per duel, when you fall below 15 life, heal 8.' },
  { id: 'merchant-seal', name: 'Merchant Seal', glyph: '⚜', hook: 'shop', value: 25,
    text: 'Shop prices are 25% lower.' },
  { id: 'echo-bell', name: 'Echo Bell', glyph: '♪', hook: 'resonance', value: 2,
    text: 'Resonance bonuses are stronger: +2 to their numbers.' },
  { id: 'frost-heart', name: 'Frost Heart', glyph: '❄', hook: 'duelStart', value: 2,
    text: 'At duel start, apply 2 Chill to the foe.' },
  { id: 'venom-vial', name: 'Venom Vial', glyph: '⚗', hook: 'duelStart', value: 2,
    text: 'At duel start, apply 2 Venom to the foe.' },
  { id: 'war-banner', name: 'War Banner', glyph: '⚑', hook: 'duelStart', value: 1,
    text: 'At duel start, gain 1 Strength.' },
  { id: 'aegis-shard', name: 'Aegis Shard', glyph: '⬡', hook: 'duelStart', value: 1,
    text: 'At duel start, gain 1 Dexterity.' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// Roadside events on the ladder map: a choice, a cost, a consequence.
export const EVENTS = [
  { id: 'shrine', name: 'Shrine of Small Mercies', glyph: '✚',
    text: 'A roadside shrine hums with old kindness.',
    choices: [
      { label: 'Pray (heal 14)', effect: 'heal:14' },
      { label: 'Leave an offering (pay 30 gold, gain a relic)', effect: 'payRelic:30' },
      { label: 'Walk on', effect: 'none' },
    ] },
  { id: 'gambler', name: 'The Polite Gambler', glyph: '⚄',
    text: '"One coin. Double or nothing. I insist on manners."',
    choices: [
      { label: 'Bet 40 gold (50%: win 90)', effect: 'bet:40:90' },
      { label: 'Decline politely', effect: 'none' },
    ] },
  { id: 'forge', name: 'Wandering Forge', glyph: '⚒',
    text: 'The smith will sharpen one card in your deck, permanently.',
    choices: [
      { label: 'Sharpen a card (+3 to its numbers)', effect: 'upgrade' },
      { label: 'Melt a card down (remove it, gain 35 gold)', effect: 'thin:35' },
      { label: 'Walk on', effect: 'none' },
    ] },
  { id: 'library', name: 'Drowned Library', glyph: '▤',
    text: 'Books float in black water, still readable, still arguing.',
    choices: [
      { label: 'Study (add a random rare card)', effect: 'rareCard' },
      { label: 'Rest among the shelves (heal 10)', effect: 'heal:10' },
      { label: 'Walk on', effect: 'none' },
    ] },
  { id: 'duelist', name: 'Retired Duelist', glyph: '♞',
    text: '"One lesson, kid. It will hurt exactly once."',
    choices: [
      { label: 'Train (lose 6 life, gain a relic)', effect: 'painRelic:6' },
      { label: 'Share a meal (heal 8)', effect: 'heal:8' },
      { label: 'Walk on', effect: 'none' },
    ] },
  { id: 'market', name: 'Night Market', glyph: '◉',
    text: 'Lanterns, whispers, and prices that move when watched.',
    choices: [
      { label: 'Buy a mystery card (45 gold)', effect: 'buyCard:45' },
      { label: 'Sell a memory (gain 50 gold, lose 4 max life)', effect: 'sellMemory:50:4' },
      { label: 'Walk on', effect: 'none' },
    ] },
  { id: 'storm', name: 'Ash Storm', glyph: '≋',
    text: 'The sky is coming down in grey handfuls.',
    choices: [
      { label: 'Push through (lose 8 life, gain 60 gold)', effect: 'push:8:60' },
      { label: 'Shelter (heal 6)', effect: 'heal:6' },
    ] },
  { id: 'oracle', name: 'The Kind Oracle', glyph: '☾',
    text: '"I see a door. Behind it, either teeth or treasure."',
    choices: [
      { label: 'Open the door (50%: relic, 50%: lose 10 life)', effect: 'door:10' },
      { label: 'Thank her and go', effect: 'none' },
    ] },
];

export const MODES = [
  { id: 'ladder', name: 'The Ledger Ladder', glyph: '☰',
    text: 'Climb 12 rungs: duels, shops, shrines and events, ending at THE AUDITOR. Draft a card after every win, collect relics, build the deck that beats the book.' },
  { id: 'quick', name: 'Quick Duel', glyph: '⚔',
    text: 'One duel, right now, against a foe of your tier. Pick a champion, pick your poison, five minutes of pure card decisions.' },
  { id: 'abyss', name: 'Endless Abyss', glyph: '∞',
    text: 'Foes forever, each stronger than the last. Draft and heal between rounds. How deep does your ledger go before the ink runs out?' },
];

// The ladder: 12 rungs mixing node kinds; the last is always the boss.
export const LADDER = [
  { kind: 'duel', tier: 1 }, { kind: 'duel', tier: 1 }, { kind: 'event' },
  { kind: 'duel', tier: 2 }, { kind: 'shop' }, { kind: 'duel', tier: 2 },
  { kind: 'rest' }, { kind: 'duel', tier: 2 }, { kind: 'event' },
  { kind: 'duel', tier: 3 }, { kind: 'shop' }, { kind: 'boss', tier: 4 },
];
