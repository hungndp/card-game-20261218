# ASHEN TIDE LEDGER — 72 cards · 12 foes · 18 relics · 3 modes

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/hungndp/card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/hungndp/card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A roguelike card duel in the browser. Every foe telegraphs its next move
face-up — read the intent, spend 3 energy across a 5-card hand, chain
three cards of one suit for a Resonance bonus, draft 1 of 3 cards after
every win, and climb a 12-rung ladder to THE AUDITOR, who has read every
card you have ever played.

## What's inside

- **72 cards** across 4 suits told apart by colour *and* shape:
  ▲ Ember (Burn), ● Tide (draw/Chill), ◆ Thorn (Venom/Guard),
  ✦ Star (Echo/Drain combos) — costs, rarities, keyword chips and
  flavour on every face, rules text generated from the same effect
  strings the engine executes.
- **12 foes** with learnable intent patterns (attack / Guard / hex /
  charge-then-heavy / drain / multi-hit) that bend when hurt, when you
  turtle, or when you are nearly dead. The intent bubble shows the
  exact incoming damage after Chill/Weak/Strength.
- **Status engine**: Burn, Chill (5 = Frozen, attack cancelled), Venom,
  Weak, Vulnerable, Guard, Pierce, Echo, Drain, Exhaust, Retain,
  Strength/Dexterity, and suit **Resonance** combos.
- **18 relics**, 8 roadside events, shops, rests, forge upgrades,
  deck-thinning, and a codex of all 72 cards.
- **3 modes**: The Ledger Ladder (12 rungs, draft-and-climb),
  Quick Duel (pick a tier, one duel), Endless Abyss (scaling foes,
  daily seed). **4 champions**, each with a 12-card starter deck
  leaning on one suit and splashing a second.
- **Feel**: cards deal in with a flip, fan and lift on hover, snap
  toward the foe when played; floating damage numbers, particle
  bursts, screen shake, win confetti, and a fully synthesized
  WebAudio soundscape (no audio files). Meta progression, settings
  and lifetime record persist in `localStorage`.
- Keyboard (`1`–`9` play, `Space` end turn, `D` deck, `H` help) and
  mouse. No network requests; every file is under `game/`.

## Run it

```sh
# play: serve game/ with any static server, then open index.html
python3 -m http.server -d game 8080

# hand in: stage game/ + screenshots/ and write dossier.json
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Source is split one job per file under `game/js/` (`data-cards`,
`data-foes`, `engine`, `ai`, `render`, `screens`, `fx`, `audio`,
`save`, `rng`, `main`) with styles in `game/css/`. The engine is pure
and DOM-free, so duels simulate headlessly in Node.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
