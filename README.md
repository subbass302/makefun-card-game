[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/subbass302/makefun-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/subbass302/makefun-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

# LANTERN TIDE — a three-lane card duel

A complete card game for the make.fun contest "Make the best card
game". You sit across a drowned-court table from three Keepers —
**Wren the Netkeeper**, **Sister Bramble**, and **the Drowned King** —
and duel them one after another with a deck that grows as you win.

**The hook is geometry.** The table has three lanes — Reef, Grove,
Cinder — and one creature per lane per side. A creature fights the
creature across its lane, or the hero beyond when that lane stands
empty. So every card asks *where*, not just *whether*: a **Guard**
walls the hero off until it falls, **Leap** jumps the blocker,
**Thorn** bites its attacker, **Swift** strikes the turn it lands.
Ink (mana) grows by one each round, so cheap scouts open the duel and
7/7 Tidal Giants close it.

## How to play

1. **Your turn:** Ink refills and grows. Click a card in your hand
   (green outline = playable), then click a lane to play a creature,
   or a target for a spell. Keys 1–7 pick a card, A/S/D pick a lane.
2. **Attack:** click a READY creature, then the enemy across its
   lane — or the Keeper, when the lane is open and no Guard stands.
   Creatures deal their Power to each other at once; Guard is health.
3. **End turn** (button or Enter) and the Keeper plays: she removes
   real threats, fills open lanes, takes good trades, counts lethal.
   Each Keeper bends a rule — Wren's nets thicken her first creature,
   Bramble's whole board grows Thorn, the King draws deep.
4. **Win a duel** to mend 8 life and draft 1 of 3 cards into your
   deck. Win all three and the lantern is lit; fall once and the run
   ends. An empty deck bites back with escalating fatigue.

26 original cards across four suits — Tide ≈, Thorn ✿, Cinder ▲,
Lantern ✦ — told apart by colour, glyph and painted art: Lantern
Eels that draw, Root Wardens that wall, Cinder Rocs that leap and
strike, Firestorms that clear a board. Fully playable by mouse,
keyboard or touch; zero external requests; works offline. All art is
drawn and all sound synthesized in code — no asset files.

## Repo layout

- `main.ts` — contest hand-in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` via the vendored
  `buildDossier`.
- `serve.ts` — tiny static server for local play (`node serve.ts`).
- `game/index.html` — page shell around the 1280×720 canvas.
- `game/src/logic.js` — pure duel rules (no DOM): the 26-card pool,
  three Keepers and their traits, lanes, Ink, keywords, spells,
  drafting, fatigue, the Keeper AI (removal, trades, lethal), and a
  greedy autopilot. The same module drives the browser game, the
  screenshot staging, and the Node test suite.
- `game/src/render.js` — canvas rendering for every screen (title,
  duel table with both hands, draft, victory, defeat, help) and the
  click hitboxes for each frame.
- `game/src/game.js` — input (mouse/touch/keyboard), screen flow,
  synthesized sound, main loop.
- `game/src/shots.js` — screenshot scenes, staged by autopilot play.
- `game/src/main.js` — boot (play or shot mode).
- `game/src/style.css` — page chrome.
- `screenshots/` — four real renders: a mid-duel cover against Sister
  Bramble, the title, victory, and defeat.
- `shots.json` — the screenshot scene table.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Verification

- Logic tests (Node): seeded full-run autopilot duels all terminate,
  Guard/Leap/Swift/Thorn geometry, Ink growth, spell targeting,
  draft-and-advance, fatigue, Keeper lethal, determinism.
- Headless Chrome: zero console errors, zero non-localhost requests,
  title → duel → play card → attack → end turn via real hitboxes and
  keys, help overlay, mobile viewport with no horizontal overflow.
- Packaging: `main.ts` run twice produces byte-identical output;
  screenshots are 1280×720 JPEGs under 256 KiB; dossier within caps.
