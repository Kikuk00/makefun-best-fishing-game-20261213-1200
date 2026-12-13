// main.js — boot, canvas scaling, keyboard+mouse input, the frame loop,
// and ?shot=cover|fight|catch|shop&seed=N deterministic screenshot staging.
import { Game } from './game.js';
import { Sfx } from './audio.js';
import { W, H } from './world.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const sfx = new Sfx();
const game = new Game(seed, sfx);
const shot = params.get('shot');
if (shot) game.stageShot(shot);

// Fit the 1280x800 stage into the window, letterboxed, crisp on retina.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H,
  };
}

let mouseDown = false;
canvas.addEventListener('mousedown', (event) => {
  const p = toGameCoords(event);
  sfx.ensure();
  if (game.panel) { game.clickPanel(p.x, p.y); return; }
  mouseDown = true;
  game.onPress();
});
window.addEventListener('mouseup', () => {
  if (mouseDown) { mouseDown = false; game.onRelease(); }
});
canvas.addEventListener('mousemove', (event) => {
  const p = toGameCoords(event);
  // Mouse height steers the rod angle while aiming.
  const t = Math.max(0, Math.min(1, (560 - p.y) / 460));
  game.aimAngle = -0.38 - t * 0.72;
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'spacebar') {
    event.preventDefault();
    sfx.ensure();
    if (!game.panel) game.onPress();
  } else if (key === 'l') game.togglePanel('log');
  else if (key === 's') game.togglePanel('shop');
  else if (key === 'b') { if (!game.panel) game.cycleBait(); }
  else if (key === 'm') {
    sfx.ensure();
    const muted = sfx.toggleMute();
    game.showBanner(muted ? 'Sound off' : 'Sound on', '', '#bfe3ff', 0.9);
  } else if (key === 'p') game.paused = !game.paused;
  else if (key === 'escape') {
    if (game.panel) game.panel = null;
    else game.paused = !game.paused;
  } else if (key === 'r') { game.reset(); game.state = 'aim'; }
  else if (key === 'arrowup') game.aimAngle = Math.max(-1.15, game.aimAngle - 0.06);
  else if (key === 'arrowdown') game.aimAngle = Math.min(-0.3, game.aimAngle + 0.06);
  else if (game.panel === 'shop' && key >= '1' && key <= '7') game.buyUpgrade(Number(key) - 1);
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') game.onRelease();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  game.render(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
