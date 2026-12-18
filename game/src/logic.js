// LANTERN TIDE — pure duel rules. No DOM in this file: the browser
// game, the screenshot staging and the Node test suite all drive the
// same state machine, so a staged frame is a position the rules can
// really reach and a test failure is a rule failure.
//
// The duel in one breath: three lanes, one creature per lane per side.
// Ink (mana) grows by one each round. A creature fights the creature
// across its lane, or the hero beyond when that lane stands empty.
// Keywords bend the geometry: Swift attacks the turn it lands, Guard
// must be answered before the hero can be touched, Leap jumps a
// blocker, Thorn bites back. Beat three Keepers in a row, drafting a
// card after each win, and the lantern is yours.

export const LANES = [
  { id: 'reef', name: 'REEF', hue: '#2e7fb8' },
  { id: 'grove', name: 'GROVE', hue: '#4d9a51' },
  { id: 'cinder', name: 'CINDER', hue: '#c85a32' },
];

export const SUITS = {
  tide: { name: 'Tide', color: '#2e7fb8', dark: '#174a6e', glyph: '≈' },
  thorn: { name: 'Thorn', color: '#4d9a51', dark: '#27592e', glyph: '✿' },
  cinder: { name: 'Cinder', color: '#c85a32', dark: '#74301a', glyph: '▲' },
  lantern: { name: 'Lantern', color: '#c9a13b', dark: '#6e5518', glyph: '✦' },
};

// kind: creature | spell. target (spells): creature | any | allFoes | none.
// kw: swift, guard, leap, thorn. onPlay: draw / mend / ping numbers.
export const CARDS = {
  minnow:   { name: 'Minnow Scout', suit: 'tide', cost: 1, kind: 'creature', power: 2, guard: 1, kw: ['swift'], art: 'fish', text: 'Swift. First through the reeds.' },
  squire:   { name: 'Reef Squire', suit: 'tide', cost: 2, kind: 'creature', power: 2, guard: 3, kw: ['guard'], art: 'shell', text: 'Guard. A shell held high.' },
  eel:      { name: 'Lantern Eel', suit: 'tide', cost: 2, kind: 'creature', power: 3, guard: 2, kw: [], art: 'eel', onPlay: { draw: 1 }, text: 'When played, draw a card.' },
  rider:    { name: 'Wave Rider', suit: 'tide', cost: 3, kind: 'creature', power: 4, guard: 3, kw: ['leap'], art: 'wave', text: 'Leap. Jumps the blocker.' },
  oracle:   { name: 'Deep Oracle', suit: 'tide', cost: 4, kind: 'creature', power: 3, guard: 5, kw: [], art: 'eye', onPlay: { draw: 2 }, text: 'When played, draw two cards.' },
  giant:    { name: 'Tidal Giant', suit: 'tide', cost: 6, kind: 'creature', power: 7, guard: 7, kw: [], art: 'giant', text: 'The harbour bell rings once.' },
  riptide:  { name: 'Riptide', suit: 'tide', cost: 2, kind: 'spell', target: 'creature', damage: 3, art: 'wave', text: 'Deal 3 damage to a creature.' },
  second:   { name: 'Second Tide', suit: 'tide', cost: 2, kind: 'spell', target: 'none', draw: 2, art: 'moon', text: 'Draw two cards.' },
  pup:      { name: 'Bramble Pup', suit: 'thorn', cost: 1, kind: 'creature', power: 1, guard: 2, kw: ['thorn'], art: 'pup', text: 'Thorn 1. Bites back.' },
  archer:   { name: 'Grove Archer', suit: 'thorn', cost: 2, kind: 'creature', power: 3, guard: 2, kw: [], art: 'bow', text: 'Counts the rings, then looses.' },
  warden:   { name: 'Root Warden', suit: 'thorn', cost: 3, kind: 'creature', power: 2, guard: 6, kw: ['guard', 'thorn'], art: 'tree', text: 'Guard. Thorn 1.' },
  witch:    { name: 'Thorn Witch', suit: 'thorn', cost: 4, kind: 'creature', power: 4, guard: 4, kw: [], art: 'witch', onPlay: { mend: 3 }, text: 'When played, mend 3 life.' },
  oak:      { name: 'Ancient Oak', suit: 'thorn', cost: 6, kind: 'creature', power: 5, guard: 9, kw: ['guard'], art: 'tree', text: 'Guard. Older than the duel.' },
  snare:    { name: 'Vine Snare', suit: 'thorn', cost: 2, kind: 'spell', target: 'creature', damage: 2, draw: 1, art: 'vine', text: 'Deal 2 damage to a creature. Draw a card.' },
  bloom:    { name: 'Night Bloom', suit: 'thorn', cost: 2, kind: 'spell', target: 'none', mend: 5, draw: 1, art: 'flower', text: 'Mend 5 life. Draw a card.' },
  imp:      { name: 'Ember Imp', suit: 'cinder', cost: 1, kind: 'creature', power: 2, guard: 1, kw: [], art: 'imp', text: 'Warm hands, short temper.' },
  hound:    { name: 'Coal Hound', suit: 'cinder', cost: 2, kind: 'creature', power: 3, guard: 2, kw: ['swift'], art: 'hound', text: 'Swift. Already running.' },
  knight:   { name: 'Ash Knight', suit: 'cinder', cost: 3, kind: 'creature', power: 4, guard: 3, kw: [], art: 'knight', text: 'Sworn to a burnt banner.' },
  brute:    { name: 'Magma Brute', suit: 'cinder', cost: 5, kind: 'creature', power: 6, guard: 5, kw: [], art: 'brute', text: 'The lane itself gets nervous.' },
  roc:      { name: 'Cinder Roc', suit: 'cinder', cost: 5, kind: 'creature', power: 5, guard: 4, kw: ['leap', 'swift'], art: 'bird', text: 'Leap. Swift.' },
  ignite:   { name: 'Ignite', suit: 'cinder', cost: 1, kind: 'spell', target: 'any', damage: 2, art: 'flame', text: 'Deal 2 damage to anything.' },
  firestorm:{ name: 'Firestorm', suit: 'cinder', cost: 4, kind: 'spell', target: 'allFoes', damage: 2, art: 'storm', text: 'Deal 2 damage to every enemy creature.' },
  crane:    { name: 'Paper Crane', suit: 'lantern', cost: 1, kind: 'creature', power: 1, guard: 1, kw: ['leap'], art: 'crane', onPlay: { draw: 1 }, text: 'Leap. When played, draw a card.' },
  keeper:   { name: 'Lantern Keeper', suit: 'lantern', cost: 2, kind: 'creature', power: 2, guard: 3, kw: [], art: 'lantern', onPlay: { mend: 2 }, text: 'When played, mend 2 life.' },
  golem:    { name: 'Stone Golem', suit: 'lantern', cost: 4, kind: 'creature', power: 3, guard: 7, kw: ['guard'], art: 'golem', text: 'Guard. Lit from inside.' },
  duelist:  { name: 'Duelist of Dawn', suit: 'lantern', cost: 3, kind: 'creature', power: 4, guard: 2, kw: ['swift'], art: 'duelist', text: 'Swift. Bows, then strikes.' },
};

export const KEEPERS = [
  {
    name: 'WREN, THE NETKEEPER', short: 'Wren', hp: 16, trait: 'nets',
    traitText: 'Nets: her first creature each turn gains +1 Guard.',
    deck: ['minnow', 'minnow', 'squire', 'squire', 'eel', 'eel', 'archer', 'pup', 'pup',
      'keeper', 'crane', 'rider', 'riptide', 'riptide', 'hound', 'imp', 'second', 'warden'],
    aggression: 0.45, face: 'wren',
  },
  {
    name: 'SISTER BRAMBLE', short: 'Bramble', hp: 20, trait: 'thorns',
    traitText: 'Thorns: her creatures all have Thorn 1.',
    deck: ['pup', 'pup', 'archer', 'archer', 'warden', 'warden', 'witch', 'snare', 'snare',
      'bloom', 'oak', 'hound', 'knight', 'keeper', 'golem', 'ignite', 'eel', 'duelist'],
    aggression: 0.6, face: 'bramble',
  },
  {
    name: 'THE DROWNED KING', short: 'The King', hp: 24, trait: 'deep',
    traitText: 'The Deep: he draws an extra card each turn.',
    deck: ['squire', 'eel', 'rider', 'rider', 'oracle', 'giant', 'riptide', 'second',
      'knight', 'brute', 'roc', 'firestorm', 'ignite', 'golem', 'duelist', 'witch', 'warden', 'crane'],
    aggression: 0.75, face: 'king',
  },
];

export const START_DECK = [
  'minnow', 'imp', 'crane', 'pup', 'squire', 'eel', 'archer', 'hound', 'keeper',
  'rider', 'warden', 'knight', 'duelist', 'riptide', 'ignite', 'snare', 'bloom', 'golem',
];

export const DRAFT_POOL = [
  'oracle', 'giant', 'oak', 'brute', 'roc', 'witch', 'firestorm', 'second',
  'rider', 'warden', 'duelist', 'golem', 'eel', 'hound', 'bloom', 'riptide',
];

// Small deterministic RNG (mulberry32): same seed, same duel.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

let uidCounter = 1;
export function makeCreature(cardId, owner) {
  const def = CARDS[cardId];
  return {
    uid: uidCounter++, cardId, owner,
    power: def.power, guard: def.guard, maxGuard: def.guard,
    kw: def.kw.slice(), ready: def.kw.includes('swift'), justPlayed: true,
  };
}

function freshSide(hp, deckIds, rng) {
  return {
    hp, maxHp: hp, deck: shuffled(deckIds, rng), hand: [],
    board: [null, null, null], ink: 0, maxInk: 0, fatigue: 0,
    playedThisTurn: 0, damageDealt: 0,
  };
}

// A whole run: three Keepers, a deck that grows by drafting.
export function newRun(seed) {
  uidCounter = 1;
  return {
    seed, rng: makeRng(seed), screen: 'title', matchIndex: 0,
    playerDeck: START_DECK.slice(), playerHp: 22, wins: 0,
    score: 0, totalTurns: 0, draftChoices: [], duel: null,
    log: [], lastEvents: [],
  };
}

export function startMatch(run) {
  const keeper = KEEPERS[run.matchIndex];
  const duel = {
    keeper, round: 0, turn: 'player', over: false, winner: null,
    player: freshSide(run.playerHp, run.playerDeck, run.rng),
    foe: freshSide(keeper.hp, keeper.deck, run.rng),
    log: [`${keeper.name} takes the far side of the table.`],
  };
  // Opening hands: four each, and the player's holds a playable card.
  for (let i = 0; i < 4; i++) { drawCard(duel, 'player'); drawCard(duel, 'foe'); }
  let guard = 0;
  while (!duel.player.hand.some((id) => CARDS[id].cost <= 2) && guard++ < 40) {
    duel.player.deck = shuffled(duel.player.deck.concat(duel.player.hand), run.rng);
    duel.player.hand = [];
    for (let i = 0; i < 4; i++) drawCard(duel, 'player');
  }
  run.duel = duel;
  run.screen = 'duel';
  beginTurn(run, 'player');
  return duel;
}

export function drawCard(duel, side) {
  const s = duel[side];
  if (s.deck.length === 0) {
    s.fatigue += 1;
    s.hp -= s.fatigue;
    duel.log.push(`${side === 'player' ? 'Your' : 'Their'} deck is empty — fatigue ${s.fatigue}.`);
    checkOver(duel);
    return null;
  }
  const id = s.deck.pop();
  if (s.hand.length < 7) s.hand.push(id);
  else duel.log.push('A card burns away — hand is full.');
  return id;
}

export function beginTurn(run, side) {
  const duel = run.duel;
  const s = duel[side];
  duel.turn = side;
  if (side === 'player') { duel.round += 1; run.totalTurns += 1; }
  s.maxInk = Math.min(7, s.maxInk + 1);
  s.ink = s.maxInk;
  s.playedThisTurn = 0;
  for (const c of s.board) if (c) { c.ready = true; c.justPlayed = false; }
  drawCard(duel, side);
  if (side === 'foe' && duel.keeper.trait === 'deep' && duel.round > 1) drawCard(duel, 'foe');
}

function checkOver(duel) {
  if (duel.over) return;
  if (duel.foe.hp <= 0) { duel.over = true; duel.winner = 'player'; }
  else if (duel.player.hp <= 0) { duel.over = true; duel.winner = 'foe'; }
}

export function foeOf(side) { return side === 'player' ? 'foe' : 'player'; }

export function hasGuard(duel, side) {
  return duel[side].board.some((c) => c && c.kw.includes('guard'));
}

// Can `side` play hand[index]? Returns a reason string when not.
export function playBlocker(duel, side, handIndex) {
  if (duel.over) return 'The duel is over.';
  if (duel.turn !== side) return 'Not your turn.';
  const id = duel[side].hand[handIndex];
  if (!id) return 'No such card.';
  if (CARDS[id].cost > duel[side].ink) return `Needs ${CARDS[id].cost} Ink.`;
  if (CARDS[id].kind === 'creature' && duel[side].board.every(Boolean)) {
    return 'All three lanes are full.';
  }
  return null;
}

// Play a card. lane is required for creatures; targetLane for targeted
// spells (-1 = the enemy hero, only for target 'any').
export function playCard(run, side, handIndex, lane, targetLane) {
  const duel = run.duel;
  const blocker = playBlocker(duel, side, handIndex);
  if (blocker) return { ok: false, reason: blocker };
  const s = duel[side];
  const foe = duel[foeOf(side)];
  const id = s.hand[handIndex];
  const def = CARDS[id];
  if (def.kind === 'creature' && (lane < 0 || lane > 2 || s.board[lane])) {
    return { ok: false, reason: 'That lane is taken.' };
  }
  if (def.kind === 'spell' && def.target === 'creature'
      && !(foe.board[targetLane] || s.board[targetLane])) {
    return { ok: false, reason: 'Choose a creature.' };
  }
  s.hand.splice(handIndex, 1);
  s.ink -= def.cost;
  s.playedThisTurn += 1;
  const events = [{ type: 'play', side, cardId: id, lane }];
  const who = side === 'player' ? 'You play' : `${duel.keeper.short} plays`;
  duel.log.push(`${who} ${def.name}.`);
  if (def.kind === 'creature') {
    const c = makeCreature(id, side);
    if (side === 'foe' && duel.keeper.trait === 'nets' && s.playedThisTurn === 1) {
      c.guard += 1; c.maxGuard += 1;
      duel.log.push('The net holds: +1 Guard.');
    }
    if (side === 'foe' && duel.keeper.trait === 'thorns' && !c.kw.includes('thorn')) {
      c.kw.push('thorn');
    }
    s.board[lane] = c;
    if (def.onPlay?.draw) for (let i = 0; i < def.onPlay.draw; i++) drawCard(duel, side);
    if (def.onPlay?.mend) mend(duel, side, def.onPlay.mend);
  } else {
    if (def.target === 'creature') {
      const victim = foe.board[targetLane] || s.board[targetLane];
      damageCreature(run, victim, def.damage, events);
    } else if (def.target === 'any') {
      if (targetLane === -1) damageHero(run, side, foeOf(side), def.damage, events);
      else if (foe.board[targetLane]) damageCreature(run, foe.board[targetLane], def.damage, events);
      else return { ok: false, reason: 'Choose a target.' };
    } else if (def.target === 'allFoes') {
      for (const c of foe.board.slice()) if (c) damageCreature(run, c, def.damage, events);
    }
    if (def.draw) for (let i = 0; i < def.draw; i++) drawCard(duel, side);
    if (def.mend) mend(duel, side, def.mend);
  }
  sweepDead(run, events);
  checkOver(duel);
  return { ok: true, events };
}

export function mend(duel, side, amount) {
  const s = duel[side];
  const healed = Math.min(amount, s.maxHp - s.hp);
  s.hp += healed;
  if (healed > 0) duel.log.push(`${side === 'player' ? 'You mend' : 'They mend'} ${healed} life.`);
  return healed;
}

export function damageHero(run, fromSide, toSide, amount, events) {
  const duel = run.duel;
  duel[toSide].hp -= amount;
  duel[fromSide].damageDealt += amount;
  if (fromSide === 'player') run.score += amount * 10;
  events.push({ type: 'heroHit', side: toSide, amount });
  duel.log.push(`${toSide === 'player' ? 'You take' : `${duel.keeper.short} takes`} ${amount}.`);
  checkOver(duel);
}

export function damageCreature(run, creature, amount, events) {
  creature.guard -= amount;
  events.push({ type: 'creatureHit', uid: creature.uid, amount });
}

export function sweepDead(run, events) {
  const duel = run.duel;
  for (const side of ['player', 'foe']) {
    duel[side].board = duel[side].board.map((c) => {
      if (c && c.guard <= 0) {
        duel.log.push(`${CARDS[c.cardId].name} falls.`);
        events.push({ type: 'death', side, cardId: c.cardId });
        if (side === 'foe') run.score += 15;
        return null;
      }
      return c;
    });
  }
}

// Legal attack targets for the creature in `lane`: 'hero' and/or the
// opposing lane index. Guard walls off the hero; Leap jumps a blocker.
export function attackTargets(duel, side, lane) {
  const c = duel[side].board[lane];
  if (!c || !c.ready || duel.turn !== side || duel.over) return [];
  const foe = duel[foeOf(side)];
  const targets = [];
  if (foe.board[lane]) targets.push(lane);
  const laneOpen = !foe.board[lane] || c.kw.includes('leap');
  if (laneOpen && !hasGuard(duel, foeOf(side))) targets.push('hero');
  else if (laneOpen && c.kw.includes('leap') && !hasGuard(duel, foeOf(side))) targets.push('hero');
  return targets;
}

export function attack(run, side, lane, target) {
  const duel = run.duel;
  if (!attackTargets(duel, side, lane).includes(target)) {
    return { ok: false, reason: 'That attack is not open.' };
  }
  const attacker = duel[side].board[lane];
  const foeSide = foeOf(side);
  attacker.ready = false;
  const events = [{ type: 'attack', side, lane, target }];
  if (target === 'hero') {
    duel.log.push(`${CARDS[attacker.cardId].name} strikes ${side === 'player' ? duel.keeper.short : 'you'} for ${attacker.power}.`);
    damageHero(run, side, foeSide, attacker.power, events);
  } else {
    const defender = duel[foeSide].board[target];
    duel.log.push(`${CARDS[attacker.cardId].name} hits ${CARDS[defender.cardId].name} for ${attacker.power}.`);
    damageCreature(run, defender, attacker.power, events);
    damageCreature(run, attacker, defender.power, events);
    if (defender.kw.includes('thorn')) damageCreature(run, attacker, 1, events);
    if (attacker.kw.includes('thorn')) damageCreature(run, defender, 1, events);
    sweepDead(run, events);
  }
  checkOver(duel);
  return { ok: true, events };
}

// --- The Keeper AI: readable, greedy, and it can count lethal. ---

function creatureValue(c) {
  return c.power * 2 + c.guard * 1.6
    + (c.kw.includes('guard') ? 2 : 0)
    + (c.kw.includes('leap') ? 1.5 : 0)
    + (c.kw.includes('swift') ? 1 : 0)
    + (c.kw.includes('thorn') ? 1 : 0);
}

function bestLaneFor(duel, cardId) {
  const def = CARDS[cardId];
  let best = -1; let bestScore = -Infinity;
  for (let lane = 0; lane < 3; lane++) {
    if (duel.foe.board[lane]) continue;
    const across = duel.player.board[lane];
    let score = duel.rngLaneBias?.[lane] ?? 0;
    if (!across) score += 3 + def.power; // open lane threatens the hero
    else if (def.power >= across.guard && across.power < def.guard) score += 6; // wins the trade
    else if (def.power >= across.guard) score += 3;
    else score += 1;
    if (def.kw.includes('guard')) score += across ? 2 : 1;
    if (score > bestScore) { bestScore = score; best = lane; }
  }
  return best;
}

// One full Keeper turn, as a list of narrated steps the UI can replay.
export function keeperTurn(run) {
  const duel = run.duel;
  const steps = [];
  beginTurn(run, 'foe');
  steps.push({ type: 'turn', text: `${duel.keeper.short} draws.` });
  if (duel.over) return steps;

  // Play cards: removal first when it kills, then the priciest body.
  let acted = true;
  let safety = 0;
  while (acted && safety++ < 12 && !duel.over) {
    acted = false;
    const hand = duel.foe.hand;
    // Lethal burn to the face ends the argument.
    const burnIdx = hand.findIndex((id) => CARDS[id].target === 'any'
      && CARDS[id].cost <= duel.foe.ink && CARDS[id].damage >= duel.player.hp);
    if (burnIdx >= 0) {
      const r = playCard(run, 'foe', burnIdx, -1, -1);
      if (r.ok) { steps.push(...r.events); acted = true; continue; }
    }
    // Removal that kills a real threat.
    for (let i = 0; i < hand.length && !acted; i++) {
      const def = CARDS[hand[i]];
      if (def.kind !== 'spell' || def.cost > duel.foe.ink) continue;
      if (def.target === 'allFoes') {
        const kills = duel.player.board.filter((c) => c && c.guard <= def.damage).length;
        const bodies = duel.player.board.filter(Boolean).length;
        if (kills >= 2 || (bodies >= 2 && kills >= 1)) {
          const r = playCard(run, 'foe', i, -1, -1);
          if (r.ok) { steps.push(...r.events); acted = true; }
        }
      } else if (def.target === 'creature' || def.target === 'any') {
        let lane = -1; let value = 0;
        duel.player.board.forEach((c, l) => {
          if (c && c.guard <= def.damage && creatureValue(c) > value) { value = creatureValue(c); lane = l; }
        });
        if (lane >= 0 && value >= 7) {
          const r = playCard(run, 'foe', i, -1, lane);
          if (r.ok) { steps.push(...r.events); acted = true; }
        }
      } else if (def.target === 'none' && (def.draw || duel.foe.hp <= duel.foe.maxHp - 6)) {
        const r = playCard(run, 'foe', i, -1, -1);
        if (r.ok) { steps.push(...r.events); acted = true; }
      }
    }
    if (acted) continue;
    // Bodies, priciest first, while lanes remain.
    const bodies = hand
      .map((id, i) => ({ id, i }))
      .filter(({ id }) => CARDS[id].kind === 'creature' && CARDS[id].cost <= duel.foe.ink)
      .sort((a, b) => CARDS[b.id].cost - CARDS[a.id].cost);
    if (bodies.length && duel.foe.board.some((c) => !c)) {
      const pick = bodies[0];
      const lane = bestLaneFor(duel, pick.id);
      if (lane >= 0) {
        const r = playCard(run, 'foe', pick.i, lane, -1);
        if (r.ok) { steps.push(...r.events); acted = true; }
      }
    }
  }

  // Attacks: lethal, then good trades, then the hero.
  for (let lane = 0; lane < 3 && !duel.over; lane++) {
    const c = duel.foe.board[lane];
    if (!c || !c.ready) continue;
    const targets = attackTargets(duel, 'foe', lane);
    if (!targets.length) continue;
    const across = duel.player.board[lane];
    let choice = null;
    if (targets.includes('hero') && c.power >= duel.player.hp) choice = 'hero';
    else if (across && targets.includes(lane)
        && c.power >= across.guard && across.power < c.guard) choice = lane;
    else if (targets.includes('hero')
        && (!across || duel.keeper.aggression > 0.55 || c.kw.includes('leap'))) choice = 'hero';
    else if (across && targets.includes(lane)
        && creatureValue(across) > creatureValue(c) + 2) choice = lane;
    else if (targets.includes('hero')) choice = 'hero';
    else if (across) choice = lane;
    if (choice !== null) {
      const r = attack(run, 'foe', lane, choice);
      if (r.ok) steps.push(...r.events);
    }
  }
  return steps;
}

export function endPlayerTurn(run) {
  const duel = run.duel;
  if (duel.over || duel.turn !== 'player') return [];
  const steps = keeperTurn(run);
  if (!duel.over) beginTurn(run, 'player');
  return steps;
}

// After a match: draft, advance, or end the run.
export function settleMatch(run) {
  const duel = run.duel;
  if (!duel.over) return run.screen;
  if (duel.winner === 'foe') {
    run.screen = 'defeat';
    return run.screen;
  }
  run.wins += 1;
  run.score += 250 + duel.player.hp * 10;
  run.playerHp = Math.min(22, duel.player.hp + 8);
  if (run.matchIndex >= KEEPERS.length - 1) {
    run.screen = 'victory';
    run.score += 500;
  } else {
    const pool = shuffled(DRAFT_POOL, run.rng);
    run.draftChoices = pool.slice(0, 3);
    run.screen = 'draft';
  }
  return run.screen;
}

export function chooseDraft(run, index) {
  const id = run.draftChoices[index];
  if (!id) return false;
  run.playerDeck.push(id);
  run.matchIndex += 1;
  run.draftChoices = [];
  startMatch(run);
  return true;
}

// A greedy autopilot for tests and screenshot staging: plays the
// priciest card it can, attacks face when open, else trades up.
export function autopilotTurn(run) {
  const duel = run.duel;
  let safety = 0;
  while (safety++ < 16 && !duel.over && duel.turn === 'player') {
    const hand = duel.player.hand;
    let moved = false;
    const order = hand.map((id, i) => ({ id, i }))
      .filter(({ id }) => CARDS[id].cost <= duel.player.ink)
      .sort((a, b) => CARDS[b.id].cost - CARDS[a.id].cost);
    for (const { id, i } of order) {
      const def = CARDS[id];
      if (def.kind === 'creature') {
        const lane = duel.player.board.findIndex((c) => !c);
        if (lane >= 0 && playCard(run, 'player', i, lane, -1).ok) { moved = true; break; }
      } else if (def.target === 'creature' || def.target === 'any') {
        const lane = duel.foe.board.findIndex((c) => c && c.guard <= def.damage);
        if (lane >= 0 && playCard(run, 'player', i, -1, lane).ok) { moved = true; break; }
        if (def.target === 'any' && playCard(run, 'player', i, -1, -1).ok) { moved = true; break; }
      } else if (playCard(run, 'player', i, -1, -1).ok) { moved = true; break; }
    }
    if (!moved) break;
  }
  for (let lane = 0; lane < 3 && !duel.over; lane++) {
    const targets = attackTargets(duel, 'player', lane);
    if (targets.includes('hero')) attack(run, 'player', lane, 'hero');
    else if (targets.length) attack(run, 'player', lane, targets[0]);
  }
  if (!duel.over) endPlayerTurn(run);
}

export function runDigest(run) {
  const duel = run.duel;
  return JSON.stringify({
    screen: run.screen, wins: run.wins, score: run.score,
    match: run.matchIndex, deck: run.playerDeck.length,
    php: duel?.player.hp, fhp: duel?.foe.hp, round: duel?.round,
    hand: duel?.player.hand, board: duel?.player.board.map((c) => c?.cardId ?? null),
    foeBoard: duel?.foe.board.map((c) => c?.cardId ?? null),
  });
}
