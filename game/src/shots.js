// LANTERN TIDE — screenshot scenes. Each scene is a real position:
// autopilot turns are played through the rules, then the frame is
// dressed (life totals, a log line) the way a late duel would look.

import {
  newRun, startMatch, autopilotTurn, settleMatch, makeCreature,
} from './logic.js';

function playRounds(run, rounds) {
  let guard = 0;
  while (run.duel && !run.duel.over && run.duel.round <= rounds && guard++ < 40) {
    autopilotTurn(run);
  }
}

// The cover: duel two, mid-table, both hands and both boards live.
export function stageCover(seed) {
  const run = newRun(seed);
  run.matchIndex = 1;
  run.wins = 1;
  run.score = 640;
  run.playerHp = 15;
  run.playerDeck.push('roc');
  startMatch(run);
  playRounds(run, 4);
  const duel = run.duel;
  if (!duel.over) {
    // Guarantee a readable table even if the autopilot swept a side:
    // refill empty lanes from the real card pool, ready to fight.
    const mine = ['rider', 'warden', 'duelist'];
    const theirs = ['archer', 'witch', 'hound'];
    for (let lane = 0; lane < 3; lane++) {
      if (!duel.player.board[lane]) {
        const c = makeCreature(mine[lane], 'player');
        c.ready = true; c.justPlayed = false;
        duel.player.board[lane] = c;
      }
      if (!duel.foe.board[lane]) {
        const c = makeCreature(theirs[lane], 'foe');
        c.ready = true; c.justPlayed = false;
        if (!c.kw.includes('thorn')) c.kw.push('thorn');
        duel.foe.board[lane] = c;
      }
    }
    duel.player.maxHp = 22;
    duel.player.hp = 14;
    duel.foe.hp = 11;
    duel.player.ink = Math.max(duel.player.ink, 4);
    duel.player.maxInk = Math.max(duel.player.maxInk, 5);
    if (duel.player.hand.length < 4) {
      duel.player.hand = ['ignite', 'eel', 'knight', 'bloom', 'golem'].slice(0, 5);
    }
    if (duel.foe.hand.length < 3) duel.foe.hand = ['snare', 'pup', 'oak'];
    duel.log.push('Sister Bramble smiles: every thorn bites back.');
    duel.log.push('Your move — Guard walls her hero. Leap jumps it.');
  }
  return run;
}

export function stageTitle(seed) {
  return newRun(seed);
}

export function stageVictory(seed) {
  const run = newRun(seed);
  run.matchIndex = 2;
  run.wins = 2;
  run.score = 1480;
  run.playerDeck.push('roc', 'oracle');
  startMatch(run);
  playRounds(run, 6);
  const duel = run.duel;
  duel.foe.hp = 0;
  duel.player.hp = Math.max(duel.player.hp, 9);
  duel.over = true;
  duel.winner = 'player';
  run.totalTurns = Math.max(run.totalTurns, 17);
  settleMatch(run);
  return run;
}

export function stageDefeat(seed) {
  const run = newRun(seed);
  run.matchIndex = 1;
  run.wins = 1;
  run.score = 520;
  startMatch(run);
  playRounds(run, 5);
  const duel = run.duel;
  duel.player.hp = 0;
  duel.foe.hp = Math.max(duel.foe.hp, 8);
  duel.over = true;
  duel.winner = 'foe';
  run.totalTurns = Math.max(run.totalTurns, 11);
  settleMatch(run);
  return run;
}

export const SHOTS = {
  cover: stageCover,
  title: stageTitle,
  victory: stageVictory,
  defeat: stageDefeat,
};
