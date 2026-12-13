// game.js — Tideledger's state machine and renderer: title -> aim -> charge
// -> cast -> wait (nibbles) -> bite window -> tension fight (surges, slack,
// snap) -> catch card, with 120-second quota days, a 7-upgrade shop, a
// 12-species catch log, pause, and deterministic ?shot= staging.
import { SPECIES, RODS, BAITS, UPGRADES, ZONES, makeRng, zoneForCast, pickSpecies, rollCatch, quotaForDay } from './species.js';
import { drawFish, drawFishShadow, fishLengthForKg } from './fishart.js';
import {
  W, H, WATER_Y, PIER_END_X, drawBackdrop, drawShorePlants, drawPier, drawFisher,
  drawBobber, makeParticles, splash, updateParticles, drawParticles,
} from './world.js';
import {
  drawHud, drawPowerMeter, drawTensionMeter, drawBanner, drawCatchCard,
  drawLogShop, drawTitle, drawDaySummary, drawPaused, shopRowRect, text,
} from './ui.js';

const ROD_COLORS = ['#7a5230', '#3c4652', '#7fd4c9'];

export class Game {
  constructor(seed, sfx) {
    this.rng = makeRng(seed);
    this.sfx = sfx;
    this.frozen = false;
    this.reset();
  }

  reset() {
    this.state = 'title';
    this.time = 0;
    this.day = 1;
    this.coins = 40;
    this.owned = new Set();
    this.rodIdx = 0;
    this.baitIdx = 0;
    this.log = {};
    for (const sp of SPECIES) this.log[sp.id] = { count: 0, best: 0, total: 0 };
    this.totalCatches = 0;
    this.totalEarned = 0;
    this.gameWon = false;
    this.paused = false;
    this.panel = null; // 'log' | 'shop'
    this.banner = null;
    this.particles = makeParticles();
    this.shadows = [];
    for (let i = 0; i < 6; i++) {
      this.shadows.push({
        sp: SPECIES[Math.floor(this.rng() * 8)],
        x: 460 + this.rng() * 720, y: 560 + this.rng() * 170,
        dir: this.rng() < 0.5 ? -1 : 1, speed: 22 + this.rng() * 34,
        len: 56 + this.rng() * 70, phase: this.rng() * 9,
      });
    }
    this.startDay(1, true);
    this.state = 'title';
  }

  startDay(day, first = false) {
    this.day = day;
    this.quota = quotaForDay(day);
    this.nextQuota = quotaForDay(day + 1);
    this.dayLength = 120 + (this.owned.has('lantern') ? 30 : 0);
    this.timeLeft = this.dayLength;
    this.dayEarned = 0;
    this.catchesToday = 0;
    this.speciesToday = 0;
    this.bestToday = null;
    this.seenToday = new Set();
    this.pendingDayEnd = false;
    this.toAim();
    if (!first) this.showBanner(`DAY ${day}`, `Quota ${this.quota}c before the light goes`, '#ffd98a', 2.2);
  }

  toAim() {
    this.state = 'aim';
    this.power = 0.45;
    this.powerDir = 1;
    this.aimAngle = -0.78;
    this.bobber = null;
    this.hooked = null;
    this.tension = 0;
    this.surge = false;
    this.reeling = false;
  }

  showBanner(str, sub, color, dur = 1.4) {
    this.banner = { str, sub, color, until: this.time + dur, born: this.time };
  }

  // ---- input edges (main.js maps Space / mouse onto these) ----
  onPress() {
    this.sfx.ensure();
    if (this.paused) return;
    if (this.panel) return;
    switch (this.state) {
      case 'title': this.state = 'aim'; this.sfx.dayBell(); break;
      case 'aim': this.state = 'charge'; this.power = 0; this.powerDir = 1; break;
      case 'wait': this.scareFish(); break;
      case 'bite': this.hookFish(); break;
      case 'fight': this.reeling = true; break;
      case 'caught': this.dismissCatch(); break;
      case 'dayend': this.advanceDay(); break;
      default: break;
    }
  }

  onRelease() {
    if (this.state === 'charge' && !this.panel && !this.paused) this.castLine();
    if (this.state === 'fight') this.reeling = false;
  }

  togglePanel(kind) {
    if (this.state === 'title' || this.state === 'dayend') {
      if (this.state === 'dayend' && kind === 'shop' && this.dayEarned >= this.quota) {
        this.panel = this.panel === 'shop' ? null : 'shop';
      }
      return;
    }
    this.panel = this.panel === kind ? null : kind;
  }

  cycleBait() {
    for (let step = 1; step <= 4; step++) {
      const next = (this.baitIdx + step) % 4;
      if (next === 0 || this.owned.has(`bait${next}`)) { this.baitIdx = next; break; }
    }
    this.showBanner(BAITS[this.baitIdx].name, BAITS[this.baitIdx].blurb, '#bfe3ff', 1.1);
  }

  buyUpgrade(i) {
    const up = UPGRADES[i];
    if (!up || this.owned.has(up.id)) return;
    if (up.kind === 'rod' && up.index === 2 && !this.owned.has('rod1')) {
      this.showBanner('Carbon Rod first', 'Gear is bought in order', '#ff9d7a', 1.2);
      this.sfx.denied(); return;
    }
    if (up.kind === 'bait' && up.index > 1 && !this.owned.has(`bait${up.index - 1}`)) {
      this.showBanner('Earlier bait first', 'Gear is bought in order', '#ff9d7a', 1.2);
      this.sfx.denied(); return;
    }
    if (this.coins < up.price) {
      this.showBanner('Not enough coins', `${up.name} costs ${up.price}c — you hold ${this.coins}c`, '#ff9d7a', 1.3);
      this.sfx.denied(); return;
    }
    this.coins -= up.price;
    this.owned.add(up.id);
    if (up.kind === 'rod') this.rodIdx = up.index;
    if (up.kind === 'bait') this.baitIdx = up.index;
    if (up.kind === 'lantern') { this.dayLength += 30; this.timeLeft += 30; }
    this.sfx.buy();
    this.showBanner(up.name, up.blurb, '#7fd08a', 1.4);
  }

  clickPanel(x, y) {
    if (this.panel !== 'shop') return false;
    for (let i = 0; i < UPGRADES.length; i++) {
      const r = shopRowRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        this.buyUpgrade(i);
        return true;
      }
    }
    return false;
  }

  // ---- casting ----
  castTargetX(power) {
    return PIER_END_X + 90 + power * 640 * RODS[this.rodIdx].cast;
  }

  castLine() {
    this.state = 'castfly';
    this.castT = 0;
    this.castFrom = { x: 470, y: 300 };
    this.castToX = Math.min(1210, this.castTargetX(this.power));
    this.zone = zoneForCast(this.power);
    this.sfx.cast();
  }

  landBobber() {
    this.state = 'wait';
    this.bobber = { x: this.castToX, y: WATER_Y + 2, dunk: 0 };
    splash(this.particles, this.castToX, WATER_Y, 0.35, this.rng);
    this.sfx.splash(false);
    // The fish that will find this bait: species by bait + zone, then timing.
    this.approach = pickSpecies(this.rng, this.baitIdx, this.zone);
    this.biteAt = this.time + 2.0 + this.rng() * 3.6;
    this.nextNibble = this.time + 0.9 + this.rng() * 1.2;
    this.shadowX = this.castToX + (this.rng() < 0.5 ? -260 : 260);
  }

  scareFish() {
    splash(this.particles, this.bobber.x, WATER_Y, 0.5, this.rng);
    this.sfx.escape();
    this.showBanner('Spooked it!', 'Wait for the dunk — then strike', '#ff9d7a', 1.2);
    this.afterCastResolved();
  }

  startBite() {
    this.state = 'bite';
    this.biteDeadline = this.time + Math.max(0.62, 0.95 - this.approach.rarity * 0.07);
    this.bobber.dunk = 1;
    splash(this.particles, this.bobber.x, WATER_Y, 0.55, this.rng);
    this.sfx.bite();
    this.showBanner('BITE!', 'Click / SPACE — hook it!', '#ffd94d', 0.9);
  }

  hookFish() {
    const rolled = rollCatch(this.rng, this.approach);
    this.hooked = rolled;
    this.state = 'fight';
    this.distance = Math.max(3.2, (this.bobber.x - PIER_END_X) / 52);
    this.tension = 38;
    this.surge = false;
    this.surgeWarn = false;
    this.phaseAt = this.time + 1.5 + this.rng() * 1.4;
    this.slackTime = 0;
    this.snapTime = 0;
    this.leapT = -1;
    this.nextLeap = this.time + 1.1;
    this.reelClickAt = 0;
    this.creakAt = 0;
    splash(this.particles, this.bobber.x, WATER_Y, 0.8, this.rng);
    this.sfx.hook();
    this.showBanner('HOOKED!', 'Hold to reel · ease off on the surge', '#7fd08a', 1.2);
  }

  loseFish(reason) {
    const x = this.fishPos().x;
    splash(this.particles, x, WATER_Y, 0.9, this.rng);
    if (reason === 'snap') {
      this.sfx.snap();
      this.showBanner('LINE SNAPPED!', 'Ease off before the red — braided line helps', '#ff7a5c', 1.8);
    } else if (reason === 'slack') {
      this.sfx.escape();
      this.showBanner('IT SHOOK FREE…', 'Too much slack lets the hook fall out', '#ff9d7a', 1.8);
    } else {
      this.sfx.escape();
      this.showBanner('IT GOT AWAY', 'The bite window is short — strike on the dunk', '#ff9d7a', 1.6);
    }
    this.hooked = null;
    this.afterCastResolved();
  }

  landFish() {
    const c = this.hooked;
    const entry = this.log[c.species.id];
    c.isNew = entry.count === 0;
    entry.count++;
    entry.best = Math.max(entry.best, c.kg);
    entry.total += c.coins;
    this.coins += c.coins;
    this.dayEarned += c.coins;
    this.totalEarned += c.coins;
    this.catchesToday++;
    this.totalCatches++;
    if (!this.seenToday.has(c.species.id)) { this.seenToday.add(c.species.id); this.speciesToday++; }
    if (!this.bestToday || c.coins > this.bestToday.coins) this.bestToday = c;
    this.lastCatch = c;
    this.hooked = null;
    this.state = 'caught';
    splash(this.particles, PIER_END_X + 40, WATER_Y, 1, this.rng);
    this.sfx.splash(true);
    this.sfx.fanfare(c.species.rarity);
    this.sfx.coin();
  }

  dismissCatch() {
    this.lastCatch = null;
    this.afterCastResolved();
  }

  afterCastResolved() {
    if (this.pendingDayEnd || this.timeLeft <= 0) this.endDay();
    else this.toAim();
  }

  endDay() {
    this.state = 'dayend';
    this.panel = null;
    this.sfx.dayBell();
    if (this.day >= 7 && this.dayEarned >= this.quota) this.gameWon = true;
  }

  advanceDay() {
    if (this.dayEarned < this.quota) { this.reset(); this.state = 'aim'; return; }
    this.startDay(this.day + 1);
    this.state = 'aim';
  }

  // ---- per-frame update ----
  update(dt) {
    if (this.frozen || this.paused) return;
    this.time += dt;
    updateParticles(this.particles, dt);
    for (const s of this.shadows) {
      s.x += s.dir * s.speed * dt;
      if (s.x > 1230) s.dir = -1;
      if (s.x < 420) s.dir = 1;
    }
    if (this.panel) return;

    const timed = ['aim', 'charge', 'castfly', 'wait', 'bite', 'fight'].includes(this.state);
    if (timed && this.state !== 'title') {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        if (['aim', 'charge', 'castfly', 'wait'].includes(this.state)) { this.endDay(); return; }
        this.pendingDayEnd = true;
      }
    }

    switch (this.state) {
      case 'charge':
        this.power += this.powerDir * dt * 0.85;
        if (this.power >= 1) { this.power = 1; this.powerDir = -1; }
        if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
        break;
      case 'castfly':
        this.castT += dt / 0.85;
        if (this.castT >= 1) this.landBobber();
        break;
      case 'wait': {
        this.shadowX += (this.bobber.x - this.shadowX) * Math.min(1, dt * 0.55);
        this.bobber.dunk = Math.max(0, this.bobber.dunk - dt * 3);
        if (this.time >= this.nextNibble && this.time < this.biteAt - 0.4) {
          this.bobber.dunk = 0.45;
          this.sfx.nibble();
          this.nextNibble = this.time + 0.8 + this.rng() * 1.1;
        }
        if (this.time >= this.biteAt) this.startBite();
        break;
      }
      case 'bite':
        if (this.time >= this.biteDeadline) this.loseFish('missed');
        break;
      case 'fight': this.updateFight(dt); break;
      default: break;
    }
  }

  updateFight(dt) {
    const sp = this.hooked.species;
    const rod = RODS[this.rodIdx];
    // Surge cycle: calm -> telegraphed tensing -> surge -> calm.
    if (this.time >= this.phaseAt) {
      if (!this.surge && !this.surgeWarn) {
        this.surgeWarn = true;
        this.phaseAt = this.time + 0.55;
        splash(this.particles, this.fishPos().x, WATER_Y, 0.4, this.rng);
      } else if (this.surgeWarn) {
        this.surgeWarn = false;
        this.surge = true;
        this.phaseAt = this.time + 0.9 + this.rng() * 0.7;
        this.leapT = 0;
        splash(this.particles, this.fishPos().x, WATER_Y, 0.85, this.rng);
        this.sfx.splash(true);
      } else {
        this.surge = false;
        this.phaseAt = this.time + 1.5 + this.rng() * 1.5;
      }
    }
    if (this.leapT >= 0) {
      this.leapT += dt / 0.62;
      if (this.leapT >= 1) {
        this.leapT = -1;
        splash(this.particles, this.fishPos().x, WATER_Y, 0.7, this.rng);
        this.sfx.splash(false);
      }
    } else if (this.time >= this.nextLeap && this.distance < 5) {
      this.leapT = 0;
      this.nextLeap = this.time + 1.6 + this.rng() * 1.6;
    }

    if (this.reeling) {
      const pull = (this.surge ? 36 : 14) * sp.fight / rod.tolerance;
      this.tension += pull * dt;
      const reelRate = 1.65 * rod.reel / (0.65 + sp.fight * 0.38) * (this.surge ? 0.35 : 1);
      this.distance -= reelRate * dt;
      if (this.time >= this.reelClickAt) { this.sfx.reelClick(); this.reelClickAt = this.time + 0.09; }
    } else {
      this.tension -= 46 * dt;
      this.distance += (this.surge ? 1.05 * sp.fight : 0.12) * dt;
    }
    this.tension = Math.max(0, Math.min(104, this.tension));
    this.distance = Math.min(19, this.distance);

    if (this.tension > 72 && this.time >= this.creakAt) {
      this.sfx.creak(this.tension / 100);
      this.creakAt = this.time + 0.34;
    }
    // Snap: pinned in the red too long (braided line buys time).
    if (this.tension >= 97) {
      this.snapTime += dt;
      if (this.snapTime > 0.55 * (this.owned.has('line') ? 1.6 : 1)) { this.loseFish('snap'); return; }
    } else this.snapTime = Math.max(0, this.snapTime - dt * 2);
    // Slack: a loose line lets the hook drop.
    if (this.tension < 7 && !this.reeling) {
      this.slackTime += dt;
      if (this.slackTime > 2.3) { this.loseFish('slack'); return; }
    } else this.slackTime = 0;

    if (this.distance <= 0.35) this.landFish();
  }

  // Where the hooked fish is on screen (leaping arc included).
  fishPos() {
    const x = PIER_END_X + 30 + Math.max(0, this.distance) * 54;
    let y = WATER_Y + 66 + Math.sin(this.time * 2.2) * 10;
    let angle = Math.sin(this.time * 3) * 0.12;
    if (this.leapT >= 0) {
      const t = this.leapT;
      y = WATER_Y + 8 - Math.sin(t * Math.PI) * 86;
      angle = -0.85 + t * 1.7;
    }
    return { x, y, angle };
  }

  bobberPos() {
    if (this.state === 'castfly') {
      const t = Math.min(1, this.castT);
      return {
        x: this.castFrom.x + (this.castToX - this.castFrom.x) * t,
        y: this.castFrom.y + (WATER_Y - this.castFrom.y) * t - Math.sin(t * Math.PI) * 190,
      };
    }
    if (this.bobber) {
      return { x: this.bobber.x, y: this.bobber.y + Math.sin(this.time * 2.6) * 3 };
    }
    return null;
  }

  // ---- rendering ----
  render(ctx) {
    const t = this.time;
    const dayT = this.state === 'title' ? 0.32 : 1 - Math.max(0, this.timeLeft / this.dayLength);
    drawBackdrop(ctx, t, dayT);

    // Ambient underwater shadows.
    for (const s of this.shadows) {
      drawFishShadow(ctx, s.sp, s.x, s.y + Math.sin(t * 1.4 + s.phase) * 9, s.len, s.dir, t * 5 + s.phase);
    }
    // The interested fish circling the bobber.
    if ((this.state === 'wait' || this.state === 'bite') && this.approach) {
      const dir = this.bobber.x >= this.shadowX ? 1 : -1;
      drawFishShadow(ctx, this.approach, this.shadowX, WATER_Y + 52, fishLengthForKg(3) * 1.35, dir, t * 6);
    }
    drawShorePlants(ctx, t);
    drawPier(ctx, t, this.owned.has('lantern') || dayT > 0.72);

    // Aim preview: dotted arc + landing ring + zone name.
    if (this.state === 'aim' || this.state === 'charge') this.drawAimPreview(ctx);

    const bp = this.bobberPos();
    let lineTo = null;
    let bend = 0.05;
    let tension01 = 0.12;
    if (this.state === 'charge') bend = 0.10 + this.power * 0.22;
    if (bp && ['castfly', 'wait', 'bite'].includes(this.state)) {
      lineTo = bp;
      tension01 = this.state === 'bite' ? 0.75 : 0.18;
      if (this.state === 'bite') bend = 0.5;
      if (this.state !== 'castfly') drawBobber(ctx, bp.x, bp.y, this.bobber.dunk, t);
      else drawBobber(ctx, bp.x, bp.y, 0, t);
    }
    if (this.state === 'fight' && this.hooked) {
      const fp = this.fishPos();
      const sp = this.hooked.species;
      const len = fishLengthForKg(this.hooked.kg) * 1.15;
      ctx.save();
      ctx.translate(fp.x, fp.y);
      ctx.rotate(fp.angle);
      ctx.translate(-fp.x, -fp.y);
      drawFish(ctx, sp, fp.x, fp.y, len, -1, t * (this.surge ? 13 : 7));
      ctx.restore();
      if (this.leapT < 0) {
        // Surface wake where the fish fights below.
        ctx.strokeStyle = 'rgba(235,250,248,0.65)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(fp.x, WATER_Y + 5, 44 + Math.sin(t * 9) * 9, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      lineTo = { x: fp.x - len * 0.42, y: fp.y - 4 };
      bend = 0.25 + (this.tension / 100) * 0.72;
      tension01 = this.tension / 100;
    }

    drawFisher(ctx, t, {
      bend, aimAngle: this.state === 'fight' || this.state === 'bite' ? -0.62 : this.aimAngle,
      lineTo, tension: tension01, reeling: this.reeling && this.state === 'fight',
      rodColor: ROD_COLORS[this.rodIdx],
    });
    drawParticles(ctx, this.particles);

    if (this.state === 'title') { drawTitle(ctx, t); return; }

    drawHud(ctx, this);
    if (!this.panel && this.state === 'charge') drawPowerMeter(ctx, this.power, zoneForCast(this.power));
    if (!this.panel && this.state === 'aim') {
      text(ctx, `Hold SPACE / mouse to charge — ${ZONES[zoneForCast(this.power)].name}: ${ZONES[zoneForCast(this.power)].hint}`,
        W / 2, 716, 23, '#f4efe2', 'center');
    }
    if (!this.panel && this.state === 'wait') {
      text(ctx, 'Watch the bobber… strike when it dunks!', W / 2, 716, 23, '#f4efe2', 'center');
    }
    if (!this.panel && this.state === 'fight') drawTensionMeter(ctx, this);
    if (this.state === 'bite') {
      text(ctx, '!', this.bobber.x, WATER_Y - 86 + Math.sin(t * 16) * 6, 84, '#ffd94d', 'center');
    }
    if (this.state === 'caught') drawCatchCard(ctx, this, t);
    if (this.panel) drawLogShop(ctx, this, this.panel);
    if (this.banner && t < this.banner.until && this.state !== 'caught') {
      const pop = 1 + Math.max(0, 0.35 - (t - this.banner.born) * 1.6);
      drawBanner(ctx, this.banner.str, this.banner.sub, this.banner.color, pop);
    }
    if (this.state === 'dayend' && !this.panel) drawDaySummary(ctx, this);
    if (this.paused) drawPaused(ctx);
  }

  drawAimPreview(ctx) {
    const power = this.state === 'charge' ? this.power : this.power;
    const targetX = Math.min(1210, this.castTargetX(power));
    const from = { x: 470, y: 300 };
    ctx.fillStyle = 'rgba(255,240,200,0.85)';
    for (let i = 1; i < 16; i++) {
      const tt = i / 16;
      const x = from.x + (targetX - from.x) * tt;
      const y = from.y + (WATER_Y - from.y) * tt - Math.sin(tt * Math.PI) * 190;
      ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    const zone = zoneForCast(power);
    ctx.strokeStyle = ['#7fd08a', '#ffb84d', '#5db9e8'][zone];
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(targetX, WATER_Y + 6, 40, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, ZONES[zone].name, targetX, WATER_Y - 26, 20, ['#7fd08a', '#ffb84d', '#5db9e8'][zone], 'center');
  }

  // ---- deterministic staged states for screenshots (?shot=...) ----
  stageShot(name) {
    this.frozen = true;
    const seedLog = (id, count, best, total) => { this.log[id] = { count, best, total }; };
    if (name === 'cover') {
      this.day = 2; this.quota = quotaForDay(2); this.nextQuota = quotaForDay(3);
      this.dayLength = 120; this.timeLeft = 63;
      this.coins = 486; this.dayEarned = 214; this.catchesToday = 7;
      this.rodIdx = 1; this.baitIdx = 2;
      this.owned = new Set(['rod1', 'bait1', 'bait2']);
      this.state = 'fight';
      this.hooked = { species: SPECIES[10], kg: 5.4, coins: 372, sizeT: 0.8 };
      this.distance = 7.4; this.tension = 81; this.surge = true; this.reeling = false;
      this.leapT = 0.42; this.time = 14.2;
      splash(this.particles, this.fishPos().x - 30, WATER_Y, 1, this.rng);
      splash(this.particles, this.fishPos().x + 46, WATER_Y, 0.7, this.rng);
      for (let i = 0; i < 14; i++) updateParticles(this.particles, 0.02);
      this.showBanner('IT SURGES!', 'Crimson Arowana — ease off or it snaps', '#ff9d7a', 99);
      this.banner.born = this.time - 1;
    } else if (name === 'fight') {
      this.day = 1; this.quota = quotaForDay(1);
      this.dayLength = 120; this.timeLeft = 88;
      this.coins = 132; this.dayEarned = 74; this.catchesToday = 3;
      this.state = 'bite';
      this.approach = SPECIES[5];
      this.bobber = { x: 856, y: WATER_Y + 2, dunk: 1 };
      this.shadowX = 830;
      this.time = 9.6;
      splash(this.particles, 856, WATER_Y, 0.8, this.rng);
      for (let i = 0; i < 10; i++) updateParticles(this.particles, 0.02);
      this.showBanner('BITE!', 'Click / SPACE — hook it!', '#ffd94d', 99);
      this.banner.born = this.time - 1;
    } else if (name === 'catch') {
      this.day = 2; this.quota = quotaForDay(2);
      this.dayLength = 120; this.timeLeft = 71;
      this.coins = 388; this.dayEarned = 196; this.catchesToday = 5;
      this.rodIdx = 1; this.baitIdx = 1;
      this.owned = new Set(['rod1', 'bait1']);
      this.state = 'caught';
      this.lastCatch = { species: SPECIES[6], kg: 3.18, coins: 142, sizeT: 0.74, isNew: true };
      this.time = 11.3;
    } else if (name === 'shop') {
      this.day = 2; this.quota = quotaForDay(2);
      this.dayLength = 120; this.timeLeft = 54;
      this.coins = 486; this.dayEarned = 214; this.catchesToday = 7;
      this.totalCatches = 15; this.totalEarned = 512;
      this.rodIdx = 1; this.baitIdx = 2;
      this.owned = new Set(['rod1', 'bait1', 'bait2']);
      seedLog('perch', 4, 1.2, 58);
      seedLog('trout', 3, 2.6, 121);
      seedLog('pike', 2, 4.8, 96);
      seedLog('koi', 1, 3.18, 142);
      seedLog('catfish', 3, 4.1, 88);
      seedLog('moonfish', 1, 1.9, 118);
      seedLog('dace', 1, 0.7, 13);
      this.state = 'aim';
      this.panel = 'shop';
      this.time = 12.8;
    }
  }
}
