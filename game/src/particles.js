// Wick & Tide — dust, rain, sparks and floating words. Particles are
// pure presentation: they never decide anything, and they are seeded,
// so a staged screenshot renders the same dust every time.

import { mulberry32 } from './random.js';

export function newParticles(seed = 1) {
  const rand = mulberry32(seed);
  const dust = [];
  for (let i = 0; i < 46; i++) {
    dust.push({
      x: rand() * 1280, y: rand() * 560, r: 0.6 + rand() * 1.6,
      drift: 4 + rand() * 10, phase: rand() * Math.PI * 2, alpha: 0.12 + rand() * 0.25,
    });
  }
  const rain = [];
  for (let i = 0; i < 60; i++) {
    rain.push({ x: rand() * 1280, y: rand() * 720, speed: 260 + rand() * 160, len: 10 + rand() * 14 });
  }
  return { dust, rain, sparks: [], floats: [], time: 0 };
}

export function burstSparks(p, x, y, color, count = 26) {
  const rand = mulberry32((Math.random() * 1e9) | 0);
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const speed = 60 + rand() * 220;
    p.sparks.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 60,
      life: 0.5 + rand() * 0.7, age: 0, color, r: 1 + rand() * 2.4,
    });
  }
}

export function floatText(p, x, y, text, color = '#ffe9a8') {
  p.floats.push({ x, y, text, color, age: 0, life: 1.6 });
}

export function updateParticles(p, dt) {
  p.time += dt;
  for (const d of p.dust) {
    d.x += Math.sin(p.time * 0.3 + d.phase) * d.drift * dt;
    d.y -= d.drift * 0.35 * dt;
    if (d.y < -4) { d.y = 564; d.x = Math.random() * 1280; }
    if (d.x < -4) d.x = 1284;
    if (d.x > 1284) d.x = -4;
  }
  for (const r of p.rain) {
    r.y += r.speed * dt;
    r.x -= r.speed * 0.12 * dt;
    if (r.y > 724) { r.y = -12; r.x = Math.random() * 1400; }
  }
  p.sparks = p.sparks.filter((s) => (s.age += dt) < s.life);
  for (const s of p.sparks) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 320 * dt;
  }
  p.floats = p.floats.filter((f) => (f.age += dt) < f.life);
  for (const f of p.floats) f.y -= 26 * dt;
}
