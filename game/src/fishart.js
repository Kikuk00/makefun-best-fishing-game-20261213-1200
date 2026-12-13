// fishart.js — procedural fish portraits: all 12 species drawn from their
// data (4 body shapes, 5 pattern styles, per-species colours), with a
// swimming tail wiggle, fins, gill, eye and a wet specular highlight.
export function fishLengthForKg(kg) {
  return 46 + Math.min(150, Math.cbrt(kg) * 52);
}

// Draw one fish centred at (x, y), `len` px nose-to-tail, facing dir (+1/-1).
// wiggle is a phase in radians; alpha lets underwater shadows reuse the art.
export function drawFish(ctx, sp, x, y, len, dir, wiggle, alpha = 1) {
  const hRatio = { slim: 0.30, round: 0.46, long: 0.22, deep: 0.55 }[sp.shape] || 0.34;
  const h = len * hRatio;
  const sway = Math.sin(wiggle) * len * 0.045;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;

  // Tail fin, forked, beating against the body sway.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.34, 0);
  ctx.quadraticCurveTo(-len * 0.50, -h * 0.60 + sway, -len * 0.54, -h * 0.66 + sway);
  ctx.quadraticCurveTo(-len * 0.45, sway * 0.6, -len * 0.54, h * 0.66 + sway);
  ctx.quadraticCurveTo(-len * 0.50, h * 0.60 + sway, -len * 0.34, 0);
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.16, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -h * 0.95, len * 0.20, -h * 0.40);
  ctx.quadraticCurveTo(len * 0.02, -h * 0.30, -len * 0.16, -h * 0.42);
  ctx.fill();

  // Body: teardrop with a blunt nose, bent a touch by the swim sway.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.62, sp.body);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.34, -h * 0.52, len * 0.02, -h * 0.5);
  ctx.quadraticCurveTo(-len * 0.30, -h * 0.44 + sway * 0.4, -len * 0.38, sway * 0.5);
  ctx.quadraticCurveTo(-len * 0.30, h * 0.44 + sway * 0.4, len * 0.02, h * 0.5);
  ctx.quadraticCurveTo(len * 0.34, h * 0.52, len * 0.5, 0);
  ctx.fill();

  // Patterns, clipped to the body silhouette.
  ctx.save();
  ctx.clip();
  if (alpha > 0.9) drawPattern(ctx, sp, len, h, sway);
  // Wet highlight along the back (skipped for underwater silhouettes).
  ctx.fillStyle = alpha > 0.9 ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0)';
  ctx.beginPath();
  ctx.ellipse(len * 0.08, -h * 0.30, len * 0.30, h * 0.13, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Pectoral fin, gill curve, eye, mouth.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, h * 0.12);
  ctx.quadraticCurveTo(len * 0.02, h * 0.55, -len * 0.08, h * 0.58);
  ctx.quadraticCurveTo(len * 0.04, h * 0.22, len * 0.16, h * 0.12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,35,0.35)';
  ctx.lineWidth = Math.max(1.5, len * 0.012);
  ctx.beginPath();
  ctx.arc(len * 0.30, 0, h * 0.42, -1.1, 1.1);
  ctx.stroke();
  const eyeR = Math.max(2.4, len * 0.035);
  ctx.fillStyle = alpha > 0.9 ? '#10181d' : 'rgba(16,24,29,0)';
  ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.14, eyeR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(len * 0.36 + eyeR * 0.35, -h * 0.14 - eyeR * 0.35, eyeR * 0.38, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,35,0.55)';
  ctx.beginPath();
  ctx.arc(len * 0.47, h * 0.06, len * 0.045, 0.4, 2.4);
  ctx.stroke();
  if (sp.id === 'catfish') drawWhiskers(ctx, len, h);
  ctx.restore();
}

function drawPattern(ctx, sp, len, h, sway) {
  ctx.fillStyle = sp.accent;
  if (sp.pattern === 'stripes') {
    ctx.globalAlpha *= 0.55;
    for (let i = 0; i < 5; i++) {
      const bx = len * (0.22 - i * 0.13);
      ctx.beginPath();
      ctx.ellipse(bx, sway * 0.3, len * 0.028, h * 0.52, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'bands') {
    ctx.globalAlpha *= 0.4;
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(len * (0.18 - i * 0.16), -h * 0.55, len * 0.055, h * 1.1);
    }
  } else if (sp.pattern === 'spots') {
    ctx.globalAlpha *= 0.65;
    const spots = [[0.24, -0.2], [0.08, 0.12], [-0.06, -0.26], [-0.18, 0.05], [0.16, 0.28], [-0.28, -0.14], [0.0, -0.05]];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.ellipse(len * sx, h * sy, len * 0.045, h * 0.13, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'glow') {
    ctx.globalAlpha *= 0.9;
    ctx.shadowColor = sp.accent;
    ctx.shadowBlur = 14;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(len * (0.3 - i * 0.12), Math.sin(i * 1.7) * h * 0.18, Math.max(2, len * 0.02), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
}

function drawWhiskers(ctx, len, h) {
  ctx.strokeStyle = 'rgba(40,50,38,0.8)';
  ctx.lineWidth = Math.max(1.4, len * 0.01);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(len * 0.46, h * 0.10 * s);
    ctx.quadraticCurveTo(len * 0.62, h * 0.30 * s, len * 0.70, h * 0.16 * s);
    ctx.stroke();
  }
}

// A dark underwater silhouette of a species, for shadows under the surface.
export function drawFishShadow(ctx, sp, x, y, len, dir, wiggle) {
  const ghost = { ...sp, body: '#0d2e3d', belly: '#0d2e3d', fin: '#0d2e3d', accent: '#0d2e3d', pattern: 'none' };
  drawFish(ctx, ghost, x, y, len, dir, wiggle, 0.42);
}
