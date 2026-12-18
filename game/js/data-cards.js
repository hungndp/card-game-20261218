// data-cards.js — the 72-card pool of Ashen Tide Ledger.
// Four suits, told apart by colour AND shape: Ember (triangle, burn),
// Tide (circle, flow/draw), Thorn (diamond, venom/guard), Star (spark, combo).
// fx is a compact effect string the engine reads token by token:
//   d8 damage · p6 pierce (ignores Guard) · h2x3 two hits of 3 · b7 Guard
//   dr1 draw · e1 energy · heal4 · burn/chill/venom/weak/vuln stacks
//   str/dex permanent this duel · gold · exh exhaust · ret retain · echo
//   drain heal for damage dealt · cleanse remove your debuffs · shatter
//   bonus damage per Chill on the foe · reap bonus per Venom on the foe.

export const SUITS = {
  ember: { name: 'Ember', shape: '▲', color: '#ff6a3d', deep: '#7a2410', glow: '#ffb347',
           motto: 'Burn first, count the ash later.', resonance: 'Kindle: +3 Burn to the foe' },
  tide:  { name: 'Tide',  shape: '●', color: '#3db8ff', deep: '#0d3d63', glow: '#9fe8ff',
           motto: 'Every card returns with the water.', resonance: 'Flow: draw 2 cards' },
  thorn: { name: 'Thorn', shape: '◆', color: '#57d977', deep: '#14532a', glow: '#c2ffb0',
           motto: 'The garden always collects.', resonance: 'Bloom: +8 Guard, +2 Venom' },
  star:  { name: 'Star',  shape: '✦', color: '#c99aff', deep: '#3b1d63', glow: '#ffe9a8',
           motto: 'Fate is a combo you planned.', resonance: 'Align: +1 energy, +1 Strength' },
};

// Row shape: [name, cost, type, rarity, fx, keywords, flavour]
const EMBER = [
  ['Cinder Jab',      1, 'Attack', 'common',   'd6 burn1',        'Kindle',  'A polite introduction.'],
  ['Ashen Lash',      1, 'Attack', 'common',   'd8',              '',        'It remembers every fire.'],
  ['Spark Flurry',    1, 'Attack', 'common',   'h3x2',            'Flurry',  'Three sparks, one argument.'],
  ['Ember Guard',     1, 'Guard',  'common',   'b7 burn1',        'Kindle',  'Warm hands, cold intentions.'],
  ['Coal Heart',      0, 'Skill',  'common',   'e1 exh',          'Surge',   'Burns once, brightly.'],
  ['Kindling',        0, 'Skill',  'common',   'burn3 exh',       'Kindle',  'Everything starts small.'],
  ['Magma Edge',      2, 'Attack', 'common',   'd13',             '',        'The blade is still cooling.'],
  ['Smoke Veil',      1, 'Guard',  'common',   'b5 weak1',        '',        'Hard to hit what coughs.'],
  ['Pyre Sigil',      1, 'Power',  'uncommon', 'str1',            'Power',   'Feed it and it feeds you.'],
  ['Backdraft',       2, 'Attack', 'uncommon', 'd9 burn3',        'Kindle',  'Open the door. Regret it.'],
  ['Cinder Rain',     2, 'Attack', 'uncommon', 'h4x3',            'Flurry',  'Weather, weaponised.'],
  ['Furnace Skin',    2, 'Guard',  'uncommon', 'b11 burn2',       'Kindle',  'Touch and learn.'],
  ['Ignition',        1, 'Skill',  'uncommon', 'e2 dr1 exh',      'Surge',   'One breath, then the roar.'],
  ['Searing Brand',   1, 'Attack', 'uncommon', 'p7 vuln1',        'Pierce',  'Guard cannot unwrite this.'],
  ['Wildfire Waltz',  3, 'Attack', 'rare',     'd16 burn5',       'Kindle',  'Dance with the whole forest.'],
  ['Phoenix Ledger',  3, 'Skill',  'rare',     'heal12 dr2 exh',  '',        'Every debt, repaid in flame.'],
  ['Sunfall',         3, 'Attack', 'rare',     'd24 exh',         '',        'The sky resigns.'],
  ['Heart of the Kiln', 2, 'Power', 'rare',    'str2 burn2',      'Power',   'It beats in hammer-time.'],
];

const TIDE = [
  ['Foam Strike',     1, 'Attack', 'common',   'd6 dr1',          'Flow',    'It arrives, then it returns.'],
  ['Undertow',        1, 'Attack', 'common',   'd7 weak1',        '',        'The sea pulls politely.'],
  ['Shell Guard',     1, 'Guard',  'common',   'b8',              '',        'Home, carried.'],
  ['Drift',           0, 'Skill',  'common',   'dr1',             'Flow',    'Let the current decide.'],
  ['Cold Snap',       1, 'Attack', 'common',   'd5 chill2',       'Chill',   'Winter, delivered early.'],
  ['Tide Pool',       1, 'Guard',  'common',   'b5 heal3',        '',        'Small water, deep rest.'],
  ['Wavecutter',      2, 'Attack', 'common',   'd12',             '',        'It parts more than water.'],
  ['Riptide Step',    1, 'Skill',  'common',   'dr2 exh',         'Flow',    'Gone before the splash.'],
  ['Glacier Mind',    1, 'Power',  'uncommon', 'dex1',            'Power',   'Slow is a kind of armour.'],
  ['Shatter Ice',     2, 'Attack', 'uncommon', 'd7 shatter',      'Shatter', 'Cold things break loudly.'],
  ['Moonlit Current', 2, 'Skill',  'uncommon', 'dr3',             'Flow',    'The moon signs every wave.'],
  ['Deep Pressure',   2, 'Attack', 'uncommon', 'd10 weak2',       '',        'The abyss leans on you.'],
  ['Frozen Mirror',   2, 'Guard',  'uncommon', 'b12 chill2',      'Chill',   'Your reflection looks cold.'],
  ['Harbour Bell',    1, 'Skill',  'uncommon', 'cleanse heal5',   '',        'Safe water sounds like this.'],
  ['Leviathan Wake',  3, 'Attack', 'rare',     'd18 chill3',      'Chill',   'Something vast just passed.'],
  ['Second Tide',     2, 'Skill',  'rare',     'e2 dr2',          'Surge',   'The sea pays twice.'],
  ['Absolute Zero',   3, 'Attack', 'rare',     'd14 chill5 exh',  'Chill',   'Even fire holds its breath.'],
  ['Ocean Ledger',    2, 'Power',  'rare',     'dex1 dr1',        'Power',   'Every wave, accounted for.'],
];

const THORN = [
  ['Thorn Jab',       1, 'Attack', 'common',   'd5 venom2',       'Venom',   'The garden says hello.'],
  ['Briar Wall',      1, 'Guard',  'common',   'b9',              '',        'Please knock. Once.'],
  ['Sap Strike',      1, 'Attack', 'common',   'd7',              '',        'Sticky work.'],
  ['Seedling',        0, 'Skill',  'common',   'venom2 exh',      'Venom',   'Patience, planted.'],
  ['Barkskin',        1, 'Guard',  'common',   'b6 dex1 exh',     '',        'Old trees, thick opinions.'],
  ['Nettle Rain',     1, 'Attack', 'common',   'h2x3 venom1',     'Flurry',  'It stings in stereo.'],
  ['Root Snare',      2, 'Attack', 'common',   'd9 weak2',        '',        'The ground disagrees with you.'],
  ['Moss Poultice',   1, 'Skill',  'common',   'heal6',           '',        'Green, damp, effective.'],
  ['Venom Bloom',     1, 'Power',  'uncommon', 'venom3',          'Power',   'Beautiful. Do not touch.'],
  ['Reaping Vine',    2, 'Attack', 'uncommon', 'd6 reap',         'Reap',    'It harvests what you planted.'],
  ['Ironwood Guard',  2, 'Guard',  'uncommon', 'b14',             '',        'A forest, folded.'],
  ['Spore Cloud',     2, 'Skill',  'uncommon', 'weak2 vuln2',     '',        'Breathe shallowly.'],
  ['Thorn Crown',     2, 'Attack', 'uncommon', 'p10 venom2',      'Pierce',  'Royalty, enforced.'],
  ['Photosynthesis',  1, 'Skill',  'uncommon', 'e1 heal4',        'Surge',   'Sunlight is a currency.'],
  ['Worldroot Slam',  3, 'Attack', 'rare',     'd20 weak2',       '',        'The planet shrugs.'],
  ['Eternal Garden',  3, 'Skill',  'rare',     'heal14 b10 exh',  '',        'Nothing here ever truly ends.'],
  ['Hemlock Kiss',    2, 'Attack', 'rare',     'p8 venom6',       'Pierce',  'Sweet, then final.'],
  ['Heartwood',       2, 'Power',  'rare',     'dex2',            'Power',   'Rings within rings of resolve.'],
];

const STAR = [
  ['Starfall Jab',    1, 'Attack', 'common',   'd7',              '',        'A wish, sharpened.'],
  ['Comet Tail',      1, 'Attack', 'common',   'h2x4',            'Flurry',  'It leaves light behind.'],
  ['Orbit Guard',     1, 'Guard',  'common',   'b7 dr1',          'Flow',    'Gravity does the paperwork.'],
  ['Twinkle',         0, 'Skill',  'common',   'dr1 ret',         'Retain',  'Small light, kept.'],
  ['Gravity Well',    1, 'Attack', 'common',   'd6 vuln1',        '',        'Everything falls toward it.'],
  ['Moon Shard',      1, 'Attack', 'common',   'p6',              'Pierce',  'The moon, in pieces.'],
  ['Constellation',   2, 'Skill',  'common',   'dr2 e1',          'Flow',   'Connect the dots, quickly.'],
  ['Nova Guard',      2, 'Guard',  'common',   'b12',             '',        'A star, standing still.'],
  ['Echo Star',       2, 'Attack', 'uncommon', 'd8 echo',         'Echo',    'It strikes, then remembers.'],
  ['Fate Ledger',     1, 'Power',  'uncommon', 'str1 dr1',        'Power',   'Your name is already written.'],
  ['Void Lash',       2, 'Attack', 'uncommon', 'd11 drain',       'Drain',   'The dark drinks first.'],
  ['Astral Step',     0, 'Skill',  'uncommon', 'e1 dr1 exh',      'Surge',   'Between one blink and next.'],
  ['Nebula Veil',     2, 'Guard',  'uncommon', 'b9 weak2',        '',        'Hard to aim at weather.'],
  ['Supernova Seed',  1, 'Skill',  'uncommon', 'vuln3 exh',       '',        'Plant a small ending.'],
  ['Event Horizon',   3, 'Attack', 'rare',     'd15 drain echo',  'Echo',    'Nothing returns unchanged.'],
  ['Zodiac Wheel',    3, 'Skill',  'rare',     'dr4 e2 exh',      'Flow',    'Every sign, dealt at once.'],
  ['Starforge Blade', 3, 'Attack', 'rare',     'd22',             '',        'Forged where maps end.'],
  ['The Ninth Sign',  2, 'Power',  'rare',     'str1 dex1',       'Power',   'There were only ever eight.'],
];

function expand(suit, rows) {
  return rows.map(([name, cost, type, rarity, fx, kw, flavour], i) => ({
    id: `${suit}-${i + 1}`, name, suit, cost, type, rarity, fx, kw, flavour,
    art: SUITS[suit].shape,
  }));
}

export const CARDS = [
  ...expand('ember', EMBER),
  ...expand('tide', TIDE),
  ...expand('thorn', THORN),
  ...expand('star', STAR),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const RARITY = {
  common:   { label: 'Common',   gem: '#b8c4d4', weight: 62 },
  uncommon: { label: 'Uncommon', gem: '#57d977', weight: 28 },
  rare:     { label: 'Rare',     gem: '#ffd257', weight: 10 },
};

// The four champions: each starts with a 12-card deck leaning on one suit
// and splashing a second, so Resonance combos differ from the first hand.
export const CHAMPIONS = [
  { id: 'kael', name: 'Kael, Ashen Duelist', suit: 'ember', splash: 'star', hp: 72,
    title: 'Burns the ledger, then the lender.',
    deck: ['ember-1','ember-2','ember-3','ember-4','ember-5','ember-7','ember-8','ember-6','star-1','star-3','ember-2','ember-4'] },
  { id: 'mira', name: 'Mira, Tide Reader', suit: 'tide', splash: 'thorn', hp: 68,
    title: 'Reads the water like a confession.',
    deck: ['tide-1','tide-2','tide-3','tide-4','tide-5','tide-7','tide-6','tide-8','thorn-1','thorn-2','tide-1','tide-3'] },
  { id: 'syl', name: 'Syl, Thorn Keeper', suit: 'thorn', splash: 'tide', hp: 76,
    title: 'The garden keeps what it catches.',
    deck: ['thorn-1','thorn-2','thorn-3','thorn-4','thorn-5','thorn-7','thorn-8','thorn-6','tide-1','tide-3','thorn-1','thorn-2'] },
  { id: 'astra', name: 'Astra, Star Cartographer', suit: 'star', splash: 'ember', hp: 66,
    title: 'Maps fate, then edits it.',
    deck: ['star-1','star-2','star-3','star-4','star-5','star-7','star-8','star-6','ember-1','ember-4','star-1','star-3'] },
];

// Human-readable rules text, generated from the fx string so the card face
// can never disagree with what the engine actually does.
export function cardText(card) {
  const parts = [];
  for (const tok of card.fx.split(' ')) {
    const m = tok.match(/^([a-z]+)(\d+)?(?:x(\d+))?$/);
    if (!m) continue;
    const [, key, a, b] = m;
    const n = a ? Number(a) : 0;
    if (key === 'd') parts.push(`Deal ${n} damage.`);
    else if (key === 'p') parts.push(`Pierce ${n}: ignores Guard.`);
    else if (key === 'h') parts.push(`Hit ${n} times for ${b}.`);
    else if (key === 'b') parts.push(`Gain ${n} Guard.`);
    else if (key === 'dr') parts.push(`Draw ${n} card${n > 1 ? 's' : ''}.`);
    else if (key === 'e') parts.push(`Gain ${n} energy.`);
    else if (key === 'heal') parts.push(`Heal ${n}.`);
    else if (key === 'burn') parts.push(`Apply ${n} Burn.`);
    else if (key === 'chill') parts.push(`Apply ${n} Chill.`);
    else if (key === 'venom') parts.push(`Apply ${n} Venom.`);
    else if (key === 'weak') parts.push(`Apply ${n} Weak.`);
    else if (key === 'vuln') parts.push(`Apply ${n} Vulnerable.`);
    else if (key === 'str') parts.push(`Gain ${n} Strength.`);
    else if (key === 'dex') parts.push(`Gain ${n} Dexterity.`);
    else if (key === 'gold') parts.push(`Gain ${n} gold.`);
    else if (key === 'shatter') parts.push('+2 damage per Chill on foe.');
    else if (key === 'reap') parts.push('+2 damage per Venom on foe.');
    else if (key === 'drain') parts.push('Drain: heal for damage dealt.');
    else if (key === 'echo') parts.push('Echo: repeat at half strength.');
    else if (key === 'cleanse') parts.push('Cleanse your debuffs.');
    else if (key === 'ret') parts.push('Retain.');
    else if (key === 'exh') parts.push('Exhaust.');
  }
  return parts.join(' ');
}

export const KEYWORD_HELP = [
  ['Burn', 'At the start of the foe turn, take damage equal to Burn, then Burn drops by 1.'],
  ['Chill', 'Foe attacks deal 1 less per Chill. At 5 Chill the foe is Frozen and skips its attack.'],
  ['Venom', 'At the end of the foe turn, take damage equal to Venom. Venom never fades.'],
  ['Weak', 'Attacks deal 25% less damage while Weak lasts.'],
  ['Vulnerable', 'Takes 50% more damage while Vulnerable lasts.'],
  ['Guard', 'Blocks damage point for point. Guard fades at the start of your turn.'],
  ['Pierce', 'Damage that ignores Guard completely.'],
  ['Echo', 'The card repeats its damage at half strength.'],
  ['Drain', 'Heal for the damage this card deals.'],
  ['Exhaust', 'Removed for the rest of the duel after use.'],
  ['Retain', 'Stays in hand at end of turn instead of being discarded.'],
  ['Resonance', 'Play 3 cards of one suit in a single turn to trigger that suit bonus.'],
  ['Intent', 'The foe shows its next move above its head. Plan around it: that is the game.'],
];
