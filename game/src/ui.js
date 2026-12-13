// ui.js — all interface drawing: the always-on HUD (day, light left, coins,
// quota bar, catch count, rod+bait), cast-power and tension bars, the catch
// card, the combined catch-log + tackle-shop panel, title and day summary.
import { SPECIES, RODS, BAITS, UPGRADES, RARITIES, RARITY_COLORS, ZONES } from './species.js';
import { drawFish, fishLengthForKg } from './fishart.js';
import { W, H } from './world.js';

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.fillStyle = `rgba(16,34,44,${alpha})`;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.55)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
}

export function text(ctx, str, x, y, size, color = '#f4efe2', align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(8,20,28,0.55)';
  ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function bar(ctx, x, y, w, h, frac, fill, back = 'rgba(10,24,32,0.65)') {
  ctx.fillStyle = back;
  roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  if (frac > 0.005) {
    ctx.fillStyle = fill;
    roundRect(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * Math.min(1, frac)), h - 4, (h - 4) / 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(244,239,226,0.5)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, h / 2); ctx.stroke();
}

function coinIcon(ctx, x, y, r = 11) {
  ctx.fillStyle = '#ffc94d';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c78d1e'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y, r - 2, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'c', x, y + 1, r * 1.15, '#8a5f10', 'center');
}

// Top HUD strip + bottom controls hint. Always visible during play.
export function drawHud(ctx, g) {
  panel(ctx, 14, 12, 1252, 64, 0.72);
  text(ctx, `DAY ${g.day}`, 34, 44, 30, '#ffd98a');
  // Light-left bar: the day itself is the timer.
  text(ctx, 'LIGHT', 168, 30, 15, '#bcd6dc');
  const lightFrac = Math.max(0, g.timeLeft / g.dayLength);
  bar(ctx, 168, 44, 210, 17, lightFrac, lightFrac < 0.22 ? '#e2604d' : '#ffb84d');
  text(ctx, `${Math.ceil(g.timeLeft)}s`, 388, 53, 20, '#f4efe2');
  coinIcon(ctx, 462, 44, 13);
  text(ctx, `${g.coins}`, 484, 44, 30, '#ffd94d');
  text(ctx, 'QUOTA', 592, 30, 15, '#bcd6dc');
  bar(ctx, 592, 44, 178, 17, g.dayEarned / g.quota, g.dayEarned >= g.quota ? '#7fd08a' : '#5db9e8');
  text(ctx, `${g.dayEarned}/${g.quota}c`, 780, 53, 20, g.dayEarned >= g.quota ? '#7fd08a' : '#f4efe2');
  text(ctx, `${g.catchesToday} caught`, 898, 44, 24, '#f4efe2');
  text(ctx, `${RODS[g.rodIdx].name} · ${BAITS[g.baitIdx].name}`, 1246, 44, 18, '#bcd6dc', 'right', 'normal');

  ctx.fillStyle = 'rgba(10,24,32,0.55)';
  ctx.fillRect(0, H - 34, W, 34);
  text(ctx, 'Hold SPACE / mouse: charge cast · release: cast · bite: click to hook · hold: reel, release: ease · L log · S shop · B bait · P pause · M mute',
    W / 2, H - 17, 17, '#d8e6e2', 'center', 'normal');
}

// Cast charge meter with the three depth zones marked on it.
export function drawPowerMeter(ctx, power01, zone) {
  const x = 430, y = 706, w = 520, h = 30;
  panel(ctx, x - 18, y - 44, w + 36, 96, 0.8);
  text(ctx, `CAST POWER — landing in the ${ZONES[zone].name}`, x + w / 2, y - 24, 21, '#ffd98a', 'center');
  const zoneColors = ['#7fd08a', '#ffb84d', '#5db9e8'];
  const bounds = [0, 0.38, 0.72, 1];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = zoneColors[i] + '55';
    ctx.fillRect(x + bounds[i] * w, y, (bounds[i + 1] - bounds[i]) * w, h);
    text(ctx, ZONES[i].name.toUpperCase(), x + (bounds[i] + bounds[i + 1]) / 2 * w, y + h + 15, 14, zoneColors[i], 'center');
  }
  bar(ctx, x, y, w, h, power01, zoneColors[zone], 'rgba(10,24,32,0.25)');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + power01 * w - 2, y - 5, 4, h + 10);
}

// The reeling tension bar: green safe band, red snap zone, slack warning.
export function drawTensionMeter(ctx, g) {
  const x = 390, y = 688, w = 560, h = 34;
  panel(ctx, x - 20, y - 52, w + 40, 118, 0.82);
  const label = g.surge ? '⚠ SURGE — EASE OFF!' : g.reeling ? 'REELING…' : 'EASING — hold to reel';
  text(ctx, label, x + w / 2 - 30, y - 30, 24, g.surge ? '#ff9d7a' : '#ffd98a', 'center');
  text(ctx, `${g.distance.toFixed(1)} m`, x + w, y - 30, 24, '#f4efe2', 'right');
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#5db9e8');
  grad.addColorStop(0.35, '#7fd08a');
  grad.addColorStop(0.72, '#ffb84d');
  grad.addColorStop(0.92, '#e2604d');
  grad.addColorStop(1, '#ff2e2e');
  ctx.fillStyle = 'rgba(10,24,32,0.7)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = grad;
  roundRect(ctx, x + 3, y + 3, (w - 6) * Math.min(1, g.tension / 100), h - 6, 6); ctx.fill();
  // Safe-band ticks.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const f of [0.25, 0.78]) ctx.fillRect(x + f * w - 1.5, y - 4, 3, h + 8);
  text(ctx, 'SLACK', x + 34, y + h + 16, 14, '#5db9e8', 'center');
  text(ctx, 'SAFE', x + w * 0.51, y + h + 16, 14, '#7fd08a', 'center');
  text(ctx, 'SNAP!', x + w - 36, y + h + 16, 15, '#ff7a5c', 'center');
}

// Big centre banner ("BITE!", "SURGE!", "LINE SNAPPED…") with a pop scale.
export function drawBanner(ctx, str, sub, color, pop = 1) {
  ctx.save();
  ctx.translate(W / 2, 218);
  ctx.scale(pop, pop);
  text(ctx, str, 0, 0, 76, color, 'center');
  if (sub) text(ctx, sub, 0, 58, 26, '#f4efe2', 'center');
  ctx.restore();
}

// The catch card: species portrait, weight, rarity, coins, NEW flag.
export function drawCatchCard(ctx, g, t) {
  const c = g.lastCatch;
  if (!c) return;
  const sp = c.species;
  const x = 340, y = 150, w = 600, h = 430;
  ctx.fillStyle = 'rgba(8,20,28,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h, 0.94);
  ctx.strokeStyle = RARITY_COLORS[sp.rarity];
  ctx.lineWidth = 4;
  roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 14); ctx.stroke();
  text(ctx, 'CAUGHT!', W / 2, y + 48, 44, '#ffd98a', 'center');
  // Portrait pool.
  const pool = ctx.createLinearGradient(0, y + 84, 0, y + 264);
  pool.addColorStop(0, '#2e7d8c');
  pool.addColorStop(1, '#123c4e');
  ctx.fillStyle = pool;
  roundRect(ctx, x + 40, y + 84, w - 80, 180, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(220,245,240,0.5)'; ctx.lineWidth = 2;
  roundRect(ctx, x + 40, y + 84, w - 80, 180, 14); ctx.stroke();
  const len = Math.min(400, fishLengthForKg(c.kg) * 2.1);
  drawFish(ctx, sp, W / 2, y + 174 + Math.sin(t * 2.4) * 5, len, 1, t * 5);
  text(ctx, sp.name, W / 2, y + 304, 42, '#ffffff', 'center');
  text(ctx, RARITIES[sp.rarity].toUpperCase(), W / 2, y + 342, 24, RARITY_COLORS[sp.rarity], 'center');
  text(ctx, `${c.kg.toFixed(2)} kg`, x + 118, y + 392, 32, '#bcd6dc', 'center');
  coinIcon(ctx, W / 2 - 52, y + 392, 14);
  text(ctx, `+${c.coins}c`, W / 2 + 8, y + 392, 36, '#ffd94d', 'center');
  text(ctx, `catch #${g.catchesToday} today`, x + w - 112, y + 392, 21, '#bcd6dc', 'center', 'normal');
  if (c.isNew) {
    ctx.save();
    ctx.translate(x + w - 92, y + 66);
    ctx.rotate(0.22);
    ctx.fillStyle = '#e2604d';
    roundRect(ctx, -86, -24, 172, 48, 12); ctx.fill();
    text(ctx, 'NEW SPECIES!', 0, 1, 23, '#ffffff', 'center');
    ctx.restore();
  }
  text(ctx, 'click / SPACE to cast again', W / 2, y + h + 34, 22, '#f4efe2', 'center');
}

// Shop row geometry, shared by drawing and mouse hit-testing.
export function shopRowRect(i) {
  return { x: 668, y: 252 + i * 58, w: 372, h: 50 };
}

// Combined panel: catch log (what the day was worth) + tackle shop.
export function drawLogShop(ctx, g, mode) {
  ctx.fillStyle = 'rgba(8,20,28,0.5)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 180, 104, 920, 592, 0.95);
  text(ctx, '📖 CATCH LOG', 216, 142, 32, '#ffd98a');
  text(ctx, '🛒 TACKLE SHOP', 668, 142, 32, '#ffd98a');
  text(ctx, `Day ${g.day} · ${g.catchesToday} catches · worth ${g.dayEarned}c of ${g.quota}c quota`,
    216, 178, 20, '#bcd6dc', 'left', 'normal');
  coinIcon(ctx, 950, 142, 13);
  text(ctx, `${g.coins}`, 972, 142, 30, '#ffd94d');

  // Log table: species, count, best weight, total value.
  text(ctx, 'SPECIES', 216, 214, 16, '#8fb4bc');
  text(ctx, '×', 428, 214, 16, '#8fb4bc', 'center');
  text(ctx, 'BEST', 492, 214, 16, '#8fb4bc', 'center');
  text(ctx, 'VALUE', 606, 214, 16, '#8fb4bc', 'right');
  let ly = 244;
  let shown = 0;
  for (const sp of SPECIES) {
    const e = g.log[sp.id];
    if (!e || e.count === 0) continue;
    shown++;
    if (shown > 9) break;
    drawFish(ctx, sp, 248, ly, 52, 1, 1.2);
    text(ctx, sp.name, 282, ly, 20, RARITY_COLORS[sp.rarity]);
    text(ctx, `${e.count}`, 428, ly, 20, '#f4efe2', 'center');
    text(ctx, `${e.best.toFixed(1)}kg`, 492, ly, 19, '#bcd6dc', 'center', 'normal');
    text(ctx, `${e.total}c`, 606, ly, 20, '#ffd94d', 'right');
    ly += 40;
  }
  if (shown === 0) text(ctx, 'Nothing caught yet today.', 216, 260, 21, '#bcd6dc', 'left', 'normal');
  const speciesFound = SPECIES.filter((sp) => g.log[sp.id] && g.log[sp.id].count > 0).length;
  ctx.strokeStyle = 'rgba(255,214,140,0.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(216, 612); ctx.lineTo(606, 612); ctx.stroke();
  text(ctx, `Species ${speciesFound}/12`, 216, 640, 22, '#f4efe2');
  text(ctx, `Day worth ${g.dayEarned}c`, 606, 640, 24, '#ffd94d', 'right');
  text(ctx, `All-time: ${g.totalCatches} catches · ${g.totalEarned}c earned`, 216, 670, 18, '#8fb4bc', 'left', 'normal');

  // Shop rows: click or number keys 1-7 to buy.
  UPGRADES.forEach((up, i) => {
    const r = shopRowRect(i);
    const owned = g.owned.has(up.id);
    const afford = g.coins >= up.price;
    ctx.fillStyle = owned ? 'rgba(70,130,90,0.35)' : afford ? 'rgba(50,90,110,0.55)' : 'rgba(40,50,58,0.45)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    ctx.strokeStyle = owned ? '#7fd08a' : afford ? 'rgba(255,214,140,0.7)' : 'rgba(150,165,170,0.35)';
    ctx.lineWidth = 1.8;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
    text(ctx, `${i + 1}`, r.x + 20, r.y + 25, 20, '#8fb4bc', 'center');
    text(ctx, up.name, r.x + 42, r.y + 17, 21, owned ? '#bfe8c8' : '#ffffff');
    text(ctx, up.blurb, r.x + 42, r.y + 38, 15, '#a8c4cc', 'left', 'normal');
    if (owned) text(ctx, 'OWNED ✓', r.x + r.w - 16, r.y + 25, 19, '#7fd08a', 'right');
    else {
      coinIcon(ctx, r.x + r.w - 74, r.y + 25, 10);
      text(ctx, `${up.price}`, r.x + r.w - 16, r.y + 25, 22, afford ? '#ffd94d' : '#e2604d', 'right');
    }
  });
  text(ctx, mode === 'shop' ? 'Click / 1-7 to buy · B cycles bait · S or Esc to close'
    : 'L or Esc to close · S for the shop', W / 2, 724, 20, '#f4efe2', 'center');
}

// Title screen over the live lake scene.
export function drawTitle(ctx, t) {
  ctx.fillStyle = 'rgba(8,20,28,0.38)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'TIDELEDGER', W / 2, 168, 96, '#ffd98a', 'center');
  text(ctx, 'Every fish goes in the book. Every day must pay.', W / 2, 228, 28, '#f4efe2', 'center', 'normal');
  panel(ctx, 340, 272, 600, 252, 0.88);
  const lines = [
    '🎣  12 species · 3 rods · 4 baits · 7 upgrades',
    '🌅  120 seconds of light a day, 7 days to prove it',
    '🪙  Meet the daily coin quota or the ledger closes',
    '🐋  Old Gildscale, the golden legend, waits deep',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 322 + i * 46, 24, '#e8f0ea', 'center', 'normal'));
  const pulse = 0.75 + Math.sin(t * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, '— click or press SPACE to fish —', W / 2, 584, 32, '#ffffff', 'center');
  ctx.globalAlpha = 1;
  text(ctx, 'Hold to charge a cast · click on the bite · reel against the surges, ease before the snap',
    W / 2, 634, 20, '#d8e6e2', 'center', 'normal');
}

// End-of-day ledger page: catches, earnings, quota verdict, best fish.
export function drawDaySummary(ctx, g) {
  ctx.fillStyle = 'rgba(8,20,28,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 320, 130, 640, 500, 0.95);
  const met = g.dayEarned >= g.quota;
  text(ctx, `DAY ${g.day} — LEDGER CLOSED`, W / 2, 190, 42, '#ffd98a', 'center');
  const rows = [
    ['Fish caught', `${g.catchesToday}`],
    ['Species today', `${g.speciesToday}`],
    ['Day worth', `${g.dayEarned}c`],
    ['Quota', `${g.quota}c`],
    ['Best catch', g.bestToday ? `${g.bestToday.species.name} · ${g.bestToday.kg.toFixed(2)} kg · ${g.bestToday.coins}c` : '—'],
    ['Purse', `${g.coins}c`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 410, 258 + i * 50, 25, '#bcd6dc', 'left', 'normal');
    text(ctx, v, 870, 258 + i * 50, 27, '#ffffff', 'right');
  });
  if (g.gameWon) {
    text(ctx, '🏆 SEVEN DAYS PAID — THE LAKE IS YOURS', W / 2, 572, 30, '#ffd94d', 'center');
    text(ctx, 'SPACE: fish on, endless ledger · R: new game', W / 2, 612, 21, '#f4efe2', 'center', 'normal');
  } else if (met) {
    text(ctx, `✓ QUOTA MET — Day ${g.day + 1} asks ${g.nextQuota}c`, W / 2, 572, 30, '#7fd08a', 'center');
    text(ctx, 'SPACE / click: start the next day (shop first with S)', W / 2, 612, 21, '#f4efe2', 'center', 'normal');
  } else {
    text(ctx, '✗ QUOTA MISSED — THE LEDGER CLOSES', W / 2, 572, 30, '#ff9d7a', 'center');
    text(ctx, `You lasted ${g.day} day${g.day > 1 ? 's' : ''} · ${g.totalCatches} catches · SPACE / R: try again`, W / 2, 612, 21, '#f4efe2', 'center', 'normal');
  }
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,20,28,0.5)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'PAUSED', W / 2, 350, 64, '#ffd98a', 'center');
  text(ctx, 'P or Esc to keep fishing · R to restart', W / 2, 412, 24, '#f4efe2', 'center', 'normal');
}
