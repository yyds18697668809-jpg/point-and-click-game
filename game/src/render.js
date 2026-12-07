// Wick & Tide — the painter. Every background is drawn in code, line
// by line, with a hand-drawn wobble: no images, no borrowed art. The
// painter reads the world and shows it; it never decides anything.

import { VIEW_W, VIEW_H, FLOOR_Y, COLORS, ITEMS, HOTSPOTS } from './config.js';
import { wobble } from './random.js';

const TAU = Math.PI * 2;

// ---- small drawing helpers -----------------------------------------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function poly(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
}

// A line with a hand-drawn wobble: same seed, same wobble every frame.
function wobblyLine(ctx, x1, y1, x2, y2, seed, index) {
  const mx = (x1 + x2) / 2 + wobble(seed, index, 3);
  const my = (y1 + y2) / 2 + wobble(seed, index + 7, 3);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, maxWidth) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

// ---- shared pieces --------------------------------------------------

// The night sea through a window, with the Meridian crawling closer
// as the ship advances. x/y/w/h is the window opening.
function drawSeaView(ctx, game, x, y, w, h, seed) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#0a1626');
  sky.addColorStop(0.55, '#122c40');
  sky.addColorStop(1, '#0d2733');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  // stars
  ctx.fillStyle = 'rgba(240, 244, 220, 0.8)';
  for (let i = 0; i < 14; i++) {
    const sx = x + ((i * 67 + seed * 13) % Math.floor(w));
    const sy = y + ((i * 29 + seed * 7) % Math.floor(h * 0.4));
    ctx.fillRect(sx, sy, 2, 2);
  }
  // moon
  ctx.fillStyle = '#e8e2c8';
  circle(ctx, x + w * 0.78, y + h * 0.2, 13);
  ctx.fill();
  ctx.fillStyle = 'rgba(232, 226, 200, 0.25)';
  circle(ctx, x + w * 0.78, y + h * 0.2, 18);
  ctx.fill();
  // sea
  ctx.fillStyle = COLORS.seaDeep;
  ctx.fillRect(x, y + h * 0.62, w, h * 0.38);
  ctx.strokeStyle = 'rgba(120, 190, 210, 0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    const wy = y + h * (0.66 + i * 0.08);
    ctx.beginPath();
    for (let px = x; px <= x + w; px += 12) {
      const py = wy + Math.sin(px * 0.05 + i * 2 + game.particles.time * 1.2) * 2;
      if (px === x) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  // The Meridian: a small steamer silhouette, nearer with every step.
  const step = game.shipStep;
  const shipX = x + w * (0.12 + step * 0.16);
  const shipY = y + h * 0.72;
  const s = 0.7 + step * 0.12;
  ctx.fillStyle = '#050a10';
  ctx.beginPath();
  ctx.moveTo(shipX - 34 * s, shipY);
  ctx.lineTo(shipX + 34 * s, shipY);
  ctx.lineTo(shipX + 26 * s, shipY + 9 * s);
  ctx.lineTo(shipX - 26 * s, shipY + 9 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(shipX - 8 * s, shipY - 14 * s, 5 * s, 14 * s);
  ctx.fillRect(shipX + 6 * s, shipY - 10 * s, 4 * s, 10 * s);
  ctx.fillStyle = '#ffd27a';
  for (let i = 0; i < 4; i++) ctx.fillRect(shipX - 26 * s + i * 14 * s, shipY - 3 * s, 3, 3);
  // rain on the glass
  ctx.strokeStyle = 'rgba(200, 220, 235, 0.28)';
  ctx.lineWidth = 1;
  for (const r of game.particles.rain) {
    if (r.x > x && r.x < x + w && r.y > y && r.y < y + h) {
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - 2, r.y + r.len * 0.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawWoodFloor(ctx, seed) {
  ctx.fillStyle = COLORS.floorWood;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.strokeStyle = COLORS.floorWoodDark;
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const y = FLOOR_Y + 12 + i * 22;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y + wobble(seed, i, 2));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 14; i++) {
    const x = (i * 97 + 31) % VIEW_W;
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y + ((i * 53) % 120));
    ctx.lineTo(x, FLOOR_Y + ((i * 53) % 120) + 18);
    ctx.stroke();
  }
}

function drawRug(ctx, cx, cy, rx, ry, c1, c2, seed) {
  ctx.fillStyle = c1;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = c2;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 16, ry - 9, 0, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 34, ry - 17, 0, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = c2;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    ctx.fillRect(cx + Math.cos(a) * (rx + 2) - 2, cy + Math.sin(a) * (ry + 2) - 2, 4, 4);
  }
}

// ---- Pip, the apprentice --------------------------------------------

// A small figure who reads by silhouette: blue coat, red scarf, and
// the little hand-lantern that lights his way.
function drawPip(ctx, game) {
  const p = game.pip;
  const bob = p.walking ? Math.abs(Math.sin(game.particles.time * 11)) * 3 : Math.sin(game.particles.time * 1.6) * 1.2;
  const x = p.x;
  const y = FLOOR_Y - bob;
  const f = p.facing;
  ctx.save();
  ctx.translate(x, y);
  // hand-lantern glow
  const glow = ctx.createRadialGradient(26 * f, -34, 2, 26 * f, -34, 46);
  glow.addColorStop(0, 'rgba(255, 210, 122, 0.5)');
  glow.addColorStop(1, 'rgba(255, 210, 122, 0)');
  ctx.fillStyle = glow;
  circle(ctx, 26 * f, -34, 46);
  ctx.fill();
  // legs
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  const step = p.walking ? Math.sin(game.particles.time * 11) * 7 : 0;
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(-5 + step, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(5 - step, 0); ctx.stroke();
  // coat
  ctx.fillStyle = COLORS.pipCoat;
  poly(ctx, [[-13, -52], [13, -52], [17, -24], [-17, -24]]);
  ctx.fill();
  ctx.strokeStyle = '#1d3d5c';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // buttons
  ctx.fillStyle = COLORS.brass;
  ctx.fillRect(-2, -46, 3, 3);
  ctx.fillRect(-2, -38, 3, 3);
  // arm + lantern
  ctx.strokeStyle = COLORS.pipCoat;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(8 * f, -48); ctx.lineTo(24 * f, -36); ctx.stroke();
  ctx.fillStyle = '#3a2a18';
  rr(ctx, 20 * f - 5, -44, 11, 14, 2);
  ctx.fill();
  ctx.fillStyle = '#ffd27a';
  rr(ctx, 22 * f - 3, -41, 7, 8, 2);
  ctx.fill();
  // head
  ctx.fillStyle = COLORS.pipSkin;
  circle(ctx, 0, -62, 11);
  ctx.fill();
  // cap
  ctx.fillStyle = COLORS.pipCoat;
  ctx.beginPath(); ctx.arc(0, -64, 11, Math.PI, 0); ctx.fill();
  ctx.fillRect(-11, -66, 22, 3);
  ctx.fillRect(2 * f, -66, 12 * f, 3);
  // scarf: the red flash that makes him readable at a glance
  ctx.strokeStyle = COLORS.pipScarf;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-10, -52); ctx.lineTo(10, -52); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-8 * f, -52); ctx.lineTo(-14 * f, -38 + Math.sin(game.particles.time * 2.2) * 2); ctx.stroke();
  ctx.restore();
}

// ---- the cottage ----------------------------------------------------

function drawFireplace(ctx, game, seed) {
  const t = game.particles.time;
  // stone surround
  ctx.fillStyle = '#6e6258';
  rr(ctx, 92, 300, 170, 260, 8);
  ctx.fill();
  ctx.fillStyle = '#5a5048';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(100 + (i % 2) * 80, 312 + Math.floor(i / 2) * 46, 74, 40);
  }
  // firebox
  ctx.fillStyle = '#1c1210';
  rr(ctx, 128, 400, 98, 120, 6);
  ctx.fill();
  // fire: three tongues, always moving, never the same twice
  const flames = [
    ['#ff9a3c', 0, 26], ['#ffb84d', 6, 20], ['#ffd27a', 2, 13],
  ];
  for (const [color, dx, h] of flames) {
    const wob = Math.sin(t * 7 + dx * 2) * 3;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(152 + dx + wob, 516);
    ctx.quadraticCurveTo(140 + dx, 480 - h, 168 + dx + wob, 516 - h * 1.4);
    ctx.quadraticCurveTo(196 + dx, 480 - h, 184 + dx + wob, 516);
    ctx.closePath();
    ctx.fill();
  }
  // glow on the room
  const glow = ctx.createRadialGradient(177, 480, 10, 177, 480, 260);
  glow.addColorStop(0, 'rgba(255, 154, 60, 0.20)');
  glow.addColorStop(1, 'rgba(255, 154, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 260, 480, 320);
  // mantel + clock + candle
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(84, 288, 186, 14);
  ctx.fillStyle = COLORS.brass;
  circle(ctx, 177, 272, 14);
  ctx.fill();
  ctx.fillStyle = '#efe3c2';
  circle(ctx, 177, 272, 10);
  ctx.fill();
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(177, 272); ctx.lineTo(177, 264); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(177, 272); ctx.lineTo(183, 274); ctx.stroke();
  ctx.fillStyle = '#efe3c2';
  ctx.fillRect(232, 258, 6, 28);
  ctx.fillStyle = '#ffd27a';
  circle(ctx, 235, 254, 4 + Math.sin(t * 9) * 1);
  ctx.fill();
}

function drawMarlow(ctx, game) {
  const t = game.particles.time;
  const x = 300;
  const y = FLOOR_Y;
  // armchair
  ctx.fillStyle = '#5e2f26';
  rr(ctx, x - 62, y - 118, 124, 118, 14);
  ctx.fill();
  ctx.fillStyle = '#6e3a2e';
  rr(ctx, x - 62, y - 118, 124, 46, 14);
  ctx.fill();
  // Marlow: seated, blanket over his knees, white beard, flat cap
  ctx.fillStyle = COLORS.marlowCoat;
  rr(ctx, x - 26, y - 96, 52, 62, 10);
  ctx.fill();
  // blanket
  ctx.fillStyle = '#7a5a34';
  poly(ctx, [[x - 30, y - 44], [x + 30, y - 44], [x + 38, y - 6], [x - 38, y - 6]]);
  ctx.fill();
  ctx.strokeStyle = '#c9962e';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 28, y - 26); ctx.lineTo(x + 28, y - 26); ctx.stroke();
  // head + beard
  ctx.fillStyle = COLORS.pipSkin;
  circle(ctx, x, y - 108, 15);
  ctx.fill();
  ctx.fillStyle = COLORS.marlowBeard;
  ctx.beginPath();
  ctx.moveTo(x - 13, y - 104);
  ctx.quadraticCurveTo(x - 15, y - 78, x, y - 74 + Math.sin(t * 1.4) * 1);
  ctx.quadraticCurveTo(x + 15, y - 78, x + 13, y - 104);
  ctx.closePath();
  ctx.fill();
  // moustache + cap
  ctx.fillStyle = '#efe8da';
  ctx.beginPath(); ctx.ellipse(x, y - 100, 9, 4, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#3a3230';
  ctx.beginPath(); ctx.arc(x, y - 116, 15, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 15, y - 118, 30, 3);
  ctx.fillRect(x - 2, y - 118, 16, 3);
  // pipe smoke
  ctx.strokeStyle = 'rgba(220, 220, 210, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 18, y - 96);
  ctx.quadraticCurveTo(x + 26, y - 116, x + 20 + Math.sin(t * 2) * 4, y - 132);
  ctx.stroke();
  // side table with a mug
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(x + 78, y - 52, 44, 6);
  ctx.fillRect(x + 96, y - 46, 6, 46);
  ctx.fillStyle = '#8a5a2e';
  circle(ctx, x + 100, y - 60, 9);
  ctx.fill();
}

function drawCat(ctx, game) {
  const f = game.flags;
  const t = game.particles.time;
  if (!f.catMoved) {
    // Brine, curled tight on the rug, matchbox peeking from her paw.
    const x = 640;
    const y = 492;
    ctx.fillStyle = COLORS.catOrange;
    ctx.beginPath();
    ctx.ellipse(x, y, 46, 22, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - 30, y - 8, 18, 15, 0, 0, TAU);
    ctx.fill();
    // ears
    poly(ctx, [[x - 44, y - 18], [x - 40, y - 30], [x - 34, y - 19]]);
    ctx.fill();
    poly(ctx, [[x - 24, y - 20], [x - 20, y - 32], [x - 14, y - 20]]);
    ctx.fill();
    // stripes + tail
    ctx.strokeStyle = '#a86428';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 8 + i * 12, y - 18);
      ctx.lineTo(x - 6 + i * 12, y - 8);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x + 42, y - 4);
    ctx.quadraticCurveTo(x + 62, y - 12, x + 58, y + 4 + Math.sin(t * 1.8) * 2);
    ctx.stroke();
    // breathing
    const breath = Math.sin(t * 1.1) * 1.5;
    ctx.fillStyle = COLORS.catCream;
    ctx.beginPath();
    ctx.ellipse(x + 6, y + 6 + breath * 0.3, 22, 8, 0, 0, TAU);
    ctx.fill();
    // the matchbox, just visible under her paw
    ctx.fillStyle = '#7a2e2e';
    ctx.save();
    ctx.translate(x + 38, y + 14);
    ctx.rotate(0.3);
    ctx.fillRect(-9, -5, 18, 10);
    ctx.fillStyle = '#efe3c2';
    ctx.fillRect(-9, -5, 18, 3);
    ctx.restore();
  } else {
    // Brine by the hearth, stretched out, tail curled round her paws.
    const x = 420;
    const y = 502;
    ctx.fillStyle = COLORS.catOrange;
    ctx.beginPath();
    ctx.ellipse(x, y, 52, 16, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - 48, y - 8, 16, 13, 0, 0, TAU);
    ctx.fill();
    poly(ctx, [[x - 60, y - 16], [x - 57, y - 28], [x - 50, y - 17]]);
    ctx.fill();
    poly(ctx, [[x - 42, y - 18], [x - 38, y - 30], [x - 32, y - 18]]);
    ctx.fill();
    ctx.strokeStyle = '#a86428';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 48, y - 2);
    ctx.quadraticCurveTo(x + 66, y + 10, x + 46, y + 12);
    ctx.stroke();
    ctx.fillStyle = COLORS.catCream;
    ctx.beginPath();
    ctx.ellipse(x + 4, y + 4, 24, 6, 0, 0, TAU);
    ctx.fill();
  }
}

// ---- the cottage scene ----------------------------------------------

function drawCottage(ctx, game) {
  const seed = game.seed;
  // walls + beams
  ctx.fillStyle = COLORS.cottageWall;
  ctx.fillRect(0, 0, VIEW_W, FLOOR_Y);
  ctx.fillStyle = COLORS.cottageWallDark;
  ctx.fillRect(0, FLOOR_Y - 64, VIEW_W, 64);
  ctx.fillStyle = '#3a2716';
  ctx.fillRect(0, 96, VIEW_W, 14);
  for (const bx of [160, 640, 1120]) {
    ctx.fillRect(bx, 0, 18, FLOOR_Y - 64);
  }
  // hanging lamp, centre
  const lx = 640;
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, 60); ctx.stroke();
  ctx.fillStyle = '#3a2a18';
  poly(ctx, [[lx - 26, 60], [lx + 26, 60], [lx + 14, 92], [lx - 14, 92]]);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 210, 122, 0.9)';
  circle(ctx, lx, 82, 8 + Math.sin(game.particles.time * 6) * 1);
  ctx.fill();
  const lg = ctx.createRadialGradient(lx, 82, 4, lx, 82, 130);
  lg.addColorStop(0, 'rgba(255, 210, 122, 0.28)');
  lg.addColorStop(1, 'rgba(255, 210, 122, 0)');
  ctx.fillStyle = lg;
  circle(ctx, lx, 82, 130);
  ctx.fill();

  drawFireplace(ctx, game, seed);
  drawMarlow(ctx, game);
  drawRug(ctx, 640, 498, 120, 30, '#7a3b2e', '#c9962e', seed);
  drawCat(ctx, game);

  // a framed seascape on the wall, for the eye to rest on
  ctx.fillStyle = '#3a2716';
  ctx.fillRect(540, 180, 104, 78);
  ctx.fillStyle = COLORS.seaDeep;
  ctx.fillRect(548, 188, 88, 62);
  ctx.fillStyle = COLORS.seaLight;
  ctx.fillRect(548, 222, 88, 28);
  ctx.fillStyle = '#050a10';
  ctx.beginPath();
  ctx.moveTo(566, 226);
  ctx.lineTo(612, 226);
  ctx.lineTo(606, 234);
  ctx.lineTo(572, 234);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd27a';
  ctx.fillRect(578, 220, 3, 3);
  ctx.fillRect(592, 220, 3, 3);

  // window: the sea, the rain, the Meridian
  ctx.fillStyle = '#3a2716';
  rr(ctx, 792, 168, 156, 190, 10);
  ctx.fill();
  drawSeaView(ctx, game, 802, 178, 136, 170, seed);
  ctx.strokeStyle = '#3a2716';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(870, 178); ctx.lineTo(870, 348); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(802, 263); ctx.lineTo(938, 263); ctx.stroke();
  text(ctx, 'the sea', 870, 372, 13, COLORS.textDim, 'center', '400', 'Georgia, serif');

  // coat hook + the rag, by the door
  ctx.fillStyle = '#3a2716';
  ctx.fillRect(1078, 210, 8, 60);
  ctx.beginPath(); ctx.arc(1082, 210, 7, 0, TAU); ctx.fill();
  if (!game.flags.hasRag) {
    ctx.fillStyle = '#e8e0cc';
    ctx.beginPath();
    ctx.moveTo(1064, 214);
    ctx.lineTo(1100, 214);
    ctx.lineTo(1096, 292);
    ctx.lineTo(1068, 292);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b8a98a';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(1066, 250); ctx.lineTo(1098, 250); ctx.stroke();
  }
  // the door
  ctx.fillStyle = '#4a3524';
  rr(ctx, 1120, 240, 110, 280, 6);
  ctx.fill();
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 2;
  ctx.strokeRect(1132, 254, 86, 104);
  ctx.strokeRect(1132, 374, 86, 132);
  ctx.fillStyle = COLORS.brass;
  circle(ctx, 1212, 400, 6);
  ctx.fill();

  // stairs up, far right — a wooden flight climbing out of frame
  ctx.fillStyle = '#54371f';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(1150 + i * 24, FLOOR_Y - 18 - i * 44, 26, 18 + i * 44);
  }
  ctx.strokeStyle = '#3a2716';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(1150, FLOOR_Y - 18); ctx.lineTo(1270, FLOOR_Y - 240); ctx.stroke();

  // props: boots by the door, a rope coil, books on the sill
  ctx.fillStyle = '#2b2118';
  rr(ctx, 1000, 500, 18, 24, 4); ctx.fill();
  rr(ctx, 1022, 500, 18, 24, 4); ctx.fill();
  ctx.strokeStyle = '#8a6a3e';
  ctx.lineWidth = 3;
  circle(ctx, 520, 512, 14); ctx.stroke();
  circle(ctx, 520, 512, 9); ctx.stroke();
  ctx.fillStyle = '#7a2e2e';
  ctx.fillRect(960, 340, 26, 6);
  ctx.fillStyle = '#2e5d8a';
  ctx.fillRect(962, 334, 22, 6);

  drawWoodFloor(ctx, seed);
  drawDust(ctx, game);
}

// ---- the lamp room ---------------------------------------------------

function drawLampRoom(ctx, game) {
  const seed = game.seed + 5;
  const f = game.flags;
  // round room: deep blue walls, riveted dome
  const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  wall.addColorStop(0, '#0e1a28');
  wall.addColorStop(1, '#16283a');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW_W, FLOOR_Y);
  ctx.strokeStyle = 'rgba(200, 220, 235, 0.12)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(640, 900, 420 + i * 90, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.brass;
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * (1.12 + (i / 11) * 0.76);
    circle(ctx, 640 + Math.cos(a) * 470, 900 + Math.sin(a) * 470, 3);
    ctx.fill();
  }

  // side windows: stars and sea
  ctx.fillStyle = '#0a1420';
  rr(ctx, 60, 150, 150, 200, 10);
  ctx.fill();
  drawSeaView(ctx, game, 70, 160, 130, 180, seed + 1);
  ctx.fillStyle = '#0a1420';
  rr(ctx, 1070, 150, 150, 200, 10);
  ctx.fill();
  drawSeaView(ctx, game, 1080, 160, 130, 180, seed + 2);

  // shelf with the oil can (until Pip takes it)
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(150, 330, 150, 10);
  ctx.fillRect(150, 430, 150, 10);
  ctx.fillStyle = '#6e5a3e';
  ctx.fillRect(170, 296, 22, 34);
  ctx.fillRect(200, 306, 18, 24);
  ctx.fillStyle = '#2e5d8a';
  ctx.fillRect(240, 300, 20, 30);
  if (!f.hasOil) drawOilCan(ctx, 255, 408, 1);
  text(ctx, 'oil & stores', 225, 462, 13, COLORS.textDim, 'center', '400', 'Georgia, serif');

  // logbook desk
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(1020, 420, 150, 12);
  ctx.fillRect(1030, 432, 10, 88);
  ctx.fillRect(1150, 432, 10, 88);
  ctx.fillStyle = COLORS.paper;
  ctx.save();
  ctx.translate(1095, 408);
  ctx.rotate(-0.06);
  ctx.fillRect(-32, -12, 64, 24);
  ctx.strokeStyle = '#8a7a5a';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(-26, -6 + i * 7); ctx.lineTo(26, -6 + i * 7); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#1c1210';
  circle(ctx, 1150, 400, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd27a';
  circle(ctx, 1150, 396, 3);
  ctx.fill();

  // stairs down, far left
  ctx.fillStyle = '#54371f';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(60 + i * 22, FLOOR_Y - 16 - i * 36, 24, 16 + i * 36);
  }
  ctx.strokeStyle = '#3a2716';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(60, FLOOR_Y - 16); ctx.lineTo(150, FLOOR_Y - 160); ctx.stroke();

  // THE GREAT LAMP — the focal point of the whole game
  const lampX = 640;
  const lampY = 300;
  // pedestal
  ctx.fillStyle = '#3a2a18';
  rr(ctx, lampX - 90, FLOOR_Y - 40, 180, 40, 6);
  ctx.fill();
  ctx.fillStyle = COLORS.brassDark;
  poly(ctx, [[lampX - 46, FLOOR_Y - 40], [lampX + 46, FLOOR_Y - 40], [lampX + 30, 430], [lampX - 30, 430]]);
  ctx.fill();
  ctx.fillStyle = COLORS.brass;
  ctx.fillRect(lampX - 52, 424, 104, 10);
  // glass housing
  const lit = f.lampLit;
  const glass = ctx.createLinearGradient(lampX - 70, lampY - 90, lampX + 70, lampY + 90);
  if (lit) {
    glass.addColorStop(0, '#fff3c4');
    glass.addColorStop(0.5, '#ffd27a');
    glass.addColorStop(1, '#ff9a3c');
  } else {
    glass.addColorStop(0, '#22384a');
    glass.addColorStop(0.5, '#16283a');
    glass.addColorStop(1, '#0e1a28');
  }
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(lampX, lampY, 78, 96, 0, 0, TAU);
  ctx.fill();
  // the lens: salt-white until wiped
  ctx.fillStyle = f.lensClean ? 'rgba(255, 243, 196, 0.25)' : 'rgba(216, 228, 224, 0.75)';
  ctx.beginPath();
  ctx.ellipse(lampX, lampY, 58, 74, 0, 0, TAU);
  ctx.fill();
  if (!f.lensClean && lit) {
    ctx.fillStyle = 'rgba(216, 228, 224, 0.5)';
    for (let i = 0; i < 8; i++) {
      circle(ctx, lampX - 40 + (i * 23) % 80, lampY - 50 + (i * 31) % 100, 4 + (i % 3));
      ctx.fill();
    }
  }
  // brass frame + cap
  ctx.strokeStyle = COLORS.brass;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(lampX, lampY, 78, 96, 0, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(lampX - 78, lampY); ctx.lineTo(lampX + 78, lampY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lampX, lampY - 96); ctx.lineTo(lampX, lampY + 96); ctx.stroke();
  ctx.fillStyle = COLORS.brass;
  poly(ctx, [[lampX - 30, lampY - 96], [lampX + 30, lampY - 96], [lampX + 12, lampY - 122], [lampX - 12, lampY - 122]]);
  ctx.fill();
  circle(ctx, lampX, lampY - 126, 7);
  ctx.fill();
  // the flame, when lit
  if (lit) {
    const t = game.particles.time;
    const fl = 1 + Math.sin(t * 8) * 0.12;
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(lampX, lampY + 6, 14 * fl, 26 * fl, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.ellipse(lampX, lampY + 12, 8 * fl, 15 * fl, 0, 0, TAU);
    ctx.fill();
    // glow + the beam, sweeping slow across the sea
    const glow = ctx.createRadialGradient(lampX, lampY, 10, lampX, lampY, 300);
    glow.addColorStop(0, 'rgba(255, 220, 130, 0.5)');
    glow.addColorStop(1, 'rgba(255, 220, 130, 0)');
    ctx.fillStyle = glow;
    circle(ctx, lampX, lampY, 300);
    ctx.fill();
    const angle = -0.5 + Math.sin(t * 0.25) * 0.55;
    const beamLen = f.lensClean ? 640 : 300;
    const alpha = f.lensClean ? 0.5 : 0.18;
    ctx.save();
    ctx.translate(lampX, lampY);
    ctx.rotate(angle);
    const beam = ctx.createLinearGradient(0, 0, beamLen, 0);
    beam.addColorStop(0, `rgba(255, 233, 168, ${alpha})`);
    beam.addColorStop(1, 'rgba(255, 233, 168, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(beamLen, -64);
    ctx.lineTo(beamLen, 64);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawWoodFloor(ctx, seed);
  drawDust(ctx, game);
}

function drawDust(ctx, game) {
  ctx.fillStyle = '#ffe9a8';
  for (const d of game.particles.dust) {
    ctx.globalAlpha = d.alpha * (0.7 + 0.3 * Math.sin(game.particles.time + d.phase));
    circle(ctx, d.x, d.y, d.r);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- item icons ------------------------------------------------------

function drawItemIcon(ctx, id, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 48, s / 48);
  switch (id) {
    case 'note':
      ctx.fillStyle = COLORS.paper;
      ctx.fillRect(-12, -16, 24, 32);
      ctx.strokeStyle = '#8a7a5a';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(-8, -9 + i * 6); ctx.lineTo(8, -9 + i * 6); ctx.stroke();
      }
      break;
    case 'watch':
      ctx.fillStyle = COLORS.brass;
      circle(ctx, 0, 0, 15);
      ctx.fill();
      ctx.fillStyle = '#efe3c2';
      circle(ctx, 0, 0, 11);
      ctx.fill();
      ctx.strokeStyle = '#2b2118';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(5, 2); ctx.stroke();
      ctx.strokeStyle = COLORS.brass;
      ctx.beginPath(); ctx.arc(0, -16, 4, 0, TAU); ctx.stroke();
      break;
    case 'rag':
      ctx.fillStyle = '#e8e0cc';
      ctx.beginPath();
      ctx.moveTo(-14, -10); ctx.lineTo(14, -14); ctx.lineTo(10, 14); ctx.lineTo(-12, 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b8a98a';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(12, -3); ctx.stroke();
      break;
    case 'oil':
      drawOilCan(ctx, 0, 0, 0.9);
      break;
    case 'matches':
      ctx.fillStyle = '#7a2e2e';
      ctx.fillRect(-14, -10, 28, 20);
      ctx.fillStyle = '#efe3c2';
      ctx.fillRect(-14, -10, 28, 6);
      ctx.fillStyle = '#ffd27a';
      ctx.fillRect(-8, 2, 3, 6);
      ctx.fillRect(0, 2, 3, 6);
      ctx.fillRect(8, 2, 3, 6);
      break;
    default:
      break;
  }
  ctx.restore();
}

function drawOilCan(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = COLORS.brassDark;
  rr(ctx, -16, -12, 32, 26, 4);
  ctx.fill();
  ctx.fillStyle = COLORS.brass;
  rr(ctx, -16, -12, 32, 10, 4);
  ctx.fill();
  ctx.strokeStyle = COLORS.brassDark;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(14, -8); ctx.lineTo(26, -20); ctx.stroke();
  ctx.fillStyle = COLORS.brassDark;
  ctx.fillRect(-4, -20, 8, 10);
  ctx.restore();
}

// ---- HUD, inventory, dialogue ---------------------------------------

function drawTopBar(ctx, game) {
  ctx.fillStyle = COLORS.hudBg;
  rr(ctx, 12, 10, 560, 34, 8);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudEdge;
  ctx.lineWidth = 1.5;
  rr(ctx, 12, 10, 560, 34, 8);
  ctx.stroke();
  const sceneName = game.scene === 'cottage' ? 'Keeper’s Cottage' : 'The Lamp Room';
  const goal = game.flags.lensClean
    ? 'The lamp burns bright — the Meridian is safe.'
    : game.flags.lampLit
      ? 'The lamp burns, but dim. Wipe the salt off the lens.'
      : game.flags.lampOiled
        ? 'The wick is oiled. It needs a flame.'
        : 'Relight the great lamp before the Meridian reaches the rocks.';
  text(ctx, sceneName, 26, 32, 16, COLORS.beamGold, 'left', '700');
  text(ctx, '·  ' + goal, 26 + ctx.measureText(sceneName).width + 14, 32, 13, COLORS.text, 'left', '400');

  // the Meridian's approach, top right: four notches of dark water
  ctx.fillStyle = COLORS.hudBg;
  rr(ctx, VIEW_W - 292, 10, 280, 34, 8);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudEdge;
  rr(ctx, VIEW_W - 292, 10, 280, 34, 8);
  ctx.stroke();
  text(ctx, 'MERIDIAN', VIEW_W - 278, 32, 13, COLORS.text, 'left', '700');
  for (let i = 0; i < 4; i++) {
    const nx = VIEW_W - 196 + i * 24;
    ctx.fillStyle = i < game.shipStep ? '#ff9a3c' : 'rgba(244, 234, 210, 0.25)';
    rr(ctx, nx, 20, 18, 14, 3);
    ctx.fill();
  }
  text(ctx, game.shipStep >= 4 ? 'at the rocks!' : 'closing in', VIEW_W - 92, 32, 12, game.shipStep >= 4 ? '#ff9a3c' : COLORS.textDim, 'left', '400');
  if (game.audioMuted) text(ctx, 'MUTED (M)', VIEW_W - 20, 62, 12, COLORS.textDim, 'right', '400');
}

function drawInventory(ctx, game) {
  const y = 640;
  const slotW = 76;
  const slotH = 62;
  const totalW = game.inventory.length * (slotW + 8) - 8;
  const x0 = (VIEW_W - totalW) / 2;
  ctx.fillStyle = COLORS.hudBg;
  rr(ctx, x0 - 92, y - 8, totalW + 184, slotH + 16, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudEdge;
  ctx.lineWidth = 1.5;
  rr(ctx, x0 - 92, y - 8, totalW + 184, slotH + 16, 10);
  ctx.stroke();
  text(ctx, 'INVENTORY', x0 - 80, y + 28, 12, COLORS.textDim, 'left', '700');
  game.inventorySlots = [];
  game.inventory.forEach((id, i) => {
    const sx = x0 + i * (slotW + 8);
    const selected = game.selectedItem === id;
    const hovered = game.hoverItem === id;
    ctx.fillStyle = selected ? 'rgba(201, 150, 46, 0.4)' : hovered ? 'rgba(244, 234, 210, 0.14)' : 'rgba(244, 234, 210, 0.06)';
    rr(ctx, sx, y, slotW, slotH, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? COLORS.beamGold : 'rgba(244, 234, 210, 0.35)';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    rr(ctx, sx, y, slotW, slotH, 8);
    ctx.stroke();
    drawItemIcon(ctx, ITEMS[id].icon, sx + slotW / 2, y + 26, 40);
    text(ctx, ITEMS[id].name, sx + slotW / 2, y + 56, 10, selected ? COLORS.beamGold : COLORS.text, 'center', '600');
    game.inventorySlots.push({ id, x: sx, y, w: slotW, h: slotH });
  });
}

function drawDialogue(ctx, game) {
  const line = game.dialogueLine;
  if (!line) return;
  const [speaker, full] = line;
  const now = performance.now();
  // dialogueStartedAt 0 means a click completed the line: show it whole.
  const elapsed = game.dialogueStartedAt ? now - game.dialogueStartedAt : 1e9;
  const shown = Math.min(full.length, Math.floor(elapsed / 16));
  const shownText = full.slice(0, shown);
  const x = 90;
  const w = VIEW_W - 180;
  const y = 516;
  ctx.fillStyle = 'rgba(10, 16, 22, 0.92)';
  rr(ctx, x, y, w, 112, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudEdge;
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, 112, 10);
  ctx.stroke();
  text(ctx, speaker.toUpperCase(), x + 22, y + 28, 13, COLORS.beamGold, 'left', '700');
  ctx.font = '400 19px Georgia, serif';
  const lines = wrapText(ctx, shownText, w - 44);
  lines.forEach((l, i) => text(ctx, l, x + 22, y + 56 + i * 24, 19, COLORS.text, 'left', '400'));
  text(ctx, shown < full.length ? 'click to finish…' : 'click to continue ▼', x + w - 22, y + 96, 12, COLORS.textDim, 'right', '400');
}

function drawHoverLabel(ctx, game) {
  if (!game.hover) return;
  const label = game.hoverLabel || game.hover.label;
  const mx = game.mouseX ?? 0;
  const my = game.mouseY ?? 0;
  ctx.font = '600 14px Georgia, serif';
  const w = ctx.measureText(label).width + 24;
  const x = Math.min(Math.max(8, mx + 16), VIEW_W - w - 8);
  const y = Math.max(52, my - 34);
  ctx.fillStyle = 'rgba(10, 16, 22, 0.92)';
  rr(ctx, x, y, w, 28, 6);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudEdge;
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, 28, 6);
  ctx.stroke();
  text(ctx, label, x + 12, y + 19, 14, COLORS.beamGold, 'left', '600');
  // a gold ring on the hotspot itself, so it reads as usable
  ctx.strokeStyle = 'rgba(255, 233, 168, 0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(game.hover.x, game.hover.y, game.hover.r * 0.8, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawToast(ctx, game) {
  if (!game.toast || performance.now() > game.toastUntil) return;
  const alpha = Math.min(1, (game.toastUntil - performance.now()) / 400);
  ctx.globalAlpha = alpha;
  ctx.font = '700 20px Georgia, serif';
  const w = ctx.measureText(game.toast).width + 28;
  ctx.fillStyle = 'rgba(10, 16, 22, 0.9)';
  rr(ctx, (VIEW_W - w) / 2, 96, w, 36, 8);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudEdge;
  ctx.stroke();
  text(ctx, game.toast, VIEW_W / 2, 120, 20, COLORS.beamGold, 'center', '700');
  ctx.globalAlpha = 1;
}

// ---- title & victory --------------------------------------------------

function drawTitle(ctx, game) {
  // the cottage at night, dimmed, behind the title
  ctx.save();
  ctx.globalAlpha = 0.45;
  drawCottage(ctx, { ...game, dialogueLine: null, hover: null, toast: null });
  ctx.restore();
  ctx.fillStyle = 'rgba(8, 14, 20, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'WICK & TIDE', VIEW_W / 2, 210, 84, COLORS.beamGold, 'center', '700');
  text(ctx, '— The Keeper’s Last Night —', VIEW_W / 2, 258, 26, COLORS.text, 'center', '400', 'Georgia, serif');
  text(ctx, 'Relight the lamp before the Meridian reaches the rocks.', VIEW_W / 2, 316, 22, COLORS.text, 'center', '400');
  text(ctx, '2 rooms · 6 hotspots a room · 1 keeper who remembers · 3-item chain · 1 ship, 1 night', VIEW_W / 2, 352, 15, COLORS.textDim, 'center', '400');
  const pulse = 0.65 + Math.sin(game.particles.time * 2.4) * 0.35;
  ctx.globalAlpha = pulse;
  text(ctx, '— click to begin —', VIEW_W / 2, 440, 22, COLORS.beamGold, 'center', '600');
  ctx.globalAlpha = 1;
  text(ctx, 'Click to walk · click a hotspot to use it · click an item, then a hotspot, to use it there', VIEW_W / 2, 500, 15, COLORS.textDim, 'center', '400');
  text(ctx, 'WASD / arrows walk · E use nearest · Tab next hotspot · M mute · R restart', VIEW_W / 2, 526, 15, COLORS.textDim, 'center', '400');
  text(ctx, 'An original tale, painted and sounded by hand in code. No borrowed art, no borrowed names.', VIEW_W / 2, 690, 13, COLORS.textDim, 'center', '400');
}

function drawVictory(ctx, game) {
  // dawn breaks over the lamp room
  const dawn = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  dawn.addColorStop(0, 'rgba(255, 170, 90, 0.55)');
  dawn.addColorStop(0.5, 'rgba(255, 210, 130, 0.25)');
  dawn.addColorStop(1, 'rgba(255, 210, 130, 0.05)');
  ctx.fillStyle = dawn;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const panel = { x: 290, y: 150, w: 700, h: 380 };
  ctx.fillStyle = 'rgba(10, 16, 22, 0.94)';
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudEdge;
  ctx.lineWidth = 2;
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 12);
  ctx.stroke();
  text(ctx, 'THE MERIDIAN IS SAFE', VIEW_W / 2, panel.y + 64, 34, COLORS.beamGold, 'center', '700');
  text(ctx, 'The beam cuts clean across the water, and the ship turns for home.', VIEW_W / 2, panel.y + 104, 18, COLORS.text, 'center', '400');
  text(ctx, 'Marlow watches the light sweep the sea, and smiles for the first time tonight.', VIEW_W / 2, panel.y + 132, 18, COLORS.text, 'center', '400');
  const mins = Math.floor(game.elapsedMs / 60000);
  const secs = Math.floor((game.elapsedMs % 60000) / 1000);
  text(ctx, `Solved in ${game.stepsTaken} steps · ${mins}:${String(secs).padStart(2, '0')}`, VIEW_W / 2, panel.y + 196, 18, COLORS.textDim, 'center', '400');
  text(ctx, 'Oil, matches, and a clean lens — a lamp is only a promise. Keep it.', VIEW_W / 2, panel.y + 232, 18, COLORS.text, 'center', '400', 'Georgia, serif');
  text(ctx, '— click to play again —', VIEW_W / 2, panel.y + 320, 20, COLORS.beamGold, 'center', '600');
  text(ctx, 'Wick & Tide · an original point-and-click tale', VIEW_W / 2, panel.y + 352, 13, COLORS.textDim, 'center', '400');
}

// ---- the frame ---------------------------------------------------------

export function render(ctx, game) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (game.screen === 'title') {
    drawTitle(ctx, game);
    return;
  }
  if (game.scene === 'cottage') drawCottage(ctx, game);
  else drawLampRoom(ctx, game);
  // sparks from the lamp, drawn over the room
  for (const s of game.particles.sparks) {
    ctx.globalAlpha = Math.max(0, 1 - s.age / s.life);
    ctx.fillStyle = s.color;
    circle(ctx, s.x, s.y, s.r);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of game.particles.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    text(ctx, f.text, f.x, f.y, 18, f.color, 'center', '700');
  }
  ctx.globalAlpha = 1;
  drawPip(ctx, game);
  drawTopBar(ctx, game);
  drawInventory(ctx, game);
  drawDialogue(ctx, game);
  drawHoverLabel(ctx, game);
  drawToast(ctx, game);
  if (game.screen === 'won') drawVictory(ctx, game);
}
