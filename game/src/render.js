// The Umbrella Mender, renderer: every scene is painted from canvas primitives —
// dusk gradients, warm lantern glow, wet cobbles, rain — no external art. All motion
// reads state.time, so a staged shot is the same picture on every run.
import {
  DIALOGUE_BOX, HEIGHT, INVENTORY_STRIP, ITEM_GEAR, ITEM_MENDED, ITEM_OIL,
  ITEM_THREAD, ITEM_UMBRELLA, SLOT_GAP, SLOT_SIZE, WIDTH,
} from './config.js';
import { HOTSPOTS, ITEMS } from './data.js';
import { hotspotActive, hotspotAt, objective, rainDrops, ripples } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glow(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function sky(ctx, top, mid, bottom, horizonY) {
  const g = ctx.createLinearGradient(0, 0, 0, horizonY);
  g.addColorStop(0, top);
  g.addColorStop(0.62, mid);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WIDTH, horizonY);
}

function lantern(ctx, x, y, s, lit, t) {
  const flicker = lit ? 0.85 + 0.15 * Math.sin(t * 3 + x) : 0.25;
  if (lit) glow(ctx, x, y, s * 2.6, '#ffb347', 0.5 * flicker);
  ctx.fillStyle = lit ? '#ff9d5c' : '#8a6a58';
  ctx.beginPath();
  ctx.ellipse(x, y, s * 0.62, s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = lit ? '#d96f2e' : '#5d4638';
  ctx.lineWidth = 1.5;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, s * 0.62 * Math.abs(Math.cos(i * 0.32)), s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(x - s * 0.2, y - s - 4, s * 0.4, 6);
  ctx.fillRect(x - s * 0.2, y + s - 2, s * 0.4, 6);
}

function stringLanterns(ctx, y0, y1, lit, t) {
  ctx.strokeStyle = '#2a2138';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(60, y0);
  ctx.quadraticCurveTo(WIDTH / 2, y1, WIDTH - 60, y0);
  ctx.stroke();
  for (let i = 0; i < 6; i += 1) {
    const f = i / 5;
    const x = 60 + f * (WIDTH - 120);
    const y = (1 - f) * (1 - f) * y0 + 2 * (1 - f) * f * y1 + f * f * y0;
    lantern(ctx, x, y + 26, 15 + hash(i + 40) * 6, lit, t);
  }
}

function rain(ctx, state, width, height) {
  ctx.strokeStyle = 'rgba(190,205,235,0.4)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const d of rainDrops(110, state.time, width, height)) {
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - 2, d.y + d.len);
  }
  ctx.stroke();
}

function drawMilo(ctx, x, y, s) {
  // Milo, the mender: green coat, flat cap, warm scarf.
  ctx.fillStyle = '#2e5d43';
  ctx.beginPath();
  ctx.moveTo(x - 13 * s, y);
  ctx.quadraticCurveTo(x - 15 * s, y - 34 * s, x - 8 * s, y - 38 * s);
  ctx.lineTo(x + 8 * s, y - 38 * s);
  ctx.quadraticCurveTo(x + 15 * s, y - 34 * s, x + 13 * s, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1d3d2b';
  ctx.fillRect(x - 13 * s, y - 2 * s, 5 * s, 14 * s);
  ctx.fillRect(x + 8 * s, y - 2 * s, 5 * s, 14 * s);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(x - 9 * s, y - 38 * s, 18 * s, 5 * s);
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath();
  ctx.arc(x, y - 46 * s, 9 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e5d43';
  ctx.beginPath();
  ctx.arc(x, y - 50 * s, 9.5 * s, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 10 * s, y - 51 * s, 20 * s, 3 * s);
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.arc(x - 3.5 * s, y - 46 * s, 1.2 * s, 0, Math.PI * 2);
  ctx.arc(x + 3.5 * s, y - 46 * s, 1.2 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawMayor(ctx, x, y, s, holding) {
  // Mayor Bramble: plum coat, round belly, top hat, white moustache.
  ctx.fillStyle = '#5b2d4e';
  ctx.beginPath();
  ctx.moveTo(x - 17 * s, y);
  ctx.quadraticCurveTo(x - 22 * s, y - 40 * s, x - 10 * s, y - 46 * s);
  ctx.lineTo(x + 10 * s, y - 46 * s);
  ctx.quadraticCurveTo(x + 22 * s, y - 40 * s, x + 17 * s, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3d1e33';
  ctx.fillRect(x - 17 * s, y - 2 * s, 6 * s, 16 * s);
  ctx.fillRect(x + 11 * s, y - 2 * s, 6 * s, 16 * s);
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath();
  ctx.arc(x, y - 54 * s, 10 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a2138';
  ctx.fillRect(x - 9 * s, y - 74 * s, 18 * s, 16 * s);
  ctx.fillRect(x - 14 * s, y - 60 * s, 28 * s, 4 * s);
  ctx.fillStyle = '#f2ede4';
  ctx.beginPath();
  ctx.ellipse(x, y - 50 * s, 7 * s, 2.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.arc(x - 4 * s, y - 56 * s, 1.3 * s, 0, Math.PI * 2);
  ctx.arc(x + 4 * s, y - 56 * s, 1.3 * s, 0, Math.PI * 2);
  ctx.fill();
  if (holding) {
    // The broken umbrella, drooping in his hand.
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(x + 18 * s, y - 30 * s);
    ctx.lineTo(x + 26 * s, y + 6 * s);
    ctx.stroke();
    ctx.fillStyle = '#7a6a55';
    ctx.beginPath();
    ctx.moveTo(x + 26 * s, y - 34 * s);
    ctx.quadraticCurveTo(x + 12 * s, y - 22 * s, x + 16 * s, y - 6 * s);
    ctx.quadraticCurveTo(x + 26 * s, y - 14 * s, x + 40 * s, y - 8 * s);
    ctx.quadraticCurveTo(x + 34 * s, y - 24 * s, x + 26 * s, y - 34 * s);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCat(ctx, x, y, s) {
  ctx.fillStyle = '#3a3a44';
  ctx.beginPath();
  ctx.ellipse(x, y, 14 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 6 * s, y - 13 * s, 8 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 1 * s, y - 19 * s);
  ctx.lineTo(x + 3 * s, y - 26 * s);
  ctx.lineTo(x + 7 * s, y - 20 * s);
  ctx.moveTo(x + 9 * s, y - 20 * s);
  ctx.lineTo(x + 12 * s, y - 26 * s);
  ctx.lineTo(x + 14 * s, y - 19 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3a3a44';
  ctx.lineWidth = 3.5 * s;
  ctx.beginPath();
  ctx.moveTo(x - 12 * s, y + 6 * s);
  ctx.quadraticCurveTo(x - 22 * s, y - 2 * s, x - 16 * s, y - 12 * s);
  ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(x + 4 * s, y - 14 * s, 1.4 * s, 0, Math.PI * 2);
  ctx.arc(x + 9 * s, y - 14 * s, 1.4 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawUmbrellaIcon(ctx, x, y, s, color, broken) {
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 2.5 * s;
  ctx.beginPath();
  ctx.moveTo(x, y + 12 * s);
  ctx.lineTo(x, y - 12 * s);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  if (broken) {
    ctx.moveTo(x - 16 * s, y - 6 * s);
    ctx.quadraticCurveTo(x - 8 * s, y - 16 * s, x, y - 12 * s);
    ctx.quadraticCurveTo(x + 6 * s, y - 20 * s, x + 14 * s, y - 8 * s);
    ctx.quadraticCurveTo(x + 6 * s, y - 4 * s, x, y - 6 * s);
    ctx.quadraticCurveTo(x - 8 * s, y - 2 * s, x - 16 * s, y - 6 * s);
  } else {
    ctx.moveTo(x - 17 * s, y - 4 * s);
    ctx.quadraticCurveTo(x, y - 20 * s, x + 17 * s, y - 4 * s);
    ctx.quadraticCurveTo(x + 8 * s, y - 1 * s, x, y - 4 * s);
    ctx.quadraticCurveTo(x - 8 * s, y - 1 * s, x - 17 * s, y - 4 * s);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(x, y - 14 * s, 2 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawItemIcon(ctx, item, x, y, s) {
  if (item === ITEM_UMBRELLA) drawUmbrellaIcon(ctx, x, y, s, '#8a5a3b', true);
  else if (item === ITEM_MENDED) drawUmbrellaIcon(ctx, x, y, s, '#e8b13c', false);
  else if (item === ITEM_GEAR) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(x, y, 11 * s, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillRect(x + Math.cos(a) * 10 * s - 2.5 * s, y + Math.sin(a) * 10 * s - 2.5 * s, 5 * s, 5 * s);
    }
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.arc(x, y, 4 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === ITEM_THREAD) {
    ctx.fillStyle = '#e8dcc8';
    ctx.fillRect(x - 8 * s, y - 12 * s, 16 * s, 24 * s);
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(x - 8 * s, y - 8 * s, 16 * s, 16 * s);
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(x + 8 * s, y + 8 * s);
    ctx.quadraticCurveTo(x + 16 * s, y + 14 * s, x + 10 * s, y + 18 * s);
    ctx.stroke();
  } else if (item === ITEM_OIL) {
    ctx.fillStyle = '#4a7a8c';
    rr(ctx, x - 11 * s, y - 8 * s, 22 * s, 18 * s, 4 * s);
    ctx.fill();
    ctx.fillStyle = '#35606e';
    ctx.fillRect(x - 4 * s, y - 16 * s, 8 * s, 9 * s);
    ctx.strokeStyle = '#35606e';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(x + 10 * s, y - 4 * s);
    ctx.lineTo(x + 17 * s, y - 12 * s);
    ctx.stroke();
  }
}

function drawStreet(state, ctx, t) {
  sky(ctx, '#262348', '#6e4468', '#e8a35c', 330);
  // Distant rooftops.
  ctx.fillStyle = '#241f3d';
  ctx.fillRect(0, 250, WIDTH, 90);
  for (let i = 0; i < 9; i += 1) {
    const x = 30 + i * 140 + hash(i + 11) * 40;
    ctx.beginPath();
    ctx.moveTo(x, 250);
    ctx.lineTo(x + 55, 210 + hash(i + 21) * 20);
    ctx.lineTo(x + 110, 250);
    ctx.closePath();
    ctx.fill();
    if (hash(i + 31) > 0.5) ctx.fillRect(x + 70, 215, 12, 30);
  }
  // Warm windows in the distance.
  for (let i = 0; i < 14; i += 1) {
    ctx.fillStyle = 'rgba(255,190,110,0.75)';
    ctx.fillRect(60 + hash(i + 51) * 1160, 268 + hash(i + 61) * 46, 10, 12);
  }
  // Shop (left) and tailor (right).
  ctx.fillStyle = '#6b4a3a';
  ctx.fillRect(30, 180, 250, 380);
  ctx.fillStyle = '#5a3d4d';
  ctx.fillRect(1000, 180, 250, 380);
  ctx.fillStyle = '#3a2c22';
  ctx.fillRect(30, 180, 250, 14);
  ctx.fillRect(1000, 180, 250, 14);
  // Glowing shop windows.
  for (const [wx, wy] of [[60, 230], [180, 230], [1030, 230], [1150, 230]]) {
    glow(ctx, wx + 25, wy + 30, 70, '#ffb347', 0.35);
    ctx.fillStyle = '#ffca7a';
    ctx.fillRect(wx, wy, 50, 60);
    ctx.strokeStyle = '#3a2c22';
    ctx.lineWidth = 3;
    ctx.strokeRect(wx, wy, 50, 60);
    ctx.beginPath();
    ctx.moveTo(wx + 25, wy);
    ctx.lineTo(wx + 25, wy + 60);
    ctx.moveTo(wx, wy + 30);
    ctx.lineTo(wx + 50, wy + 30);
    ctx.stroke();
  }
  // Shop sign.
  ctx.fillStyle = '#2a2138';
  rr(ctx, 55, 140, 200, 34, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText("MILO'S UMBRELLAS", 155, 163);
  // Awning over the Mayor, on two posts so it does not float.
  ctx.fillStyle = '#3a2c22';
  ctx.fillRect(782, 292, 7, 180);
  ctx.fillRect(933, 292, 7, 180);
  ctx.fillStyle = '#7a3b3b';
  ctx.beginPath();
  ctx.moveTo(780, 260);
  ctx.lineTo(940, 260);
  ctx.lineTo(950, 292);
  ctx.lineTo(770, 292);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8dcc8';
  for (let i = 0; i < 5; i += 1) ctx.fillRect(784 + i * 34, 260, 15, 32);
  // Cobbles.
  const ground = ctx.createLinearGradient(0, 340, 0, 636);
  ground.addColorStop(0, '#3d3a55');
  ground.addColorStop(1, '#232038');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 340, WIDTH, 296);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  for (let row = 0; row < 7; row += 1) {
    for (let col = 0; col < 16; col += 1) {
      const x = col * 82 + (row % 2) * 41;
      const y = 350 + row * 40;
      ctx.beginPath();
      ctx.ellipse(x + 40, y + 18, 38, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Puddle with lantern reflections.
  ctx.fillStyle = 'rgba(90,110,160,0.5)';
  ctx.beginPath();
  ctx.ellipse(710, 595, 95, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,180,90,0.35)';
  ctx.fillRect(660, 578, 8, 34);
  ctx.fillRect(700, 580, 6, 30);
  ctx.fillRect(745, 578, 7, 32);
  for (const r of ripples(710, 595, t)) {
    ctx.strokeStyle = `rgba(200,215,245,${r.a})`;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Gutter glint.
  if (!state.flags.gearTaken) {
    const tw = 0.6 + 0.4 * Math.sin(t * 4);
    glow(ctx, 600, 612, 22, '#ffd98a', 0.7 * tw);
    ctx.fillStyle = '#ffe9ad';
    ctx.beginPath();
    ctx.arc(600, 612, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1c1930';
  ctx.fillRect(0, 560, WIDTH, 8);
  // Door, crate, figures.
  ctx.fillStyle = '#4a2e1c';
  ctx.fillRect(95, 300, 90, 260);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(103, 308, 74, 244);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(170, 430, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(290, 520, 90, 42);
  ctx.fillRect(298, 505, 74, 16);
  ctx.fillStyle = '#4a2e1c';
  ctx.fillRect(1060, 300, 90, 260);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(1068, 308, 74, 244);
  stringLanterns(ctx, 56, 120, true, t);
  drawCat(ctx, 335, 505, 1);
  drawMayor(ctx, 860, 540, 1, !state.flags.metMayor);
  drawMilo(ctx, 235, 545, 1);
  rain(ctx, state, WIDTH, 636);
}

function drawWorkshop(state, ctx, t) {
  // Walls and floor.
  const wall = ctx.createLinearGradient(0, 0, 0, 500);
  wall.addColorStop(0, '#7a5236');
  wall.addColorStop(1, '#5a3a26');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, WIDTH, 500);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  for (let y = 60; y < 500; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#4a2e1c';
  ctx.fillRect(0, 500, WIDTH, 136);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  for (let x = 0; x < WIDTH; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 500);
    ctx.lineTo(x - 20, 636);
    ctx.stroke();
  }
  // Hanging lamp.
  ctx.strokeStyle = '#2a2138';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(640, 0);
  ctx.lineTo(640, 52);
  ctx.stroke();
  glow(ctx, 640, 78, 190, '#ffb347', 0.4);
  lantern(ctx, 640, 78, 22, true, t);
  // Window with rain outside.
  ctx.fillStyle = '#2a2138';
  ctx.fillRect(512, 72, 216, 196);
  ctx.fillStyle = '#2e3a5c';
  ctx.fillRect(522, 82, 196, 176);
  ctx.strokeStyle = 'rgba(190,205,235,0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const d of rainDrops(26, t, 196, 176)) {
    ctx.moveTo(522 + d.x, 82 + d.y);
    ctx.lineTo(522 + d.x - 2, 82 + d.y + d.len);
  }
  ctx.stroke();
  ctx.strokeStyle = '#2a2138';
  ctx.lineWidth = 6;
  ctx.strokeRect(522, 82, 196, 176);
  ctx.beginPath();
  ctx.moveTo(620, 82);
  ctx.lineTo(620, 258);
  ctx.moveTo(522, 170);
  ctx.lineTo(718, 170);
  ctx.stroke();
  // Umbrella rack.
  ctx.fillStyle = '#3a2c22';
  ctx.fillRect(150, 180, 10, 300);
  ctx.fillRect(110, 470, 90, 10);
  for (let i = 0; i < 4; i += 1) {
    const x = 118 + i * 34;
    const colors = ['#c0392b', '#2e7a6e', '#d9a441', '#5b6abf'];
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 190);
    ctx.lineTo(x, 300);
    ctx.stroke();
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.moveTo(x - 10, 300);
    ctx.quadraticCurveTo(x, 200, x + 10, 300);
    ctx.closePath();
    ctx.fill();
  }
  // Shelf with jars and the oil can.
  ctx.fillStyle = '#4a2e1c';
  ctx.fillRect(1000, 190, 180, 12);
  ctx.fillRect(1000, 290, 180, 12);
  const jarColors = ['#7ab86e', '#c96a5e', '#5b8abf', '#d9a441'];
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = jarColors[i];
    rr(ctx, 1012 + i * 44, 150, 30, 40, 6);
    ctx.fill();
  }
  ctx.fillStyle = '#8a7a5c';
  rr(ctx, 1012, 252, 30, 38, 6);
  ctx.fill();
  if (!state.flags.oilTaken) {
    drawItemIcon(ctx, ITEM_OIL, 1140, 268, 1.4);
    glow(ctx, 1140, 268, 30, '#ffd98a', 0.35 + 0.2 * Math.sin(t * 3));
  }
  // Stove.
  ctx.fillStyle = '#232028';
  rr(ctx, 905, 430, 130, 120, 16);
  ctx.fill();
  ctx.fillStyle = '#1a1820';
  ctx.fillRect(958, 340, 24, 96);
  glow(ctx, 970, 490, 60, '#ff7a3c', 0.5);
  ctx.fillStyle = '#ff8c42';
  rr(ctx, 940, 470, 60, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(970, 487, 10, 0, Math.PI * 2);
  ctx.fill();
  // Ladder and hatch (kept clear of the clock pill at the top right).
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(1150, 230);
  ctx.lineTo(1150, 134);
  ctx.moveTo(1230, 230);
  ctx.lineTo(1230, 134);
  ctx.stroke();
  ctx.lineWidth = 5;
  for (let y = 152; y < 230; y += 32) {
    ctx.beginPath();
    ctx.moveTo(1150, y);
    ctx.lineTo(1230, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#1c1930';
  ctx.fillRect(1136, 100, 108, 34);
  ctx.fillStyle = '#2e3a5c';
  ctx.fillRect(1142, 106, 96, 22);
  // Door back to the street.
  ctx.fillStyle = '#4a2e1c';
  ctx.fillRect(44, 376, 102, 204);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(52, 384, 86, 188);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(128, 430, 5, 0, Math.PI * 2);
  ctx.fill();
  // Workbench.
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(430, 470, 420, 16);
  ctx.fillStyle = '#4a2e1c';
  ctx.fillRect(448, 486, 16, 90);
  ctx.fillRect(816, 486, 16, 90);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(430, 440, 420, 34);
  // Tools on the bench.
  ctx.fillStyle = '#8a8f98';
  ctx.fillRect(460, 452, 44, 8);
  ctx.fillRect(478, 440, 10, 20);
  ctx.strokeStyle = '#c0c5cc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(790, 452, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(790, 452);
  ctx.lineTo(806, 436);
  ctx.moveTo(790, 452);
  ctx.lineTo(774, 436);
  ctx.stroke();
  // Milo stands behind the bench, left of the umbrella, so both read clearly.
  drawMilo(ctx, 570, 440, 1.05);
  // The umbrella on the bench, torn or mended. (The HUD carries the repair count,
  // so no text is painted here — the dialogue box would cover it.)
  if (state.inventory.includes(ITEM_UMBRELLA)) {
    drawUmbrellaIcon(ctx, 700, 420, 3.0, '#b08a5a', true);
  } else if (state.inventory.includes(ITEM_MENDED)) {
    drawUmbrellaIcon(ctx, 700, 420, 3.0, '#e8b13c', false);
    glow(ctx, 700, 410, 70, '#ffd98a', 0.45);
  }
}

function drawRooftop(state, ctx, t) {
  sky(ctx, '#2e2450', '#8a4a68', '#e8a35c', 420);
  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 26; i += 1) {
    ctx.globalAlpha = 0.3 + 0.6 * hash(i + 71);
    ctx.fillRect(40 + hash(i + 81) * 1200, 20 + hash(i + 91) * 180, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Crescent moon.
  ctx.fillStyle = '#f2e6c8';
  ctx.beginPath();
  ctx.arc(1120, 110, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e2450';
  ctx.beginPath();
  ctx.arc(1132, 102, 26, 0, Math.PI * 2);
  ctx.fill();
  // Far rooftops.
  ctx.fillStyle = '#2c2745';
  for (let i = 0; i < 6; i += 1) {
    const x = 20 + i * 220;
    ctx.beginPath();
    ctx.moveTo(x, 420);
    ctx.lineTo(x + 80, 360 + hash(i + 15) * 30);
    ctx.lineTo(x + 170, 420);
    ctx.closePath();
    ctx.fill();
  }
  // Near roof planes.
  ctx.fillStyle = '#3c3f5c';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(560, 430);
  ctx.lineTo(560, 636);
  ctx.lineTo(0, 636);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#343752';
  ctx.beginPath();
  ctx.moveTo(720, 440);
  ctx.lineTo(1280, 470);
  ctx.lineTo(1280, 636);
  ctx.lineTo(720, 636);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  for (let i = 0; i < 8; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, 480 + i * 20);
    ctx.lineTo(560, 444 + i * 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(720, 452 + i * 20);
    ctx.lineTo(1280, 480 + i * 20);
    ctx.stroke();
  }
  // Chimneys with smoke.
  for (const [cx, cy] of [[180, 400], [980, 410]]) {
    ctx.fillStyle = '#2c2745';
    ctx.fillRect(cx, cy, 44, 90);
    ctx.fillStyle = 'rgba(220,220,235,0.35)';
    for (let i = 0; i < 3; i += 1) {
      const phase = (t * 0.25 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(cx + 22 + Math.sin(phase * 5) * 12, cy - phase * 90, 6 + phase * 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Parade pole, with a pennant until the umbrella takes its place.
  ctx.fillStyle = '#4a2e1c';
  ctx.fillRect(636, 150, 10, 420);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(641, 146, 9, 0, Math.PI * 2);
  ctx.fill();
  if (!state.flags.umbrellaHung) {
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(646, 158);
    ctx.lineTo(686, 168);
    ctx.lineTo(646, 180);
    ctx.closePath();
    ctx.fill();
  }
  if (state.flags.umbrellaHung) {
    glow(ctx, 641, 220, 120, '#ffb347', 0.6);
    drawUmbrellaIcon(ctx, 641, 220, 3.4, '#e8b13c', false);
  }
  stringLanterns(ctx, 60, 130, state.lanternsLit, t);
  // Crowd below, in the lane.
  ctx.fillStyle = '#241f3d';
  ctx.fillRect(0, 560, 520, 76);
  for (let i = 0; i < 12; i += 1) {
    const x = 30 + i * 40 + hash(i + 5) * 12;
    ctx.fillStyle = '#171226';
    ctx.beginPath();
    ctx.arc(x, 596, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 8, 604, 16, 26);
    if (hash(i + 25) > 0.4) {
      glow(ctx, x + 14, 588, 14, '#ffb347', 0.7);
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(x + 14, 588, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Roof hatch.
  ctx.fillStyle = '#2c2745';
  rr(ctx, 1140, 500, 110, 100, 8);
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 3;
  ctx.strokeRect(1152, 512, 86, 76);
  drawMilo(ctx, 1090, 560, 1);
  rain(ctx, state, WIDTH, 560);
  if (state.won) drawFireworks(ctx, t);
}

function drawFireworks(ctx, t) {
  const colors = ['#ffd98a', '#ff8c42', '#7ab8c9', '#ff6b81', '#a8e6a1'];
  for (let i = 0; i < 6; i += 1) {
    const cx = 180 + hash(i + 101) * 920;
    const cy = 70 + hash(i + 111) * 190;
    const phase = (t * 0.45 + i * 0.23) % 1;
    if (phase > 0.75) continue;
    const r = phase * 64;
    const a = 1 - phase / 0.75;
    ctx.strokeStyle = colors[i % colors.length];
    ctx.globalAlpha = a;
    ctx.lineWidth = 2;
    for (let s = 0; s < 12; s += 1) {
      const ang = (s / 12) * Math.PI * 2 + i;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r * 0.4, cy + Math.sin(ang) * r * 0.4);
      ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function drawHud(state, ctx, hover) {
  const obj = objective(state);
  // Objective, top left.
  ctx.fillStyle = 'rgba(20,14,30,0.72)';
  rr(ctx, 16, 14, 430, 46, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(obj.text, 30, 33);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e8dcc8';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`${obj.done}/${obj.total}`, 432, 33);
  ctx.textAlign = 'left';
  // Repair dots.
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < obj.done ? '#ffd98a' : 'rgba(232,220,200,0.35)';
    ctx.beginPath();
    ctx.arc(30 + i * 20, 50, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Clock, top right.
  const secs = Math.floor(state.time);
  const clock = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  ctx.fillStyle = 'rgba(20,14,30,0.72)';
  rr(ctx, WIDTH - 176, 14, 160, 46, 10);
  ctx.fill();
  ctx.fillStyle = '#e8dcc8';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${clock}   M: sound`, WIDTH - 30, 33);
  ctx.textAlign = 'left';
  // Hotspot glow rings.
  const pulse = 0.5 + 0.5 * Math.sin(state.time * 3.2);
  for (const spot of HOTSPOTS[state.scene]) {
    if (!hotspotActive(state, spot)) continue;
    const cx = spot.x + spot.w / 2;
    const cy = spot.y + spot.h / 2;
    const r = 12 + pulse * 5;
    ctx.strokeStyle = `rgba(255,217,138,${0.55 + 0.35 * pulse})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hover label.
  if (hover && hover.x >= 0 && state.scene) {
    const spot = hotspotAt(state, hover.x, hover.y);
    if (spot) {
      ctx.font = '15px Georgia, serif';
      const w = ctx.measureText(spot.label).width + 24;
      const x = Math.max(8, Math.min(WIDTH - w - 8, hover.x - w / 2));
      const y = Math.max(70, hover.y - 44);
      ctx.fillStyle = 'rgba(20,14,30,0.88)';
      rr(ctx, x, y, w, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#ffd98a';
      ctx.textAlign = 'center';
      ctx.fillText(spot.label, x + w / 2, y + 20);
      ctx.textAlign = 'left';
    }
  }
  // Toast (suppressed while a dialogue box is open — the box owns that space).
  if (state.toast && !state.dialogue) {
    const remain = state.toast.until - state.time;
    const alpha = Math.min(1, remain / 0.6);
    ctx.globalAlpha = alpha;
    ctx.font = 'italic 16px Georgia, serif';
    const w = Math.min(760, ctx.measureText(state.toast.text).width + 36);
    ctx.fillStyle = 'rgba(20,14,30,0.85)';
    rr(ctx, (WIDTH - w) / 2, 596, w, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#f2e6c8';
    ctx.textAlign = 'center';
    ctx.fillText(state.toast.text, WIDTH / 2, 618);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }
  drawInventory(state, ctx, hover);
  if (state.dialogue) drawDialogue(state, ctx);
}

function drawInventory(state, ctx, hover) {
  ctx.fillStyle = '#2a2138';
  ctx.fillRect(INVENTORY_STRIP.x, INVENTORY_STRIP.y, INVENTORY_STRIP.w, INVENTORY_STRIP.h);
  ctx.fillStyle = '#3a2c22';
  ctx.fillRect(0, INVENTORY_STRIP.y, WIDTH, 4);
  const total = 5 * SLOT_SIZE + 4 * SLOT_GAP;
  const start = (WIDTH - total) / 2;
  ctx.font = '13px Georgia, serif';
  for (let i = 0; i < 5; i += 1) {
    const x = start + i * (SLOT_SIZE + SLOT_GAP);
    const y = INVENTORY_STRIP.y + 10;
    const item = state.inventory[i];
    const selected = item !== undefined && state.selected === item;
    ctx.fillStyle = selected ? '#4a3a20' : '#171226';
    rr(ctx, x, y, SLOT_SIZE, SLOT_SIZE, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd98a' : 'rgba(232,220,200,0.3)';
    ctx.lineWidth = selected ? 3 : 1.5;
    rr(ctx, x, y, SLOT_SIZE, SLOT_SIZE, 8);
    ctx.stroke();
    if (item) drawItemIcon(ctx, item, x + SLOT_SIZE / 2, y + SLOT_SIZE / 2, 1.15);
    if (hover && item && hover.x >= x && hover.x < x + SLOT_SIZE && hover.y >= y && hover.y < y + SLOT_SIZE) {
      ctx.fillStyle = '#ffd98a';
      ctx.textAlign = 'center';
      ctx.fillText(ITEMS[item].name, WIDTH / 2, INVENTORY_STRIP.y - 8);
      ctx.textAlign = 'left';
    }
  }
  if (state.selected) {
    ctx.fillStyle = '#ffd98a';
    ctx.textAlign = 'center';
    ctx.fillText(`${ITEMS[state.selected].name} — now click where it belongs`, WIDTH / 2, INVENTORY_STRIP.y - 8);
    ctx.textAlign = 'left';
  } else if (state.inventory.length === 0) {
    ctx.fillStyle = 'rgba(232,220,200,0.55)';
    ctx.textAlign = 'center';
    ctx.fillText('Your pockets are empty — click something in the scene', WIDTH / 2, INVENTORY_STRIP.y + 46);
    ctx.textAlign = 'left';
  }
}

function drawDialogue(state, ctx) {
  const dlg = state.dialogue;
  const line = dlg.lines[dlg.index];
  ctx.fillStyle = 'rgba(18,12,28,0.94)';
  rr(ctx, DIALOGUE_BOX.x, DIALOGUE_BOX.y, DIALOGUE_BOX.w, DIALOGUE_BOX.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 2;
  rr(ctx, DIALOGUE_BOX.x, DIALOGUE_BOX.y, DIALOGUE_BOX.w, DIALOGUE_BOX.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(line.speaker, DIALOGUE_BOX.x + 22, DIALOGUE_BOX.y + 30);
  ctx.fillStyle = '#f2e6c8';
  ctx.font = '17px Georgia, serif';
  const lines = wrapText(ctx, line.text, DIALOGUE_BOX.w - 44);
  lines.slice(0, 3).forEach((text, i) => {
    ctx.fillText(text, DIALOGUE_BOX.x + 22, DIALOGUE_BOX.y + 58 + i * 24);
  });
  ctx.fillStyle = '#d9a441';
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(dlg.index + 1 < dlg.lines.length ? 'click to continue ▸' : 'click to close ▸', DIALOGUE_BOX.x + DIALOGUE_BOX.w - 18, DIALOGUE_BOX.y + DIALOGUE_BOX.h - 12);
  ctx.textAlign = 'left';
}

function drawTitle(state, ctx, best) {
  drawStreet(state, ctx, state.time);
  ctx.fillStyle = 'rgba(20,14,30,0.55)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('The Umbrella Mender', WIDTH / 2, 250);
  ctx.fillStyle = '#f2e6c8';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('A rainy-lane adventure', WIDTH / 2, 296);
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(WIDTH / 2 - 180, 330);
  ctx.lineTo(WIDTH / 2 + 180, 330);
  ctx.stroke();
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#e8dcc8';
  ctx.fillText('The Lantern Parade starts at dusk. The Mayor\'s grand umbrella is broken.', WIDTH / 2, 372);
  ctx.fillText('Find the parts. Mend it at the bench. Hang it on the pole.', WIDTH / 2, 402);
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('— Click to begin —', WIDTH / 2, 470);
  ctx.globalAlpha = 1;
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(232,220,200,0.8)';
  ctx.fillText('Click hotspots to look, talk and take • Click an item below, then where it belongs', WIDTH / 2, 520);
  if (best > 0) {
    const m = Math.floor(best / 60);
    const s = best % 60;
    ctx.fillText(`Fastest parade: ${m}:${String(s).padStart(2, '0')}`, WIDTH / 2, 552);
  }
  ctx.textAlign = 'left';
}

function drawWin(state, ctx) {
  drawRooftop(state, ctx, state.time);
  ctx.fillStyle = 'rgba(20,14,30,0.45)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  // Panel sits low so the mended umbrella on the pole shows above it.
  ctx.fillStyle = 'rgba(18,12,28,0.92)';
  rr(ctx, 290, 240, 700, 240, 16);
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 2.5;
  rr(ctx, 290, 240, 700, 240, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('The parade begins!', WIDTH / 2, 300);
  ctx.fillStyle = '#f2e6c8';
  ctx.font = 'italic 19px Georgia, serif';
  const quote = wrapText(ctx, '"It opens! It opens like the sun coming out! The parade is saved, Milo!" — Mayor Bramble', 620);
  quote.forEach((line, i) => ctx.fillText(line, WIDTH / 2, 344 + i * 26));
  const secs = Math.floor(state.winTime);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#e8dcc8';
  ctx.fillText(`Mended in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}  •  ${state.clicks} clicks  •  3 repairs, 0 tears left`, WIDTH / 2, 404);
  ctx.fillText('Every umbrella has a second chance.', WIDTH / 2, 430);
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('— Click to play again —', WIDTH / 2, 462);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(state, screen, best = 0, hover = null) {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      if (screen === SCREEN_TITLE) {
        drawTitle(state, ctx, best);
        return;
      }
      if (screen === SCREEN_WIN) {
        drawWin(state, ctx);
        return;
      }
      if (state.scene === 'street') drawStreet(state, ctx, state.time);
      else if (state.scene === 'workshop') drawWorkshop(state, ctx, state.time);
      else drawRooftop(state, ctx, state.time);
      drawHud(state, ctx, hover);
    },
  };
}
