// world.js — the golden-hour lake: gradient sky and sinking sun, layered
// hills and pines, a wooden pier with lantern and bucket, animated water
// with sun-glitter, underwater plants, reeds, lily pads, birds, the fisher
// with a bending rod, and splash particles / ripple rings.
export const W = 1280;
export const H = 800;
export const WATER_Y = 502;
export const PIER_END_X = 352;
export const DECK_Y = 468;
export const FISHER_X = 258;

function hash(n) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  return `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
}

// Sky, sun, clouds, hills, water and underwater backdrop. dayT: 0 dawn of the
// fishing day -> 1 last light, so the scene itself is the clock.
export function drawBackdrop(ctx, t, dayT) {
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, mixColor([86, 150, 196], [52, 62, 116], dayT));
  sky.addColorStop(0.55, mixColor([246, 196, 128], [214, 116, 92], dayT));
  sky.addColorStop(1, mixColor([255, 224, 160], [248, 160, 102], dayT));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATER_Y);

  // Sun sinking toward the water as the day burns down.
  const sunX = lerp(980, 1080, dayT);
  const sunY = lerp(150, 452, dayT * dayT);
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  glow.addColorStop(0, 'rgba(255,236,180,0.85)');
  glow.addColorStop(0.25, 'rgba(255,200,120,0.35)');
  glow.addColorStop(1, 'rgba(255,180,100,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(sunX, sunY, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe3a1';
  ctx.beginPath(); ctx.arc(sunX, sunY, 38, 0, Math.PI * 2); ctx.fill();

  drawClouds(ctx, t, dayT);
  drawHills(ctx, dayT);
  drawBirds(ctx, t);

  // Water body: bright at the surface, deep teal below.
  const water = ctx.createLinearGradient(0, WATER_Y, 0, H);
  water.addColorStop(0, mixColor([74, 160, 168], [58, 104, 128], dayT));
  water.addColorStop(0.18, mixColor([38, 118, 132], [34, 84, 106], dayT));
  water.addColorStop(1, '#0d2e3d');
  ctx.fillStyle = water;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  drawSunGlitter(ctx, t, sunX);
  drawUnderwater(ctx, t);
  drawWaveLines(ctx, t);
}

function drawClouds(ctx, t, dayT) {
  ctx.fillStyle = mixColor([255, 240, 220], [240, 180, 160], dayT);
  for (let i = 0; i < 7; i++) {
    const speed = 4 + hash(i) * 7;
    const cx = ((hash(i + 20) * 1400 + t * speed) % 1500) - 110;
    const cy = 46 + hash(i + 40) * 170;
    const s = 0.7 + hash(i + 60) * 0.9;
    ctx.globalAlpha = 0.26 + hash(i + 80) * 0.24;
    for (const [dx, dy, r] of [[0, 0, 42], [44, 8, 32], [-46, 10, 30], [14, -16, 30]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.5, r * s * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawHills(ctx, dayT) {
  const layers = [
    { base: 468, amp: 120, color: mixColor([104, 140, 128], [74, 92, 102], dayT), seed: 3 },
    { base: 492, amp: 74, color: mixColor([62, 104, 88], [44, 72, 72], dayT), seed: 11 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y + 4);
    for (let x = 0; x <= W; x += 32) {
      const y = layer.base - Math.abs(Math.sin(x * 0.004 + layer.seed)) * layer.amp
        - Math.sin(x * 0.013 + layer.seed * 2) * 18;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, WATER_Y + 4);
    ctx.closePath();
    ctx.fill();
  }
  // Pine silhouettes along the near shore.
  ctx.fillStyle = mixColor([38, 78, 64], [28, 56, 56], dayT);
  for (let i = 0; i < 26; i++) {
    const x = 380 + i * 36 + hash(i + 7) * 18;
    const shoreY = 492 - Math.abs(Math.sin(x * 0.004 + 11)) * 74 - Math.sin(x * 0.013 + 22) * 18;
    const ph = 34 + hash(i + 30) * 40;
    ctx.beginPath();
    ctx.moveTo(x, shoreY - ph);
    ctx.lineTo(x + ph * 0.30, shoreY + 2);
    ctx.lineTo(x - ph * 0.30, shoreY + 2);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 2, shoreY, 4, 8);
  }
}

function drawBirds(ctx, t) {
  ctx.strokeStyle = 'rgba(40,48,66,0.75)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const bx = ((hash(i + 100) * 1400 + t * (16 + i * 3)) % 1450) - 80;
    const by = 90 + hash(i + 120) * 150 + Math.sin(t * 1.3 + i * 2) * 7;
    const flap = Math.sin(t * 7 + i * 1.9) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
}

function drawSunGlitter(ctx, t, sunX) {
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + hash(i + 200) * 150;
    const spread = 26 + (y - WATER_Y) * 0.85;
    const x = sunX + (hash(i + 240) - 0.5) * 2 * spread + Math.sin(t * 2.2 + i * 1.7) * 9;
    const w = 14 + hash(i + 280) * 42 * (0.5 + (y - WATER_Y) / 160);
    ctx.fillStyle = `rgba(255,214,140,${0.16 + 0.30 * Math.abs(Math.sin(t * 2.6 + i * 2.3))})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawUnderwater(ctx, t) {
  // Light rays slanting down.
  ctx.fillStyle = 'rgba(190,230,220,0.055)';
  for (let i = 0; i < 6; i++) {
    const x = 420 + i * 150 + Math.sin(t * 0.4 + i) * 16;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 56, WATER_Y);
    ctx.lineTo(x + 150, H);
    ctx.lineTo(x + 40, H);
    ctx.closePath(); ctx.fill();
  }
  // Lake-bed plants and rocks.
  for (let i = 0; i < 34; i++) {
    const x = 360 + hash(i + 320) * 900;
    const ph = 44 + hash(i + 340) * 96;
    ctx.strokeStyle = `rgba(46,120,96,${0.5 + hash(i) * 0.4})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + Math.sin(t * 1.1 + i) * 13, H - ph * 0.6, x + Math.sin(t * 1.4 + i * 2) * 18, H - ph);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(24,52,64,0.85)';
  for (let i = 0; i < 12; i++) {
    const x = 380 + hash(i + 380) * 880;
    ctx.beginPath();
    ctx.ellipse(x, H - 6 - hash(i + 400) * 14, 26 + hash(i + 420) * 44, 15 + hash(i + 440) * 12, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // Rising bubbles.
  ctx.fillStyle = 'rgba(210,240,240,0.5)';
  for (let i = 0; i < 22; i++) {
    const bx = 400 + hash(i + 460) * 850;
    const by = H - ((t * (16 + hash(i) * 22) + hash(i + 480) * 300) % 280);
    ctx.beginPath(); ctx.arc(bx + Math.sin(t * 3 + i) * 4, by, 1.6 + hash(i + 500) * 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawWaveLines(ctx, t) {
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 6 + row * 34;
    ctx.strokeStyle = `rgba(220,245,240,${0.30 - row * 0.033})`;
    ctx.lineWidth = row === 0 ? 3 : 2;
    ctx.beginPath();
    for (let x = 330; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.02 + t * 2.1 + row * 1.6) * 3.2;
      if (x === 330) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

// Reeds, cattails and lily pads framing the fishing water.
export function drawShorePlants(ctx, t) {
  for (const baseX of [356, 382, 1218, 1246]) {
    for (let i = 0; i < 7; i++) {
      const x = baseX + (hash(baseX + i) - 0.5) * 34;
      const ph = 92 + hash(i + baseX) * 80;
      const sway = Math.sin(t * 1.2 + i * 1.4 + baseX) * 7;
      ctx.strokeStyle = '#3f7a52';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 46);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y + 46 - ph * 0.6, x + sway, WATER_Y + 46 - ph);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = '#7a4a28';
        ctx.beginPath();
        ctx.ellipse(x + sway, WATER_Y + 34 - ph, 5.5, 17, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  for (const [lx, ly, lr] of [[470, 548, 34], [540, 578, 26], [1130, 556, 38], [1046, 592, 24], [700, 616, 28]]) {
    const bob = Math.sin(t * 1.6 + lx) * 2.4;
    ctx.fillStyle = '#3e8a5c';
    ctx.beginPath();
    ctx.ellipse(lx, ly + bob, lr, lr * 0.30, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(lx, ly + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#57ab74';
    ctx.beginPath();
    ctx.ellipse(lx - lr * 0.2, ly + bob - 2, lr * 0.62, lr * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // One pink lotus flower.
  const fx = 1130, fy = 542 + Math.sin(t * 1.6 + 1130) * 2.4;
  ctx.fillStyle = '#f2a7c3';
  for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) {
    ctx.beginPath();
    ctx.ellipse(fx + Math.sin(a) * 15, fy - Math.cos(a) * 8, 8, 15, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(fx, fy - 4, 6, 0, Math.PI * 2); ctx.fill();
}

// The wooden pier: planks, posts into the water, lantern, bucket, crate.
export function drawPier(ctx, t, lanternLit) {
  ctx.fillStyle = '#5d4030';
  for (const px of [36, 150, 262, 338]) {
    ctx.fillRect(px, DECK_Y, 17, 190);
    ctx.fillStyle = 'rgba(20,40,50,0.35)';
    ctx.fillRect(px, WATER_Y + 26, 17, 164);
    ctx.fillStyle = '#5d4030';
  }
  for (let i = 0; i < 9; i++) {
    const x = i * 42 - 6;
    ctx.fillStyle = i % 2 ? '#8a6242' : '#966e4a';
    ctx.fillRect(x, DECK_Y - 14, 40, 15);
    ctx.strokeStyle = 'rgba(60,38,22,0.6)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, DECK_Y - 13.5, 39, 14);
    ctx.fillStyle = 'rgba(255,225,180,0.20)';
    ctx.fillRect(x, DECK_Y - 14, 40, 3);
  }
  ctx.fillStyle = '#6e4c32';
  ctx.fillRect(0, DECK_Y + 1, PIER_END_X + 8, 9);
  // Bucket with a caught fish tail sticking out.
  ctx.fillStyle = '#7d8a92';
  ctx.beginPath();
  ctx.moveTo(158, DECK_Y - 14); ctx.lineTo(196, DECK_Y - 14);
  ctx.lineTo(190, DECK_Y - 48); ctx.lineTo(164, DECK_Y - 48);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d6a72';
  ctx.fillRect(162, DECK_Y - 52, 30, 6);
  ctx.fillStyle = '#e08a3c';
  const flop = Math.sin(t * 6) * 5;
  ctx.beginPath();
  ctx.moveTo(177, DECK_Y - 50);
  ctx.lineTo(164 + flop, DECK_Y - 74);
  ctx.lineTo(190 + flop, DECK_Y - 74);
  ctx.closePath(); ctx.fill();
  // Crate.
  ctx.fillStyle = '#a0744a';
  ctx.fillRect(66, DECK_Y - 52, 52, 38);
  ctx.strokeStyle = '#6e4c32'; ctx.lineWidth = 3;
  ctx.strokeRect(66, DECK_Y - 52, 52, 38);
  ctx.beginPath();
  ctx.moveTo(66, DECK_Y - 52); ctx.lineTo(118, DECK_Y - 14);
  ctx.moveTo(118, DECK_Y - 52); ctx.lineTo(66, DECK_Y - 14);
  ctx.stroke();
  // Lantern post at the pier end; glows when owned (or at dusk).
  ctx.fillStyle = '#4c3626';
  ctx.fillRect(330, DECK_Y - 118, 8, 104);
  ctx.fillRect(318, DECK_Y - 126, 32, 9);
  const flicker = 0.85 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23) * 0.05;
  if (lanternLit) {
    const g = ctx.createRadialGradient(334, DECK_Y - 102, 4, 334, DECK_Y - 102, 92);
    g.addColorStop(0, `rgba(255,205,110,${0.55 * flicker})`);
    g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(238, DECK_Y - 198, 192, 192);
  }
  ctx.fillStyle = lanternLit ? '#ffd98a' : '#9fb4ba';
  ctx.fillRect(324, DECK_Y - 117, 20, 28);
  ctx.strokeStyle = '#3a2a1e'; ctx.lineWidth = 2.5;
  ctx.strokeRect(324, DECK_Y - 117, 20, 28);
}

// The fisher and rod. pose: { bend 0..1, aimAngle, lineTo {x,y}|null,
// tension 0..1, reeling bool }. Returns the rod tip position.
export function drawFisher(ctx, t, pose) {
  const x = FISHER_X, feetY = DECK_Y - 14;
  const lean = pose.bend * 7;
  // Legs, boots.
  ctx.strokeStyle = '#33505e';
  ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, feetY - 58); ctx.lineTo(x - 16, feetY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6, feetY - 58); ctx.lineTo(x + 20, feetY - 4); ctx.stroke();
  ctx.fillStyle = '#2c2c30';
  ctx.fillRect(x - 30, feetY - 9, 26, 9);
  ctx.fillRect(x + 8, feetY - 9, 27, 9);
  // Coat torso leaning into the fight.
  ctx.fillStyle = '#c65b39';
  ctx.beginPath();
  ctx.moveTo(x - 19, feetY - 52);
  ctx.quadraticCurveTo(x - 22 + lean, feetY - 104, x - 6 + lean, feetY - 118);
  ctx.lineTo(x + 16 + lean, feetY - 116);
  ctx.quadraticCurveTo(x + 24 + lean, feetY - 84, x + 18, feetY - 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a84a2d';
  ctx.fillRect(x - 19, feetY - 62, 38, 9);
  // Head, beard, wide-brim hat.
  const hx = x + 5 + lean, hy = feetY - 134;
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(hx, hy, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.ellipse(hx + 7, hy + 15, 8, 12, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#24303a';
  ctx.beginPath(); ctx.arc(hx + 8, hy - 2, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#38618c';
  ctx.beginPath(); ctx.ellipse(hx, hy - 11, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx - 1, hy - 18, 16, 11, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(hx - 16, hy - 15, 31, 4);
  // Arms to the rod grip.
  const gripX = x + 34 + lean, gripY = feetY - 96;
  ctx.strokeStyle = '#c65b39';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(x + 12 + lean, feetY - 108); ctx.lineTo(gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8 + lean, feetY - 100); ctx.lineTo(gripX - 13, gripY + 9); ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6.5, 0, Math.PI * 2); ctx.fill();

  // Rod: quadratic curve, tip pulled down/right by bend.
  const rodLen = 218;
  const ang = pose.aimAngle;
  const straightX = gripX + Math.cos(ang) * rodLen;
  const straightY = gripY + Math.sin(ang) * rodLen;
  const tipX = straightX - pose.bend * 34;
  const tipY = straightY + pose.bend * 74;
  const midX = gripX + Math.cos(ang) * rodLen * 0.55;
  const midY = gripY + Math.sin(ang) * rodLen * 0.55 + pose.bend * 16;
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(gripX - Math.cos(ang) * 26, gripY - Math.sin(ang) * 26); ctx.lineTo(gripX, gripY); ctx.stroke();
  ctx.strokeStyle = pose.rodColor || '#7a5230';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(gripX, gripY);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  // Reel spool, spinning while reeling.
  ctx.fillStyle = '#39424a';
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 13, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c8d4da'; ctx.lineWidth = 2.5;
  const spin = pose.reeling ? t * 22 : 0.6;
  ctx.beginPath();
  ctx.moveTo(gripX - 4 + Math.cos(spin) * 8, gripY + 13 + Math.sin(spin) * 8);
  ctx.lineTo(gripX - 4 - Math.cos(spin) * 8, gripY + 13 - Math.sin(spin) * 8);
  ctx.stroke();

  // The line: taut and shivering under tension, sagging when slack.
  if (pose.lineTo) {
    const sag = (1 - pose.tension) * 46;
    const shiver = pose.tension > 0.72 ? Math.sin(t * 55) * 2.2 : 0;
    ctx.strokeStyle = pose.tension > 0.85 ? 'rgba(255,120,90,0.95)' : 'rgba(240,248,250,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo(
      (tipX + pose.lineTo.x) / 2 + shiver,
      (tipY + pose.lineTo.y) / 2 + sag,
      pose.lineTo.x, pose.lineTo.y,
    );
    ctx.stroke();
  }
  return { x: tipX, y: tipY, gripX, gripY };
}

// Bobber: red-and-white float with ripples; dunked deep on a bite.
export function drawBobber(ctx, x, y, dunk, t) {
  ctx.strokeStyle = 'rgba(230,250,248,0.55)';
  for (let i = 0; i < 3; i++) {
    const r = 12 + ((t * 26 + i * 17) % 46);
    ctx.globalAlpha = Math.max(0, 0.55 - r / 90);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, WATER_Y + 4, r, r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const by = y + dunk * 15;
  ctx.fillStyle = '#f4f6f2';
  ctx.beginPath(); ctx.arc(x, by, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e23b3b';
  ctx.beginPath(); ctx.arc(x, by, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 2, by - 22, 4, 14);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(x, by - 24, 4.5, 0, Math.PI * 2); ctx.fill();
}

// Splash particles and expanding rings, updated by the game loop.
export function makeParticles() { return { drops: [], rings: [] }; }
export function splash(p, x, y, power, rng) {
  const n = Math.round(14 + power * 30);
  for (let i = 0; i < n; i++) {
    p.drops.push({
      x: x + (rng() - 0.5) * 26, y,
      vx: (rng() - 0.5) * (120 + power * 260),
      vy: -(90 + rng() * (170 + power * 300)),
      r: 1.6 + rng() * 3.4, life: 0.55 + rng() * 0.5,
    });
  }
  p.rings.push({ x, y: WATER_Y + 4, r: 8, max: 54 + power * 90, life: 1 });
}
export function updateParticles(p, dt) {
  for (const d of p.drops) { d.vy += 760 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt; }
  p.drops = p.drops.filter((d) => d.life > 0 && d.y < WATER_Y + 30);
  for (const r of p.rings) { r.r += (r.max - r.r) * dt * 3.2; r.life -= dt * 1.1; }
  p.rings = p.rings.filter((r) => r.life > 0);
}
export function drawParticles(ctx, p) {
  ctx.fillStyle = 'rgba(235,250,250,0.9)';
  for (const d of p.drops) {
    ctx.globalAlpha = Math.min(1, d.life * 2);
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const r of p.rings) {
    ctx.strokeStyle = `rgba(230,250,248,${0.6 * r.life})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
  }
}
