// ai.js — the foe's readable brain. Every foe follows a learnable intent
// pattern, telegraphs its next move, and bends the pattern when the duel
// state demands it: low-health foes guard, greedy foes buff when you hide
// behind Guard, and a Frozen foe loses its attack. Readable = counterable.

export function parseIntent(raw) {
  if (raw === 'charge') return { kind: 'charge', label: 'Charging…', icon: '◉' };
  const [kind, arg] = raw.split(':');
  if (kind === 'atk') return { kind, n: +arg, label: `Attack ${arg}`, icon: '⚔' };
  if (kind === 'big') return { kind, n: +arg, label: `HEAVY ${arg}`, icon: '☠' };
  if (kind === 'guard') return { kind, n: +arg, label: `Guard +${arg}`, icon: '⬡' };
  if (kind === 'buff') return { kind, n: parseInt(arg, 10), label: `Strength ${arg}`, icon: '↑' };
  if (kind === 'drain') return { kind, n: +arg, label: `Drain ${arg}`, icon: '♥' };
  if (kind === 'multi') {
    const [hits, each] = arg.split('x').map(Number);
    return { kind, hits, n: each, label: `${hits}×${each}`, icon: '✦' };
  }
  if (kind === 'hex') {
    const m = arg.match(/^([a-z]+)(\d+)$/);
    const names = { weak: 'Weak', vuln: 'Vulnerable', burn: 'Burn', chill: 'Chill', venom: 'Venom' };
    return { kind, status: m[1], n: +m[2], label: `${names[m[1]] || m[1]} ${m[2]}`, icon: '☣' };
  }
  return { kind: 'atk', n: 5, label: 'Attack 5', icon: '⚔' };
}

// Choose the intent the foe will show (and then perform) this turn.
// state: the duel state from engine.js; rng for small humanising jitter.
export function chooseIntent(state, rng) {
  const foe = state.foe;
  const pattern = foe.def.pattern;
  let raw = pattern[foe.patternIdx % pattern.length];
  foe.patternIdx += 1;

  // A charging foe always follows through with the heavy blow next.
  if (foe.charging) {
    foe.charging = false;
    const big = pattern.find((p) => p.startsWith('big:')) || 'big:20';
    return parseIntent(big);
  }
  if (raw === 'charge') foe.charging = true;

  // Survival instinct: badly hurt foes sometimes guard instead of swinging.
  const hpFrac = foe.hp / foe.maxHp;
  if (hpFrac < 0.3 && raw.startsWith('atk:') && rng.chance(0.45)) {
    return parseIntent(`guard:${8 + foe.tier * 3}`);
  }
  // Punish a turtle: if the player ended last turn behind a wall of Guard,
  // a buffing foe takes the free turn to grow.
  if (state.player.block >= 16 && rng.chance(0.5) && foe.strength < 4) {
    return parseIntent('buff:+2');
  }
  // Finish them: a foe that can see lethal takes the biggest swing it has.
  if (state.player.hp <= 12 && raw.startsWith('guard:') && rng.chance(0.6)) {
    return parseIntent(`atk:${8 + foe.tier * 3}`);
  }
  return parseIntent(raw);
}

// The damage a shown intent will actually do, after Chill/Weak/Strength —
// the number the player plans around, printed on the intent bubble.
export function intentDamage(state, intent) {
  if (!intent) return 0;
  const foe = state.foe;
  const adjust = (base) => {
    let dmg = base + foe.strength;
    dmg -= foe.status.chill || 0;
    if (foe.status.weak > 0) dmg = Math.floor(dmg * 0.75);
    return Math.max(0, dmg);
  };
  if (intent.kind === 'atk' || intent.kind === 'big' || intent.kind === 'drain') {
    return adjust(intent.n);
  }
  if (intent.kind === 'multi') return adjust(intent.n) * intent.hits;
  return 0;
}

export function intentAdvice(state, intent) {
  const dmg = intentDamage(state, intent);
  if (intent.kind === 'charge') return 'It is winding up. Guard hard or finish it now.';
  if (dmg >= state.player.hp + state.player.block) return 'That is lethal. Guard, heal, or kill it first.';
  if (dmg > state.player.block && dmg >= 14) return 'Heavy hit incoming — Guard is worth more than damage now.';
  if (intent.kind === 'guard') return 'It is turtling. Pierce and Burn ignore Guard.';
  if (intent.kind === 'buff') return 'It is growing stronger. End this duel soon.';
  if (intent.kind === 'hex') return 'A hex is coming. Cleanse or race it.';
  if (intent.kind === 'drain') return 'It heals from your wounds. Guard denies the feast.';
  return 'A manageable turn. Spend energy on your plan.';
}
