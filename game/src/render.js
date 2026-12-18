// LANTERN TIDE — canvas rendering. Every screen is drawn from the
// pure logic state; hitboxes for the frame are collected while drawing
// so clicks always land on what the player can see.

import { CARDS, SUITS, LANES, KEEPERS, attackTargets, hasGuard } from './logic.js';

export const W = 1280;
export const H = 720;

const INK = '#f3e9d2';
const DIM = '#b8ab8d';
const GOLD = '#e8b64c';
const PANEL = 'rgba(16,24,38,0.82)';
const LINE = 'rgba(232,182,76,0.45)';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '700', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxWidth, size, color, lineHeight) {
  ctx.font = `400 ${size}px Georgia, serif`;
  const words = str.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, x, cy, size, color, 'left', '400');
      line = word;
      cy += lineHeight;
    } else line = trial;
  }
  if (line) text(ctx, line, x, cy, size, color, 'left', '400');
  return cy;
}

// The table: deep water, a lantern glow, three lane columns.
function drawTable(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0d1b2e');
  g.addColorStop(0.55, '#12304a');
  g.addColorStop(1, '#0a1626');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, 330, 60, W / 2, 330, 620);
  glow.addColorStop(0, 'rgba(255,196,92,0.20)');
  glow.addColorStop(1, 'rgba(255,196,92,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  // Drifting motes, fixed by formula so a still frame is stable.
  ctx.fillStyle = 'rgba(255,220,150,0.5)';
  for (let i = 0; i < 46; i++) {
    const x = (i * 173 + ((t * 9 + i * 31) % 90)) % W;
    const y = (i * 97 + Math.sin(t * 0.7 + i) * 8 + H) % H;
    ctx.beginPath();
    ctx.arc(x, y, i % 5 === 0 ? 2.2 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Wave lines along the bottom.
  ctx.strokeStyle = 'rgba(120,190,230,0.16)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = 690 + row * 11 + Math.sin(x / 58 + row * 1.7 + t * 0.8) * 4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

// A little painted scene per card, drawn with shapes, never an asset.
export function drawArt(ctx, art, x, y, w, h, suit) {
  const s = SUITS[suit];
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, s.color);
  g.addColorStop(1, s.dark);
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  rr(ctx, x, y, w, h, 8);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,240,200,0.9)';
  ctx.strokeStyle = 'rgba(255,240,200,0.9)';
  const cx = x + w / 2;
  const cy = y + h / 2;
  const u = Math.min(w, h) / 10;
  ctx.lineWidth = Math.max(2, u * 0.55);
  const circle = (px, py, r, fill = true) => {
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2);
    if (fill) ctx.fill(); else ctx.stroke();
  };
  if (art === 'fish' || art === 'eel') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, u * 3.1, u * 1.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - u * 2.8, cy); ctx.lineTo(cx - u * 4.4, cy - u * 1.7);
    ctx.lineTo(cx - u * 4.4, cy + u * 1.7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = s.dark; circle(cx + u * 1.8, cy - u * 0.4, u * 0.42);
    if (art === 'eel') { ctx.fillStyle = '#ffd76a'; circle(cx + u * 3.4, cy - u * 2, u * 0.8); }
  } else if (art === 'shell' || art === 'golem' || art === 'brute') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - u * 3.4); ctx.lineTo(cx + u * 2.9, cy - u * 1.4);
    ctx.lineTo(cx + u * 2.4, cy + u * 2.2); ctx.lineTo(cx, cy + u * 3.6);
    ctx.lineTo(cx - u * 2.4, cy + u * 2.2); ctx.lineTo(cx - u * 2.9, cy - u * 1.4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = s.dark;
    circle(cx - u, cy - u * 0.6, u * 0.45); circle(cx + u, cy - u * 0.6, u * 0.45);
    ctx.fillRect(cx - u * 1.2, cy + u * 1.1, u * 2.4, u * 0.5);
  } else if (art === 'wave' || art === 'storm') {
    ctx.lineWidth = u * 0.9;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      for (let px = -4; px <= 4; px += 0.5) {
        const X = cx + px * u;
        const Y = cy + (i - 1) * u * 1.7 + Math.sin(px * 1.4 + i) * u * 0.8;
        if (px === -4) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
      }
      ctx.stroke();
    }
  } else if (art === 'eye' || art === 'moon') {
    circle(cx, cy, u * 2.9, false);
    circle(cx, cy, u * 1.5);
    ctx.fillStyle = s.dark; circle(cx, cy, u * 0.65);
  } else if (art === 'giant' || art === 'tree' || art === 'witch') {
    ctx.fillRect(cx - u * 0.7, cy - u * 0.4, u * 1.4, u * 3.8);
    circle(cx, cy - u * 1.9, u * 2.3);
    circle(cx - u * 2, cy - u * 0.9, u * 1.5);
    circle(cx + u * 2, cy - u * 0.9, u * 1.5);
    ctx.fillStyle = '#ffd76a';
    circle(cx - u * 0.8, cy - u * 2, u * 0.4); circle(cx + u * 0.8, cy - u * 2, u * 0.4);
  } else if (art === 'pup' || art === 'hound' || art === 'imp') {
    circle(cx, cy, u * 2.4);
    ctx.beginPath();
    ctx.moveTo(cx - u * 2.1, cy - u * 1.6); ctx.lineTo(cx - u * 3.2, cy - u * 3.6);
    ctx.lineTo(cx - u * 0.7, cy - u * 2.5); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + u * 2.1, cy - u * 1.6); ctx.lineTo(cx + u * 3.2, cy - u * 3.6);
    ctx.lineTo(cx + u * 0.7, cy - u * 2.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = s.dark;
    circle(cx - u * 0.9, cy - u * 0.4, u * 0.45); circle(cx + u * 0.9, cy - u * 0.4, u * 0.45);
    ctx.beginPath(); ctx.ellipse(cx, cy + u * 1.1, u * 0.8, u * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  } else if (art === 'bow' || art === 'duelist' || art === 'knight') {
    ctx.beginPath();
    ctx.arc(cx - u * 1.2, cy, u * 3.1, -1.15, 1.15); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - u * 1.2 + Math.cos(-1.15) * u * 3.1, cy + Math.sin(-1.15) * u * 3.1);
    ctx.lineTo(cx - u * 1.2 + Math.cos(1.15) * u * 3.1, cy + Math.sin(1.15) * u * 3.1);
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - u * 2.6, cy); ctx.lineTo(cx + u * 3.6, cy); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + u * 3.6, cy); ctx.lineTo(cx + u * 2.4, cy - u * 0.8);
    ctx.lineTo(cx + u * 2.4, cy + u * 0.8); ctx.closePath(); ctx.fill();
  } else if (art === 'flame' || art === 'lantern') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - u * 3.8);
    ctx.quadraticCurveTo(cx + u * 2.6, cy - u * 0.6, cx + u * 1.7, cy + u * 1.8);
    ctx.quadraticCurveTo(cx + u, cy + u * 3.4, cx, cy + u * 3.4);
    ctx.quadraticCurveTo(cx - u, cy + u * 3.4, cx - u * 1.7, cy + u * 1.8);
    ctx.quadraticCurveTo(cx - u * 2.6, cy - u * 0.6, cx, cy - u * 3.8);
    ctx.fill();
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.ellipse(cx, cy + u * 1.5, u * 0.95, u * 1.6, 0, 0, Math.PI * 2); ctx.fill();
  } else if (art === 'bird' || art === 'crane') {
    ctx.beginPath();
    ctx.moveTo(cx - u * 4.2, cy + u * 1.6);
    ctx.quadraticCurveTo(cx - u * 1.4, cy - u * 2.8, cx, cy - u * 0.4);
    ctx.quadraticCurveTo(cx + u * 1.4, cy - u * 2.8, cx + u * 4.2, cy + u * 1.6);
    ctx.quadraticCurveTo(cx + u * 1.6, cy + u * 0.4, cx, cy + u * 1.2);
    ctx.quadraticCurveTo(cx - u * 1.6, cy + u * 0.4, cx - u * 4.2, cy + u * 1.6);
    ctx.fill();
    circle(cx, cy - u * 1.1, u * 0.95);
  } else if (art === 'flower' || art === 'vine') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * u * 1.9, cy + Math.sin(a) * u * 1.9, u * 1.35, u * 0.8, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd76a'; circle(cx, cy, u * 1.15);
  } else {
    text(ctx, s.glyph, cx, cy, u * 5.5, 'rgba(255,240,200,0.95)', 'center');
  }
  ctx.restore();
}

// One full card face. opts: selected, playable, dim, creature (live
// stats), small (board size).
export function drawCard(ctx, cardId, x, y, w, h, opts = {}) {
  const def = CARDS[cardId];
  const s = SUITS[def.suit];
  ctx.save();
  if (opts.lift) y -= opts.lift;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = opts.selected ? 22 : 10;
  ctx.shadowOffsetY = 5;
  rr(ctx, x, y, w, h, 12);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#f7ecd2');
  g.addColorStop(1, '#e4d3ab');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.selected ? GOLD : s.dark;
  ctx.lineWidth = opts.selected ? 4 : 2.5;
  ctx.stroke();
  // Suit band with the name.
  rr(ctx, x + 4, y + 4, w - 8, h * 0.17, 8);
  ctx.fillStyle = s.color;
  ctx.fill();
  let nameSize = Math.min(16, w * 0.13);
  ctx.font = `700 ${nameSize}px Georgia, serif`;
  while (ctx.measureText(def.name.toUpperCase()).width > w - 52 && nameSize > 9) {
    nameSize -= 0.5;
    ctx.font = `700 ${nameSize}px Georgia, serif`;
  }
  text(ctx, def.name.toUpperCase(), x + w / 2 + 9, y + h * 0.085 + 3, nameSize, '#fff7e0', 'center');
  drawArt(ctx, def.art, x + 7, y + h * 0.21, w - 14, h * 0.42, def.suit);
  // Cost orb, top-left, overlapping the band.
  ctx.beginPath();
  ctx.arc(x + 17, y + 17, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#1d4e79';
  ctx.fill();
  ctx.strokeStyle = '#bfe0f5';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, String(def.cost), x + 17, y + 18, 19, '#ffffff', 'center');
  text(ctx, s.glyph, x + w - 16, y + 17, 17, '#fff7e0', 'center');
  // Rules text.
  const bodySize = Math.max(11, Math.min(14.5, w * 0.115));
  ctx.font = `400 ${bodySize}px Georgia, serif`;
  const words = def.text.split(' ');
  let line = '';
  let cy = y + h * 0.685;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > w - 18 && line) {
      text(ctx, line, x + w / 2, cy, bodySize, '#3d2f1a', 'center', '400');
      line = word;
      cy += bodySize + 3;
    } else line = trial;
  }
  if (line) text(ctx, line, x + w / 2, cy, bodySize, '#3d2f1a', 'center', '400');
  if (def.kind === 'creature') {
    const power = opts.creature ? opts.creature.power : def.power;
    const guard = opts.creature ? opts.creature.guard : def.guard;
    const hurt = opts.creature && guard < opts.creature.maxGuard;
    // Power sword, bottom-left; Guard shield, bottom-right.
    ctx.beginPath();
    ctx.arc(x + 20, y + h - 20, 16, 0, Math.PI * 2);
    ctx.fillStyle = '#a83a2a';
    ctx.fill();
    ctx.strokeStyle = '#ffd9c9'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, String(power), x + 20, y + h - 19, 20, '#ffffff', 'center');
    ctx.beginPath();
    ctx.moveTo(x + w - 20, y + h - 37);
    ctx.lineTo(x + w - 5, y + h - 30);
    ctx.lineTo(x + w - 7, y + h - 13);
    ctx.lineTo(x + w - 20, y + h - 4);
    ctx.lineTo(x + w - 33, y + h - 13);
    ctx.lineTo(x + w - 35, y + h - 30);
    ctx.closePath();
    ctx.fillStyle = hurt ? '#8a5a1d' : '#2e6b46';
    ctx.fill();
    ctx.strokeStyle = '#d9f2df'; ctx.stroke();
    text(ctx, String(guard), x + w - 20, y + h - 20, 19, '#ffffff', 'center');
  } else {
    text(ctx, '✦ SPELL ✦', x + w / 2, y + h - 17, 13, s.dark, 'center');
  }
  if (opts.dim) {
    rr(ctx, x, y, w, h, 12);
    ctx.fillStyle = 'rgba(10,16,28,0.52)';
    ctx.fill();
  }
  if (opts.playable) {
    rr(ctx, x - 2, y - 2, w + 4, h + 4, 14);
    ctx.strokeStyle = 'rgba(140,230,160,0.85)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
  return { x, y, w, h };
}

function drawCardBack(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 9);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#274b73');
  g.addColorStop(1, '#132a45');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 7);
  ctx.strokeStyle = 'rgba(232,182,76,0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  text(ctx, '✦', x + w / 2, y + h / 2, Math.min(w, h) * 0.5, GOLD, 'center');
}

function drawPortrait(ctx, face, x, y, r) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  const g = ctx.createLinearGradient(x, y - r, x, y + r);
  if (face === 'wren') { g.addColorStop(0, '#3d7ea6'); g.addColorStop(1, '#1d4258'); }
  else if (face === 'bramble') { g.addColorStop(0, '#4d7a3a'); g.addColorStop(1, '#243d1c'); }
  else if (face === 'king') { g.addColorStop(0, '#2a3f66'); g.addColorStop(1, '#101c33'); }
  else { g.addColorStop(0, '#8a6a2f'); g.addColorStop(1, '#4a3814'); }
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.fillStyle = '#f0d7ae';
  ctx.beginPath(); ctx.arc(x, y + r * 0.08, r * 0.52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#20303f';
  ctx.beginPath(); ctx.arc(x - r * 0.2, y, r * 0.07, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + r * 0.2, y, r * 0.07, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#20303f';
  ctx.lineWidth = Math.max(2, r * 0.05);
  ctx.beginPath(); ctx.arc(x, y + r * 0.22, r * 0.2, 0.25, Math.PI - 0.25); ctx.stroke();
  if (face === 'wren') {
    ctx.strokeStyle = 'rgba(240,230,200,0.8)';
    ctx.lineWidth = 1.4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * r * 0.34, y - r); ctx.lineTo(x + i * r * 0.2, y + r); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - r, y + i * r * 0.34); ctx.lineTo(x + r, y + i * r * 0.2); ctx.stroke();
    }
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath(); ctx.arc(x, y - r * 0.62, r * 0.16, 0, Math.PI * 2); ctx.fill();
  } else if (face === 'bramble') {
    ctx.fillStyle = '#5d9a4a';
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r * 0.62, y - r * 0.32 + Math.sin(a) * r * 0.3, r * 0.3, r * 0.16, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#d96a8a';
    ctx.beginPath(); ctx.arc(x + r * 0.55, y - r * 0.55, r * 0.17, 0, Math.PI * 2); ctx.fill();
  } else if (face === 'king') {
    ctx.fillStyle = '#c9a13b';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.55, y - r * 0.42);
    ctx.lineTo(x - r * 0.55, y - r * 0.85); ctx.lineTo(x - r * 0.27, y - r * 0.58);
    ctx.lineTo(x, y - r * 0.95); ctx.lineTo(x + r * 0.27, y - r * 0.58);
    ctx.lineTo(x + r * 0.55, y - r * 0.85); ctx.lineTo(x + r * 0.55, y - r * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(90,160,220,0.75)';
    ctx.fillRect(x - r, y + r * 0.55, r * 2, r * 0.45);
  } else {
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(x + r * 0.62, y - r * 0.5, r * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a6a2f';
    ctx.beginPath(); ctx.moveTo(x + r * 0.62, y - r * 0.3); ctx.lineTo(x + r * 0.4, y + r * 0.5); ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
}

function hpBadge(ctx, x, y, hp, maxHp) {
  ctx.beginPath();
  ctx.moveTo(x, y + 17);
  ctx.bezierCurveTo(x - 26, y - 4, x - 13, y - 22, x, y - 10);
  ctx.bezierCurveTo(x + 13, y - 22, x + 26, y - 4, x, y + 17);
  ctx.fillStyle = hp <= 6 ? '#c0392b' : '#a83a2a';
  ctx.fill();
  ctx.strokeStyle = '#ffd9c9'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(hp), x, y - 1, 19, '#ffffff', 'center');
  text(ctx, `/ ${maxHp} LIFE`, x, y + 30, 10, DIM, 'center');
}

function inkOrbs(ctx, x, y, ink, maxInk) {
  text(ctx, 'INK', x, y - 17, 11, DIM, 'left');
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(x + 12 + i * 25, y + 4, 10, 0, Math.PI * 2);
    ctx.fillStyle = i < ink ? '#4db2e8' : 'rgba(90,120,150,0.35)';
    ctx.fill();
    ctx.strokeStyle = i < maxInk ? '#bfe0f5' : 'rgba(150,170,190,0.4)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  text(ctx, `${ink}/${maxInk}`, x + 192, y + 5, 15, INK, 'left');
}

function button(ctx, hits, id, x, y, w, h, label, opts = {}) {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = opts.primary ? '#b9822e' : 'rgba(30,48,72,0.92)';
  ctx.fill();
  ctx.strokeStyle = opts.primary ? '#ffd76a' : LINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size ?? 17, opts.primary ? '#fff7e0' : INK, 'center');
  hits.push({ id, x, y, w, h });
}

const LANE_X = [392, 592, 792];
const LANE_W = 176;

function drawDuel(ctx, run, ui, hits, t) {
  const duel = run.duel;
  // Header.
  panel(ctx, 10, 8, W - 20, 46);
  text(ctx, '✦ LANTERN TIDE', 26, 32, 22, GOLD, 'left');
  text(ctx, `DUEL ${run.matchIndex + 1} OF 3 · ${duel.keeper.name}`, W / 2, 32, 18, INK, 'center');
  text(ctx, `SCORE ${run.score}   ROUND ${duel.round}`, W - 26, 32, 16, DIM, 'right');

  // Left panel: chronicle + selected card / hint.
  panel(ctx, 10, 64, 238, 424);
  text(ctx, 'CHRONICLE', 26, 88, 14, GOLD, 'left');
  const lines = duel.log.slice(-9);
  let ly = 116;
  for (const line of lines) {
    ly = wrap(ctx, line, 26, ly, 206, 13.5, INK, 18) + 21;
    if (ly > 330) break;
  }
  ctx.strokeStyle = LINE;
  ctx.beginPath(); ctx.moveTo(26, 330); ctx.lineTo(232, 330); ctx.stroke();
  if (ui.selectedCard) {
    const def = CARDS[ui.selectedCard];
    text(ctx, def.name.toUpperCase(), 26, 352, 15, GOLD, 'left');
    wrap(ctx, `${SUITS[def.suit].name} · cost ${def.cost}. ${def.text}`, 26, 376, 206, 14, INK, 19);
  } else {
    text(ctx, 'HOW A TURN GOES', 26, 352, 14, GOLD, 'left');
    wrap(ctx, 'Play cards with Ink, click a ready creature to attack, then END TURN. Guard must fall before the hero can be hit.',
      26, 376, 206, 13.5, DIM, 18);
  }
  wrap(ctx, ui.hint || '', 26, 448, 206, 13.5, '#9fd8a8', 18);

  // Right panel: keeper trait + keyword legend.
  panel(ctx, 1032, 64, 238, 424);
  text(ctx, 'THE KEEPER', 1048, 88, 14, GOLD, 'left');
  wrap(ctx, duel.keeper.traitText, 1048, 114, 206, 14, INK, 19);
  text(ctx, 'KEYWORDS', 1048, 188, 14, GOLD, 'left');
  const legend = [
    ['SWIFT', 'attacks the turn it lands'],
    ['GUARD', 'hero is safe while it stands'],
    ['LEAP', 'jumps over the blocker'],
    ['THORN', 'bites its attacker for 1'],
  ];
  let gy = 216;
  for (const [k, v] of legend) {
    text(ctx, k, 1048, gy, 13.5, '#ffd76a', 'left');
    text(ctx, v, 1048, gy + 18, 12.5, DIM, 'left', '400');
    gy += 46;
  }
  ctx.strokeStyle = LINE;
  ctx.beginPath(); ctx.moveTo(1048, 408); ctx.lineTo(1254, 408); ctx.stroke();
  text(ctx, `Your deck ${duel.player.deck.length} · hand ${duel.player.hand.length}`, 1048, 430, 13.5, INK, 'left');
  text(ctx, `Wins ${run.wins}/3 · draft after each win`, 1048, 452, 12.5, DIM, 'left', '400');

  // Opponent row: portrait, life, hand backs, deck.
  drawPortrait(ctx, duel.keeper.face, 330, 112, 40);
  hpBadge(ctx, 398, 104, duel.foe.hp, duel.foe.maxHp);
  text(ctx, duel.keeper.name, 330, 166, 13, DIM, 'center');
  const foeHand = duel.foe.hand.length;
  const backW = 52; const backH = 74;
  const startX = W / 2 - (foeHand * (backW + 8) - 8) / 2;
  for (let i = 0; i < foeHand; i++) drawCardBack(ctx, startX + i * (backW + 8), 66, backW, backH);
  text(ctx, 'OPPONENT HAND', W / 2, 152, 11, DIM, 'center');
  drawCardBack(ctx, 916, 66, backW, backH);
  text(ctx, `${duel.foe.deck.length}`, 942, 104, 20, '#ffffff', 'center');
  text(ctx, 'DECK', 942, 152, 11, DIM, 'center');
  if (ui.targetMode === 'hero' || ui.attackLane !== null) {
    rr(ctx, 282, 62, 150, 104, 14);
    ctx.strokeStyle = '#ff8a6a'; ctx.lineWidth = 3; ctx.stroke();
    hits.push({ id: 'foeHero', x: 282, y: 62, w: 150, h: 104 });
  }

  // Lanes.
  for (let lane = 0; lane < 3; lane++) {
    const x = LANE_X[lane];
    rr(ctx, x - 8, 182, LANE_W + 16, 306, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, LANES[lane].name, x + LANE_W / 2, 200, 15, LANES[lane].hue, 'center');
    // Enemy slot then player slot.
    const foeC = duel.foe.board[lane];
    const myC = duel.player.board[lane];
    drawSlot(ctx, hits, foeC, x, 212, lane, 'foe', ui);
    text(ctx, '⚔', x + LANE_W / 2, 348, 18, 'rgba(243,233,210,0.55)', 'center');
    drawSlot(ctx, hits, myC, x, 360, lane, 'player', ui);
  }

  // Player panel, bottom-left: portrait, life, Ink, whose turn.
  panel(ctx, 10, 496, 238, 214);
  drawPortrait(ctx, 'you', 62, 552, 36);
  hpBadge(ctx, 128, 544, duel.player.hp, duel.player.maxHp);
  text(ctx, 'YOU', 62, 602, 13, DIM, 'center');
  inkOrbs(ctx, 26, 640, duel.player.ink, duel.player.maxInk);
  const myTurn = duel.turn === 'player' && !duel.over;
  text(ctx, myTurn ? '● YOUR TURN' : duel.over ? 'DUEL OVER' : `● ${duel.keeper.short.toUpperCase()} THINKS…`,
    168, 552, 15, myTurn ? '#9fd8a8' : GOLD, 'left');
  wrap(ctx, hasGuard(duel, 'foe')
    ? 'A Guard stands — her hero cannot be struck.'
    : 'Red orb = Power · green shield = Guard.',
  118, 584, 118, 12.5, DIM, 17);

  // Action panel, bottom-right: end turn, deck, help, new run.
  panel(ctx, 1032, 496, 238, 214);
  button(ctx, hits, 'endTurn', 1052, 516, 198, 58, 'END TURN ▸', { primary: myTurn, size: 21 });
  text(ctx, 'or press Enter', 1151, 590, 12.5, DIM, 'center', '400');
  drawCardBack(ctx, 1064, 606, 46, 66);
  text(ctx, `${duel.player.deck.length}`, 1087, 640, 19, '#ffffff', 'center');
  text(ctx, 'YOUR DECK', 1122, 624, 12, DIM, 'left');
  text(ctx, `${duel.player.hand.length} in hand`, 1122, 646, 12.5, INK, 'left', '400');
  button(ctx, hits, 'help', 1052, 676, 94, 28, 'HELP (H)', { size: 13 });
  button(ctx, hits, 'restart', 1156, 676, 94, 28, 'NEW RUN', { size: 13 });

  // Hand: big readable cards along the bottom centre.
  const hand = duel.player.hand;
  const cw = 126; const ch = 168;
  const overlap = hand.length > 6 ? 92 : hand.length > 5 ? 104 : 132;
  const totalW = hand.length ? overlap * (hand.length - 1) + cw : 0;
  const hx = W / 2 - totalW / 2;
  text(ctx, 'YOUR HAND — click a card, then a lane', W / 2, 510, 13, DIM, 'center');
  hand.forEach((id, i) => {
    const x = hx + i * overlap;
    const y = 694 - ch;
    const playable = myTurn && CARDS[id].cost <= duel.player.ink
      && (CARDS[id].kind !== 'creature' || duel.player.board.some((c) => !c));
    const box = drawCard(ctx, id, x, y, cw, ch, {
      selected: ui.selectedHand === i,
      playable,
      dim: myTurn && !playable,
      lift: ui.hoverHand === i ? 10 : ui.selectedHand === i ? 14 : 0,
    });
    text(ctx, String(i + 1), box.x + box.w / 2, box.y + box.h + 11, 12, DIM, 'center');
    hits.push({ id: 'hand', index: i, x: box.x, y: box.y, w: box.w, h: box.h });
  });
  if (!hand.length) text(ctx, 'Your hand is empty — END TURN to draw.', W / 2, 620, 17, DIM, 'center');

  drawFloaters(ctx, ui);
  if (ui.help) drawHelp(ctx, hits);
}

function drawSlot(ctx, hits, creature, x, y, lane, side, ui) {
  const w = LANE_W; const h = 122;
  if (!creature) {
    rr(ctx, x, y, w, h, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fill();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = 'rgba(243,233,210,0.35)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, side === 'player' ? 'empty lane' : 'open lane', x + w / 2, y + h / 2, 14, 'rgba(184,171,141,0.8)', 'center', '400');
    hits.push({ id: 'slot', side, lane, x, y, w, h });
    return;
  }
  const def = CARDS[creature.cardId];
  const s = SUITS[def.suit];
  rr(ctx, x, y, w, h, 12);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#f7ecd2');
  g.addColorStop(1, '#e0cda2');
  ctx.fillStyle = g;
  ctx.fill();
  const isAttacker = side === 'player' && ui.attackLane === lane;
  const isTarget = side === 'foe' && ui.attackLane !== null;
  ctx.strokeStyle = isAttacker ? '#9fd8a8' : isTarget ? '#ff8a6a' : s.dark;
  ctx.lineWidth = isAttacker || isTarget ? 4 : 2.5;
  ctx.stroke();
  rr(ctx, x + 4, y + 4, w - 8, 30, 8);
  ctx.fillStyle = s.color;
  ctx.fill();
  text(ctx, def.name.toUpperCase(), x + w / 2, y + 20, 15.5, '#fff7e0', 'center');
  drawArt(ctx, def.art, x + 8, y + 38, 74, 54, def.suit);
  // Keyword chips beside the art.
  let chipY = y + 48;
  for (const kw of creature.kw) {
    rr(ctx, x + 88, chipY - 11, 80, 22, 11);
    ctx.fillStyle = s.dark;
    ctx.fill();
    text(ctx, kw.toUpperCase(), x + 128, chipY + 1, 12, '#fff7e0', 'center');
    chipY += 26;
  }
  if (!creature.kw.length) text(ctx, SUITS[def.suit].name, x + 128, y + 62, 13, '#7a5c2e', 'center', '400');
  // Power / Guard, big.
  ctx.beginPath(); ctx.arc(x + 24, y + h - 20, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#a83a2a'; ctx.fill();
  ctx.strokeStyle = '#ffd9c9'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(creature.power), x + 24, y + h - 19, 21, '#ffffff', 'center');
  const hurt = creature.guard < creature.maxGuard;
  ctx.beginPath();
  ctx.moveTo(x + w - 24, y + h - 38);
  ctx.lineTo(x + w - 7, y + h - 31);
  ctx.lineTo(x + w - 9, y + h - 13);
  ctx.lineTo(x + w - 24, y + h - 4);
  ctx.lineTo(x + w - 39, y + h - 13);
  ctx.lineTo(x + w - 41, y + h - 31);
  ctx.closePath();
  ctx.fillStyle = hurt ? '#8a5a1d' : '#2e6b46';
  ctx.fill();
  ctx.strokeStyle = '#d9f2df'; ctx.stroke();
  text(ctx, String(creature.guard), x + w - 24, y + h - 21, 20, '#ffffff', 'center');
  // Cost orb.
  ctx.beginPath(); ctx.arc(x + 16, y + 16, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#1d4e79'; ctx.fill();
  ctx.strokeStyle = '#bfe0f5'; ctx.lineWidth = 1.8; ctx.stroke();
  text(ctx, String(def.cost), x + 16, y + 17, 16, '#ffffff', 'center');
  if (side === 'player' && creature.ready && !ui.duelOver) {
    text(ctx, 'READY ⚔', x + w / 2, y + h - 20, 13, '#2e6b46', 'center');
  } else if (side === 'player' && creature.justPlayed) {
    text(ctx, 'summoned', x + w / 2, y + h - 20, 12, '#7a5c2e', 'center', '400');
  }
  hits.push({ id: 'slot', side, lane, x, y, w, h });
}

function drawFloaters(ctx, ui) {
  for (const f of ui.floaters) {
    const a = Math.max(0, 1 - f.age / 1.4);
    ctx.globalAlpha = a;
    text(ctx, f.text, f.x, f.y - f.age * 42, 26, f.color, 'center');
    ctx.globalAlpha = 1;
  }
}

function drawHelp(ctx, hits) {
  ctx.fillStyle = 'rgba(6,12,22,0.78)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 110, 600, 500);
  text(ctx, 'HOW TO DUEL', W / 2, 152, 30, GOLD, 'center');
  const rows = [
    'Three lanes. One creature per lane, per side.',
    'Ink grows by 1 each round (to 7) and refills.',
    'Click a card, then a lane to play it. Spells ask for a target.',
    'Click a READY creature, then the enemy across — or the hero',
    'when the lane is open. Leap jumps a blocker.',
    'Guard: while one stands, the hero cannot be struck.',
    'Creatures deal Power to each other at once; Guard is health.',
    'Thorn bites back 1. Swift attacks at once.',
    'Reduce the Keeper to 0 life. Win three duels, drafting a',
    'card after each, to claim the lantern. Fall once and the',
    'run ends. Empty deck? Fatigue bites harder each draw.',
    '',
    'Keys: 1–7 card · A/S/D lane · Tab attacker · Enter end turn',
  ];
  let y = 196;
  for (const row of rows) {
    text(ctx, row, W / 2, y, 16.5, INK, 'center', '400');
    y += 27;
  }
  button(ctx, hits, 'help', W / 2 - 90, 540, 180, 46, 'CLOSE (H)', { primary: true });
}

function drawTitle(ctx, run, ui, hits, t) {
  text(ctx, '✦', W / 2, 92, 34, GOLD, 'center');
  text(ctx, 'LANTERN TIDE', W / 2, 150, 84, INK, 'center');
  text(ctx, 'A THREE-LANE CARD DUEL AGAINST THE KEEPERS OF THE DROWNED COURT',
    W / 2, 204, 17, DIM, 'center');
  // Sample hand, fanned, so the first glance reads "card game".
  const sample = ['rider', 'warden', 'roc', 'oracle', 'duelist'];
  sample.forEach((id, i) => {
    const x = W / 2 - 330 + i * 138;
    const y = 248 + Math.abs(i - 2) * 14;
    drawCard(ctx, id, x, y, 126, 168, { lift: Math.sin(t * 1.4 + i) * 3 });
  });
  const bullets = [
    'Play creatures into three lanes — Reef, Grove, Cinder.',
    'Guard walls the hero. Leap jumps it. Thorn bites back.',
    'Beat Wren, Sister Bramble and the Drowned King; draft after each win.',
  ];
  let y = 478;
  for (const b of bullets) {
    text(ctx, b, W / 2, y, 18, INK, 'center', '400');
    y += 30;
  }
  button(ctx, hits, 'start', W / 2 - 150, 578, 300, 60, 'BEGIN THE DUEL ▸', { primary: true, size: 22 });
  text(ctx, 'Mouse or keys 1–7 · A/S/D · Enter · H for help · works offline',
    W / 2, 668, 14, DIM, 'center', '400');
}

function drawDraft(ctx, run, ui, hits) {
  text(ctx, 'THE KEEPER FALLS', W / 2, 104, 46, GOLD, 'center');
  text(ctx, `Life restored to ${run.playerHp}. Draft one card into your deck (${run.playerDeck.length} cards), then face ${KEEPERS[run.matchIndex + 1].name}.`,
    W / 2, 150, 18, INK, 'center', '400');
  run.draftChoices.forEach((id, i) => {
    const x = W / 2 - 330 + i * 240;
    const box = drawCard(ctx, id, x, 210, 180, 252, { selected: ui.hoverDraft === i, lift: ui.hoverDraft === i ? 12 : 0 });
    hits.push({ id: 'draft', index: i, x: box.x, y: box.y, w: box.w, h: box.h });
    text(ctx, `Press ${i + 1}`, x + 90, 492, 15, DIM, 'center', '400');
  });
  text(ctx, `Score ${run.score} · Wins ${run.wins}/3`, W / 2, 560, 18, DIM, 'center');
}

function drawEnd(ctx, run, ui, hits, won) {
  const duel = run.duel;
  if (won) {
    // Lantern rays.
    ctx.save();
    ctx.translate(W / 2, 210);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.fillStyle = 'rgba(255,205,100,0.13)';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(340, -26); ctx.lineTo(340, 26);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    drawArt(ctx, 'lantern', W / 2 - 62, 128, 124, 124, 'lantern');
    text(ctx, 'VICTORY — THE LANTERN IS LIT', W / 2, 310, 52, GOLD, 'center');
    text(ctx, 'Wren, Sister Bramble and the Drowned King all yield the table.',
      W / 2, 356, 19, INK, 'center', '400');
  } else {
    ctx.fillStyle = 'rgba(10,8,18,0.45)';
    ctx.fillRect(0, 0, W, H);
    drawArt(ctx, 'wave', W / 2 - 62, 110, 124, 124, 'tide');
    text(ctx, 'DEFEAT — THE TIDE TAKES THE LANTERN', W / 2, 292, 44, '#d98a7a', 'center');
    text(ctx, `${duel.keeper.name} keeps the far side of the table.`,
      W / 2, 338, 19, INK, 'center', '400');
  }
  panel(ctx, W / 2 - 260, 392, 520, 148);
  const rows = [
    ['Duels won', `${run.wins} / 3`],
    ['Final life', `${Math.max(0, duel.player.hp)} / ${duel.player.maxHp}`],
    ['Rounds played', String(run.totalTurns)],
    ['Deck size', String(run.playerDeck.length)],
    ['SCORE', String(run.score)],
  ];
  let y = 420;
  for (const [k, v] of rows) {
    text(ctx, k, W / 2 - 220, y, 17, DIM, 'left', '400');
    text(ctx, v, W / 2 + 220, y, 17, k === 'SCORE' ? GOLD : INK, 'right');
    y += 27;
  }
  button(ctx, hits, 'restart', W / 2 - 150, 572, 300, 58, won ? 'DUEL AGAIN ▸' : 'TRY AGAIN ▸',
    { primary: true, size: 21 });
}

export function drawFrame(ctx, run, ui, t) {
  const hits = [];
  drawTable(ctx, t);
  ui.duelOver = Boolean(run.duel?.over);
  if (run.screen === 'title') drawTitle(ctx, run, ui, hits, t);
  else if (run.screen === 'duel') drawDuel(ctx, run, ui, hits, t);
  else if (run.screen === 'draft') drawDraft(ctx, run, ui, hits);
  else if (run.screen === 'victory') drawEnd(ctx, run, ui, hits, true);
  else if (run.screen === 'defeat') drawEnd(ctx, run, ui, hits, false);
  return hits;
}

export { LANE_X, LANE_W };
