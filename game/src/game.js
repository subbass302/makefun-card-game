// LANTERN TIDE — input, screen flow and synthesized sound. All rules
// live in logic.js; this file only turns clicks and keys into moves
// and narrates the Keeper's turn back to the player.

import {
  CARDS, newRun, startMatch, playCard, attack, attackTargets,
  endPlayerTurn, settleMatch, chooseDraft, playBlocker,
} from './logic.js';
import { drawFrame, W, H } from './render.js';

export function createGame(canvas, seed) {
  const ctx = canvas.getContext('2d');
  const status = document.getElementById('status');
  let run = newRun(seed);
  const ui = {
    selectedHand: null, selectedCard: null, attackLane: null,
    hoverHand: null, hoverDraft: null, help: false, hint: '',
    floaters: [], busy: false,
  };
  let hits = [];
  let audio = null;

  function beep(freq, dur = 0.09, type = 'sine', gain = 0.05) {
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      const osc = audio.createOscillator();
      const amp = audio.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(gain, audio.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
      osc.connect(amp).connect(audio.destination);
      osc.start();
      osc.stop(audio.currentTime + dur);
    } catch { /* sound is decoration; never break the duel */ }
  }

  function announce(msg) {
    if (status) status.textContent = msg;
  }

  function floater(text, x, y, color = '#ffd76a') {
    ui.floaters.push({ text, x, y, color, age: 0 });
  }

  function clearSelection() {
    ui.selectedHand = null;
    ui.selectedCard = null;
    ui.attackLane = null;
  }

  function afterMove(events) {
    for (const e of events ?? []) {
      if (e.type === 'heroHit') {
        floater(`-${e.amount}`, e.side === 'foe' ? 360 : 360, e.side === 'foe' ? 92 : 540, '#ff9a7a');
        beep(e.side === 'foe' ? 520 : 190, 0.14, 'triangle', 0.07);
      } else if (e.type === 'death') {
        floater('falls', 640, e.side === 'foe' ? 270 : 430, '#d9c9a8');
        beep(150, 0.16, 'sawtooth', 0.04);
      } else if (e.type === 'play') {
        beep(660, 0.07, 'sine', 0.04);
      }
    }
    if (run.duel?.over) {
      const screen = settleMatch(run);
      announce(screen === 'victory' ? 'Victory. The lantern is lit.'
        : screen === 'defeat' ? 'Defeat. The tide takes the lantern.'
        : 'The Keeper falls. Draft a card.');
      beep(screen === 'defeat' ? 140 : 880, 0.3, 'triangle', 0.07);
    }
  }

  function tryPlay(handIndex, lane, targetLane) {
    const result = playCard(run, 'player', handIndex, lane, targetLane);
    if (!result.ok) {
      ui.hint = result.reason;
      beep(180, 0.08, 'square', 0.03);
      return false;
    }
    ui.hint = '';
    clearSelection();
    afterMove(result.events);
    announce(run.duel.log[run.duel.log.length - 1] ?? '');
    return true;
  }

  function tryAttack(lane, target) {
    const result = attack(run, 'player', lane, target);
    if (!result.ok) {
      ui.hint = result.reason;
      beep(180, 0.08, 'square', 0.03);
      return false;
    }
    ui.hint = '';
    ui.attackLane = null;
    afterMove(result.events);
    announce(run.duel.log[run.duel.log.length - 1] ?? '');
    return true;
  }

  function doEndTurn() {
    if (ui.busy || run.screen !== 'duel' || run.duel.over) return;
    clearSelection();
    ui.busy = true;
    ui.hint = '';
    const steps = endPlayerTurn(run);
    // Replay the Keeper's steps as floaters and sound, then hand back.
    steps.forEach((e, i) => {
      setTimeout(() => afterMove([e]), 260 * (i + 1));
    });
    setTimeout(() => {
      ui.busy = false;
      if (run.duel.over) afterMove([]);
      else announce(`Your turn. Round ${run.duel.round}.`);
    }, 260 * (steps.length + 1));
  }

  function onHand(index) {
    const duel = run.duel;
    const id = duel.player.hand[index];
    if (!id) return;
    const blocker = playBlocker(duel, 'player', index);
    ui.selectedCard = id;
    if (blocker) {
      ui.hint = blocker;
      ui.selectedHand = index;
      return;
    }
    const def = CARDS[id];
    if (def.kind === 'spell' && (def.target === 'none' || def.target === 'allFoes')) {
      tryPlay(index, -1, -1);
      return;
    }
    ui.selectedHand = ui.selectedHand === index ? null : index;
    ui.attackLane = null;
    ui.hint = def.kind === 'creature'
      ? `Choose a lane for ${def.name} (A/S/D).`
      : `Choose a target for ${def.name}.`;
    beep(740, 0.05, 'sine', 0.03);
  }

  function onSlot(side, lane) {
    const duel = run.duel;
    if (ui.selectedHand !== null) {
      const def = CARDS[duel.player.hand[ui.selectedHand]];
      if (def.kind === 'creature') {
        if (side === 'player') tryPlay(ui.selectedHand, lane, -1);
        else ui.hint = 'Creatures go on your side of the table.';
      } else if (def.target === 'creature' || def.target === 'any') {
        tryPlay(ui.selectedHand, -1, lane);
      }
      return;
    }
    if (side === 'player') {
      const c = duel.player.board[lane];
      if (c && c.ready && duel.turn === 'player' && !duel.over) {
        ui.attackLane = ui.attackLane === lane ? null : lane;
        ui.selectedCard = c.cardId;
        const targets = attackTargets(duel, 'player', lane);
        ui.hint = targets.includes('hero')
          ? 'Click the enemy across, or the Keeper to strike home.'
          : targets.length ? 'Click the enemy across to attack.'
          : 'A Guard stands — this creature cannot reach the hero.';
        beep(740, 0.05, 'sine', 0.03);
      } else if (c) {
        ui.selectedCard = c.cardId;
        ui.hint = c.justPlayed && !c.kw.includes('swift')
          ? 'Summoned this turn — it attacks next turn (Swift would not wait).'
          : 'That creature has already attacked.';
      }
      return;
    }
    if (ui.attackLane !== null) tryAttack(ui.attackLane, lane);
  }

  function onHit(hit) {
    if (ui.help && hit.id !== 'help') return;
    if (hit.id === 'help') { ui.help = !ui.help; return; }
    if (hit.id === 'start') {
      startMatch(run);
      announce(`Duel one: ${run.duel.keeper.name}. Your turn.`);
      beep(660, 0.12, 'triangle', 0.06);
      return;
    }
    if (hit.id === 'restart') {
      run = newRun(seed + Math.floor(Math.random() * 100000));
      clearSelection();
      ui.hint = '';
      announce('A new run. Press Begin the Duel.');
      return;
    }
    if (hit.id === 'draft') {
      chooseDraft(run, hit.index);
      announce(`Duel ${run.matchIndex + 1}: ${run.duel.keeper.name}. Your turn.`);
      beep(780, 0.12, 'triangle', 0.06);
      return;
    }
    if (run.screen !== 'duel' || ui.busy) return;
    if (hit.id === 'endTurn') doEndTurn();
    else if (hit.id === 'hand') onHand(hit.index);
    else if (hit.id === 'slot') onSlot(hit.side, hit.lane);
    else if (hit.id === 'foeHero') {
      if (ui.attackLane !== null) tryAttack(ui.attackLane, 'hero');
      else if (ui.selectedHand !== null) tryPlay(ui.selectedHand, -1, -1);
    }
  }

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (W / rect.width),
      y: (event.clientY - rect.top) * (H / rect.height),
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toCanvas(event);
    ui.hoverHand = null;
    ui.hoverDraft = null;
    for (const hit of hits) {
      if (p.x >= hit.x && p.x <= hit.x + hit.w && p.y >= hit.y && p.y <= hit.y + hit.h) {
        if (hit.id === 'hand') ui.hoverHand = hit.index;
        if (hit.id === 'draft') ui.hoverDraft = hit.index;
      }
    }
    canvas.style.cursor = hits.some((h) => p.x >= h.x && p.x <= h.x + h.w
      && p.y >= h.y && p.y <= h.y + h.h) ? 'pointer' : 'default';
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toCanvas(event);
    // Later hits were drawn on top (hand over board), so search backwards.
    for (let i = hits.length - 1; i >= 0; i--) {
      const hit = hits[i];
      if (p.x >= hit.x && p.x <= hit.x + hit.w && p.y >= hit.y && p.y <= hit.y + hit.h) {
        onHit(hit);
        return;
      }
    }
    clearSelection();
    ui.hint = '';
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'h') { ui.help = !ui.help; return; }
    if (ui.help) return;
    if (run.screen === 'title' && (key === 'enter' || key === ' ')) {
      onHit({ id: 'start' });
      return;
    }
    if ((run.screen === 'victory' || run.screen === 'defeat') && key === 'enter') {
      onHit({ id: 'restart' });
      return;
    }
    if (run.screen === 'draft' && ['1', '2', '3'].includes(key)) {
      onHit({ id: 'draft', index: Number(key) - 1 });
      return;
    }
    if (run.screen !== 'duel' || ui.busy) return;
    if (key === 'enter') { doEndTurn(); return; }
    if (key === 'escape') { clearSelection(); ui.hint = ''; return; }
    if (/^[1-7]$/.test(key)) { onHand(Number(key) - 1); return; }
    const laneKeys = { a: 0, s: 1, d: 2 };
    if (key in laneKeys) {
      const lane = laneKeys[key];
      if (ui.selectedHand !== null) onSlot('player', lane);
      else if (ui.attackLane !== null) onSlot('foe', lane);
      else onSlot('player', lane);
      return;
    }
    if (key === 'tab') {
      event.preventDefault();
      const ready = run.duel.player.board
        .map((c, lane) => (c && c.ready ? lane : -1))
        .filter((lane) => lane >= 0);
      if (ready.length) {
        const next = ready.find((lane) => lane > (ui.attackLane ?? -1)) ?? ready[0];
        onSlot('player', next);
      }
    }
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const f of ui.floaters) f.age += dt;
    ui.floaters = ui.floaters.filter((f) => f.age < 1.4);
    hits = drawFrame(ctx, run, ui, now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    get run() { return run; },
    ui,
    hits: () => hits,
    clickHit(id, index) {
      const hit = hits.find((h) => h.id === id && (index === undefined || h.index === index));
      if (hit) onHit(hit);
      return Boolean(hit);
    },
  };
}
