// Tideledger: a lantern-pier fishing game.
// Cast with a charged throw, read the nibble, hook on the bite, then
// win the reel fight by easing off through surges and leaning the
// rod against the run. Every catch is weighed, priced and entered
// in the harbour ledger; coins buy better rod, reel, line and bait.

import { SPECIES, SPOTS, RARITY_NAMES, RARITY_COLOURS, phaseForHour, pickSpecies, rollWeight, valueFor } from './species.js';
import { drawScene, W, H, WATER_Y } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const el = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed') || 20261213);

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = shot ? mulberry32(seedParam) : Math.random;
const rand = (lo, hi) => lo + rng() * (hi - lo);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const UPGRADES = [
  { id: 'rod', name: 'Rod', icon: '🎣', tiers: ['Bamboo Rod', 'Cedar Rod', 'Carbon Rod', 'Lantern Rod'], costs: [0, 90, 240, 520], blurb: 'Wider sweet spot, truer casts' },
  { id: 'reel', name: 'Reel', icon: '🧵', tiers: ['Wooden Reel', 'Brass Reel', 'Harbour Reel', 'Tide Reel'], costs: [0, 80, 220, 480], blurb: 'Reels the fish in faster' },
  { id: 'line', name: 'Line', icon: '〰️', tiers: ['Hemp Line', 'Braided Line', 'Silk Line', 'Moonwire'], costs: [0, 70, 200, 450], blurb: 'Holds more tension before snapping' },
  { id: 'bait', name: 'Bait', icon: '🪱', tiers: ['Bread Crust', 'Shrimp Paste', 'Glow Worms', 'Moon Moths'], costs: [0, 60, 190, 430], blurb: 'Rarer fish, longer bite window' },
];

const state = {
  mode: 'title',
  modeTime: 0,
  day: 1,
  hour: 17.4,
  coins: 40,
  xp: 0,
  level: 1,
  spot: SPOTS[0],
  phase: phaseForHour(17.4),
  aimX: 820,
  power: 0,
  powerDir: 1,
  sweetSpot: 0.6,
  bobberDip: 0,
  lineTarget: null,
  castFrom: null,
  castTo: null,
  castT: 0,
  waitTimer: 0,
  nibbleAt: 0,
  biteAt: 0,
  biteWindow: 0.8,
  hooked: null,
  tension: 0,
  progress: 0,
  overTensionTime: 0,
  lean: 0,
  rodBend: 0,
  reeling: false,
  caught: null,
  caughtToday: 0,
  earnedToday: 0,
  bestToday: null,
  lastCatchSpecies: null,
  ledger: [],
  codex: {},
  upgrades: { rod: 0, reel: 0, line: 0, bait: 0 },
  ambient: [],
  particles: [],
  ripples: [],
  flash: 0,
  paused: false,
  message: '',
  messageUntil: 0,
  decor: buildDecor(),
};

function buildDecor() {
  const r = mulberry32(987654);
  const stars = Array.from({ length: 110 }, () => ({ x: r() * W, y: r() * 240, s: 1 + r() * 2, p: r() * 9 }));
  const clouds = Array.from({ length: 7 }, () => ({ x: r() * W, y: 40 + r() * 130, s: 0.7 + r() * 0.9, speed: 4 + r() * 7 }));
  const hills = [];
  for (let x = 0; x <= W; x += 90) hills.push({ x, y: WATER_Y - 26 - r() * 66 - Math.sin(x * 0.004) * 22 });
  const bed = [];
  for (let x = 0; x <= W; x += 80) bed.push({ x, y: H - 18 - r() * 42 });
  const rocks = Array.from({ length: 12 }, () => ({ x: 360 + r() * 880, y: H - 26 - r() * 30, r: 18 + r() * 42 }));
  const weeds = Array.from({ length: 42 }, () => ({
    x: 340 + r() * 920, h: 50 + r() * 150, w: 3 + r() * 4, p: r() * 9,
    colour: ['rgba(46,140,96,0.8)', 'rgba(38,120,110,0.8)', 'rgba(90,160,80,0.75)'][Math.floor(r() * 3)],
  }));
  const reeds = Array.from({ length: 16 }, (_, i) => ({ x: 980 + i * 19 + r() * 10, h: 70 + r() * 80, p: r() * 9 }));
  const bubbles = Array.from({ length: 26 }, () => ({ x: 360 + r() * 880, y: r() * 380, r: 1.6 + r() * 3.4, speed: 12 + r() * 22, p: r() * 9 }));
  return { stars, clouds, hills, bed, rocks, weeds, reeds, bubbles };
}

function quota() { return 120 + (state.day - 1) * 70; }
function xpForNext() { return 60 * state.level; }
function clockText() {
  const h = Math.floor(state.hour) % 24;
  const m = Math.floor((state.hour - Math.floor(state.hour)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function say(text, seconds) {
  state.message = text;
  state.messageUntil = performance.now() / 1000 + (seconds || 2.6);
}

function spawnAmbient() {
  state.ambient = [];
  for (let i = 0; i < 10; i++) {
    const sp = pickSpecies(rng, state.spot.id, state.phase.id, state.upgrades.bait);
    const depth = rand(sp.depth[0], sp.depth[1]);
    state.ambient.push({
      sp,
      x: rand(400, 1240),
      y: WATER_Y + 36 + depth * (H - WATER_Y - 110),
      size: rand(46, 96) * (0.7 + sp.rarity * 0.14),
      dir: rng() < 0.5 ? -1 : 1,
      speed: rand(14, 38),
      wiggle: rand(2.4, 4.2),
      p: rand(0, 9),
      alpha: rand(0.5, 0.88),
    });
  }
}

function splash(x, y, count, colour) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y,
      vx: rand(-90, 90), vy: rand(-190, -40),
      r: rand(1.6, 4.2), life: rand(0.5, 1),
      colour: colour || '#dff4ff',
    });
  }
  state.ripples.push({ x, y: WATER_Y + 7, r: 8, alpha: 0.85 });
  state.ripples.push({ x, y: WATER_Y + 7, r: 2, alpha: 0.7 });
}

function setMode(mode) {
  state.mode = mode;
  state.modeTime = 0;
}

function toAim() {
  state.lineTarget = null;
  state.hooked = null;
  state.tension = 0;
  state.progress = 0;
  state.rodBend = 0;
  state.power = 0;
  setMode('aim');
}

function advanceClock(hours) {
  state.hour += hours;
  state.phase = phaseForHour(state.hour % 24);
  if (state.hour >= 23.2) endDay();
}

function endDay() {
  setMode('dayend');
  el('dayTitle').textContent = `Day ${state.day} in the ledger`;
  const met = state.earnedToday >= quota();
  el('dayBody').innerHTML =
    `<p>You landed <b>${state.caughtToday} fish</b> worth <b>${state.earnedToday} coins</b>.` +
    (state.bestToday ? ` Best of the day: <b>${state.bestToday}</b>.` : '') + `</p>` +
    `<p>${met ? 'The harbour quota is met. The lantern keeper nods, impressed.' : `The quota was ${quota()} coins. The tide will bring another chance.`}</p>`;
  el('dayOverlay').classList.add('open');
  sfx.levelUp();
}

function startNextDay() {
  state.day += 1;
  state.hour = 6.2;
  state.phase = phaseForHour(state.hour);
  state.caughtToday = 0;
  state.earnedToday = 0;
  state.bestToday = null;
  el('dayOverlay').classList.remove('open');
  spawnAmbient();
  toAim();
  say(`Day ${state.day}. Dawn on the pier, quota ${quota()} coins.`);
}

function startCharge() {
  if (state.mode !== 'aim') return;
  state.power = 0;
  state.powerDir = 1;
  state.sweetSpot = clamp(0.22 + ((state.aimX - 380) / 830) * 0.72, 0.22, 0.94);
  setMode('charging');
}

function releaseCast() {
  if (state.mode !== 'charging') return;
  const err = state.power - state.sweetSpot;
  const tolerance = 0.07 + state.upgrades.rod * 0.035;
  const landing = clamp(state.aimX + err * 460 * (Math.abs(err) < tolerance ? 0.25 : 1), 370, 1225);
  state.castFrom = { x: 470, y: 150 };
  state.castTo = { x: landing, y: WATER_Y + 6 };
  state.castT = 0;
  state.lineTarget = { x: 470, y: 150 };
  setMode('casting');
  sfx.cast();
  if (Math.abs(err) < tolerance) say('Perfect cast. Right on the ripple ring.', 1.8);
}

function landBobber() {
  const x = state.castTo.x;
  state.lineTarget = { x, y: WATER_Y + 6 };
  splash(x, WATER_Y + 4, 16);
  sfx.splash();
  const sp = pickSpecies(rng, state.spot.id, state.phase.id, state.upgrades.bait);
  const kg = rollWeight(rng, sp);
  state.pending = { sp, kg, x };
  state.waitTimer = 0;
  state.nibbleAt = rand(1.1, 2.8);
  state.biteAt = state.nibbleAt + rand(0.9, 2.2);
  state.biteWindow = 0.72 + state.upgrades.bait * 0.14;
  setMode('waiting');
}

function hookFish() {
  const p = state.pending;
  const size = clamp(64 + Math.sqrt(p.kg) * 42, 70, 230);
  const depth = rand(p.sp.depth[0], p.sp.depth[1]);
  state.hooked = {
    sp: p.sp, kg: p.kg, size,
    x: p.x, y: WATER_Y + 50 + depth * 260,
    startX: p.x, dir: rng() < 0.5 ? -1 : 1,
    surge: 0, surgeTimer: rand(0.6, 1.4), stamina: 0.75 + p.sp.fight * 0.55 + Math.sqrt(p.kg) * 0.12,
  };
  state.lineTarget = { x: p.x, y: state.hooked.y };
  state.progress = 0.16;
  state.tension = 0.38;
  state.overTensionTime = 0;
  state.flash = 0.7;
  splash(p.x, WATER_Y + 4, 26);
  setMode('fight');
  sfx.hook();
  say(`Hooked! Something ${p.sp.rarity >= 4 ? 'heavy' : 'lively'} is on the line.`, 2.2);
}

function loseFish(reason) {
  if (state.hooked) splash(state.hooked.x, WATER_Y + 4, 18);
  if (reason === 'snap') { sfx.snap(); say('The line snapped. Ease off when it surges.', 3); }
  else if (reason === 'spook') { sfx.escape(); say('Too eager. The fish spooked off the lure.', 2.6); }
  else { sfx.escape(); say('It slipped the hook and melted into the deep.', 2.8); }
  advanceClock(0.55);
  if (state.mode !== 'dayend') toAim();
}

function landCatch() {
  const h = state.hooked;
  const value = valueFor(h.sp, h.kg);
  const xp = 8 + h.sp.rarity * 7 + Math.round(Math.sqrt(h.kg) * 3);
  const cm = Math.round(14 + Math.sqrt(h.kg) * 26 + h.sp.rarity * 2);
  const isNew = !state.codex[h.sp.id];
  state.codex[h.sp.id] = state.codex[h.sp.id] || { count: 0, bestKg: 0 };
  state.codex[h.sp.id].count += 1;
  state.codex[h.sp.id].bestKg = Math.max(state.codex[h.sp.id].bestKg, h.kg);
  state.coins += value;
  state.caughtToday += 1;
  state.earnedToday += value;
  state.lastCatchSpecies = h.sp;
  if (!state.bestToday || value > state.bestValue) { state.bestToday = `${h.sp.name} (${h.kg.toFixed(2)} kg)`; state.bestValue = value; }
  state.ledger.unshift({ name: h.sp.name, kg: h.kg, value, rarity: h.sp.rarity, when: clockText() });
  state.ledger = state.ledger.slice(0, 8);
  state.caught = {
    sp: h.sp, kg: h.kg, cm, value, xp, isNew,
    rarityName: RARITY_NAMES[h.sp.rarity], rarityColour: RARITY_COLOURS[h.sp.rarity],
  };
  state.xp += xp;
  let levelled = false;
  while (state.xp >= xpForNext()) { state.xp -= xpForNext(); state.level += 1; levelled = true; }
  splash(370, WATER_Y + 2, 34, '#ffe9a8');
  state.flash = 0.55;
  setMode('caught');
  sfx.catchFanfare(h.sp.rarity);
  setTimeout(() => sfx.coin(), 260);
  if (levelled) {
    setTimeout(() => sfx.levelUp(), 520);
    const unlocked = SPOTS.filter((s) => s.unlockLevel === state.level).map((s) => s.name);
    say(`Level ${state.level}!` + (unlocked.length ? ` New spot open: ${unlocked.join(', ')} (Q / E).` : ''), 3.6);
  }
  saveGame();
  renderLedger();
  renderCodex();
  renderShop();
}

function pressAction() {
  if (state.paused) return;
  if (anyOverlayOpen()) return;
  if (state.mode === 'title') { startGame(); return; }
  if (state.mode === 'aim') startCharge();
  else if (state.mode === 'waiting') loseFish('spook');
  else if (state.mode === 'bite') hookFish();
  else if (state.mode === 'caught') { advanceClock(0.6); if (state.mode !== 'dayend') toAim(); }
}

function releaseAction() {
  if (state.mode === 'charging') releaseCast();
}

function update(dt, t) {
  state.modeTime += dt;
  state.flash = Math.max(0, state.flash - dt * 1.8);
  for (const fish of state.ambient) {
    fish.x += fish.dir * fish.speed * dt;
    fish.y += Math.sin(t * 1.3 + fish.p) * 6 * dt;
    if (fish.x > 1300) { fish.x = 1300; fish.dir = -1; }
    if (fish.x < 350) { fish.x = 350; fish.dir = 1; }
  }
  state.particles = state.particles.filter((p) => {
    p.life -= dt * 1.4;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
    return p.life > 0;
  });
  state.ripples = state.ripples.filter((r) => {
    r.r += 46 * dt; r.alpha -= dt * 0.55;
    return r.alpha > 0;
  });
  const leanTarget = (keys.has('a') || keys.has('arrowleft') ? -1 : 0) + (keys.has('d') || keys.has('arrowright') ? 1 : 0);
  if (state.mode === 'aim' || state.mode === 'charging') {
    state.aimX = clamp(state.aimX + leanTarget * 430 * dt, 390, 1210);
    state.lean += (0 - state.lean) * dt * 6;
  } else {
    state.lean += (leanTarget - state.lean) * dt * 7;
  }

  if (state.mode === 'charging') {
    state.power += state.powerDir * dt * 1.35;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
    state.rodBend = state.power * 0.35;
  } else if (state.mode === 'casting') {
    state.castT += dt / 0.85;
    const k = Math.min(1, state.castT);
    const x = state.castFrom.x + (state.castTo.x - state.castFrom.x) * k;
    const y = state.castFrom.y + (state.castTo.y - state.castFrom.y) * k - Math.sin(k * Math.PI) * 150;
    state.lineTarget = { x, y };
    state.rodBend = Math.max(0, 0.4 - k * 0.6);
    if (k >= 1) landBobber();
  } else if (state.mode === 'waiting' || state.mode === 'bite') {
    state.waitTimer += dt;
    state.rodBend += (0.06 - state.rodBend) * dt * 4;
    if (state.mode === 'waiting') {
      const sinceNibble = state.waitTimer - state.nibbleAt;
      state.bobberDip = sinceNibble > 0 && sinceNibble < 0.55 ? Math.sin(sinceNibble / 0.55 * Math.PI) * 7 : 0;
      if (sinceNibble > 0 && !state.nibbled) {
        state.nibbled = true;
        sfx.nibble();
        state.ripples.push({ x: state.lineTarget.x, y: WATER_Y + 7, r: 6, alpha: 0.8 });
        say('A nibble. Wait for the real bite...', 1.6);
      }
      if (state.waitTimer >= state.biteAt) {
        setMode('bite');
        state.bobberDip = 13;
        splash(state.lineTarget.x, WATER_Y + 4, 12);
        sfx.bite();
      }
    } else {
      state.bobberDip = 13 + Math.sin(t * 16) * 3;
      if (state.modeTime > state.biteWindow) {
        state.nibbled = false;
        loseFish('missed');
      }
    }
  } else if (state.mode === 'fight' && state.hooked) {
    updateFight(dt, t);
  } else {
    state.rodBend += (0.04 - state.rodBend) * dt * 4;
    state.bobberDip = 0;
  }
  if (state.mode !== 'waiting' && state.mode !== 'bite') state.nibbled = false;
}

function updateFight(dt, t) {
  const h = state.hooked;
  h.surgeTimer -= dt;
  if (h.surgeTimer <= 0) {
    h.dir = rng() < 0.62 ? -h.dir : h.dir;
    h.surgeTimer = rand(0.9, 1.9) / (0.7 + h.sp.fight * 0.4);
    h.surgePeak = rand(0.45, 1) * h.sp.fight;
  }
  const surgeWave = Math.max(0, Math.sin(t * (2.1 + h.sp.fight))) * (h.surgePeak || 0.6);
  h.surge += (surgeWave - h.surge) * dt * 3.2;
  const countering = state.lean !== 0 && Math.sign(state.lean) === -h.dir;
  const feeding = state.lean !== 0 && Math.sign(state.lean) === h.dir;
  const reelHeld = keys.has(' ') || mouseDown;
  state.reeling = reelHeld;
  const lineTier = state.upgrades.line;
  if (reelHeld) {
    const gain = (0.16 + state.upgrades.reel * 0.035) * (countering ? 1.35 : feeding ? 0.7 : 1);
    state.progress += (gain / h.stamina) * dt * (1 - h.surge * 0.45);
    let tensionGain = 0.34 + h.surge * 0.85 - lineTier * 0.07;
    if (countering) tensionGain *= 0.55;
    if (feeding) tensionGain *= 1.45;
    state.tension += tensionGain * dt;
    if (Math.random() < dt * 9) sfx.reelTick();
  } else {
    state.tension -= (0.85 + lineTier * 0.16) * dt;
    state.progress -= h.surge * 0.045 * dt;
  }
  state.tension = clamp(state.tension, 0, 1.15);
  state.progress = clamp(state.progress, -0.05, 1.05);
  if (state.tension >= 1) {
    state.overTensionTime += dt;
    if (Math.random() < dt * 5) sfx.strain();
    if (state.overTensionTime > 0.38 + lineTier * 0.1) { loseFish('snap'); return; }
  } else {
    state.overTensionTime = Math.max(0, state.overTensionTime - dt * 2);
  }
  if (state.progress <= 0) { loseFish('slipped'); return; }
  if (state.progress >= 1) { landCatch(); return; }
  h.x = clamp(h.startX + (372 - h.startX) * state.progress + h.dir * h.surge * 46 + Math.sin(t * 7) * 7, 356, 1230);
  h.y = WATER_Y + 42 + (1 - state.progress) * 190 + Math.sin(t * 9) * 9 - h.surge * 26;
  state.lineTarget = { x: h.x + h.dir * h.size * 0.42, y: h.y - 4 };
  state.rodBend = 0.25 + state.tension * 0.75;
  if (h.y < WATER_Y + 52 && Math.random() < dt * 7) splash(h.x, WATER_Y + 4, 4);
}

const keys = new Set();
let mouseDown = false;

function anyOverlayOpen() {
  return ['codexOverlay', 'shopOverlay', 'dayOverlay'].some((id) => el(id).classList.contains('open'));
}

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'tab'].includes(key)) e.preventDefault();
  if (e.repeat) return;
  keys.add(key);
  if (key === ' ') pressAction();
  else if (key === 'enter' && state.mode === 'title') startGame();
  else if (key === 'l' || key === 'tab') toggleOverlay('codexOverlay');
  else if (key === 'b') toggleOverlay('shopOverlay');
  else if (key === 'm') { setMuted(!isMuted()); say(isMuted() ? 'Sound off.' : 'Sound on.', 1.4); }
  else if (key === 'p') { state.paused = !state.paused; say(state.paused ? 'Paused. Press P to fish on.' : 'Back to the water.', 1.6); }
  else if (key === 'q') switchSpot(-1);
  else if (key === 'e') switchSpot(1);
  else if (['1', '2', '3', '4'].includes(key) && el('shopOverlay').classList.contains('open')) buyUpgrade(UPGRADES[Number(key) - 1].id);
  else if (key === 'escape') closeOverlays();
});
window.addEventListener('keyup', (e) => {
  const key = e.key.toLowerCase();
  keys.delete(key);
  if (key === ' ') releaseAction();
});

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: (e.clientX - rect.left) / rect.width * W, y: (e.clientY - rect.top) / rect.height * H };
}
canvas.addEventListener('mousemove', (e) => {
  if (state.mode === 'aim' || state.mode === 'charging') {
    state.aimX = clamp(canvasPoint(e).x, 390, 1210);
  }
});
canvas.addEventListener('mousedown', (e) => {
  mouseDown = true;
  if (state.mode === 'aim') state.aimX = clamp(canvasPoint(e).x, 390, 1210);
  pressAction();
});
window.addEventListener('mouseup', () => {
  if (mouseDown) releaseAction();
  mouseDown = false;
});
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); mouseDown = true; pressAction(); }, { passive: false });
canvas.addEventListener('touchend', (e) => { e.preventDefault(); releaseAction(); mouseDown = false; }, { passive: false });

function switchSpot(step) {
  if (state.mode !== 'aim' && state.mode !== 'title') { say('Finish this cast before moving spots.', 1.8); return; }
  const idx = SPOTS.indexOf(state.spot);
  const next = SPOTS[(idx + step + SPOTS.length) % SPOTS.length];
  if (state.level < next.unlockLevel) {
    say(`${next.name} opens at level ${next.unlockLevel}. You are level ${state.level}.`, 2.4);
    return;
  }
  state.spot = next;
  spawnAmbient();
  sfx.ui();
  say(`${next.name}. ${next.blurb}.`, 2.2);
  renderHud();
}

function buyUpgrade(id) {
  const up = UPGRADES.find((u) => u.id === id);
  const tier = state.upgrades[id];
  if (tier >= 3) { say(`${up.name} is already the finest on the pier.`, 2); return; }
  const cost = up.costs[tier + 1];
  if (state.coins < cost) { say(`Need ${cost} coins for the ${up.tiers[tier + 1]}. You have ${state.coins}.`, 2.4); return; }
  state.coins -= cost;
  state.upgrades[id] += 1;
  sfx.buy();
  say(`${up.tiers[tier + 1]} bought for ${cost} coins.`, 2.4);
  saveGame();
  renderShop();
  renderHud();
}

function toggleOverlay(id) {
  const node = el(id);
  const opening = !node.classList.contains('open');
  closeOverlays();
  if (opening) {
    node.classList.add('open');
    if (id === 'codexOverlay') renderCodex();
    if (id === 'shopOverlay') renderShop();
    sfx.ui();
  }
}
function closeOverlays() {
  for (const id of ['codexOverlay', 'shopOverlay']) el(id).classList.remove('open');
}

function promptText() {
  if (state.paused) return 'Paused · P to resume';
  const now = performance.now() / 1000;
  if (state.message && now < state.messageUntil) return state.message;
  switch (state.mode) {
    case 'title': return 'Press Enter or click Start fishing';
    case 'aim': return 'Move mouse or ← → to aim · hold Space / mouse to charge the cast';
    case 'charging': return 'Release on the white mark for a perfect cast';
    case 'casting': return 'Away it flies...';
    case 'waiting': return 'Watch the bobber. A nibble is not the bite.';
    case 'bite': return 'BITE! Press Space or click NOW to hook it';
    case 'fight': {
      const h = state.hooked;
      const arrow = h && h.dir < 0 ? '◀ it runs left: lean D' : 'it runs right: lean A ▶';
      return `Hold Space / mouse to reel · ease off in surges · ${arrow}`;
    }
    case 'caught': return 'Entered in the ledger. Space or click to cast again.';
    case 'dayend': return 'The lanterns dim. A new day waits.';
    default: return '';
  }
}

function renderHud() {
  el('hudDay').textContent = `Day ${state.day} · ${clockText()} · ${state.phase.name}`;
  el('hudSpot').textContent = `${state.spot.name}`;
  el('hudCoins').textContent = `🪙 ${state.coins}`;
  el('hudLevel').textContent = `Level ${state.level}`;
  el('xpFill').style.width = `${clamp(state.xp / xpForNext() * 100, 0, 100)}%`;
  el('hudQuota').textContent = `Today ${state.earnedToday} / ${quota()} coins · ${state.caughtToday} fish`;
}

function renderLedger() {
  const list = el('ledgerList');
  if (!state.ledger.length) {
    list.innerHTML = '<li class="empty">No catches yet today.<br>The page waits, patient as tide.</li>';
  } else {
    list.innerHTML = state.ledger.map((entry) =>
      `<li><span class="dot" style="background:${RARITY_COLOURS[entry.rarity]}"></span>` +
      `<span class="lname">${entry.name}</span><span class="lmeta">${entry.kg.toFixed(2)} kg · ${entry.when}</span>` +
      `<b>+${entry.value}</b></li>`).join('');
  }
  el('ledgerTotals').innerHTML =
    `<div><span>Day's worth</span><b>${state.earnedToday} coins</b></div>` +
    `<div><span>Quota</span><b>${quota()} coins</b></div>` +
    `<div><span>Best today</span><b>${state.bestToday || '—'}</b></div>`;
}

function renderCodex() {
  const found = SPECIES.filter((sp) => state.codex[sp.id]).length;
  el('codexTitle').textContent = `Harbour Ledger · ${found} of ${SPECIES.length} species`;
  el('codexGrid').innerHTML = SPECIES.map((sp) => {
    const rec = state.codex[sp.id];
    if (!rec) {
      return `<div class="codex-card unknown"><div class="codex-sil">?</div><b>Undiscovered</b>` +
        `<span>${RARITY_NAMES[sp.rarity]} · ${sp.spots.map((s) => SPOTS.find((x) => x.id === s).name).join(', ')}</span></div>`;
    }
    return `<div class="codex-card"><div class="codex-dot" style="background:${sp.body};border-color:${sp.fin}"></div>` +
      `<b>${sp.name}</b><span style="color:${RARITY_COLOURS[sp.rarity]}">${RARITY_NAMES[sp.rarity]}</span>` +
      `<span>Caught ${rec.count} · best ${rec.bestKg.toFixed(2)} kg</span></div>`;
  }).join('');
}

function renderShop() {
  el('shopCoins').textContent = `🪙 ${state.coins} coins`;
  el('shopItems').innerHTML = UPGRADES.map((up, i) => {
    const tier = state.upgrades[up.id];
    const maxed = tier >= 3;
    const cost = maxed ? null : up.costs[tier + 1];
    const afford = !maxed && state.coins >= cost;
    return `<button class="shop-item ${afford ? 'afford' : ''}" data-buy="${up.id}" ${maxed ? 'disabled' : ''}>` +
      `<span class="shop-icon">${up.icon}</span><span class="shop-main"><b>${up.tiers[tier]}</b>` +
      `<small>${up.blurb}</small><small>${'●'.repeat(tier + 1)}${'○'.repeat(3 - tier)} ${up.name}</small></span>` +
      `<span class="shop-cost">${maxed ? 'Finest' : `→ ${up.tiers[tier + 1]}<br>🪙 ${cost} · key ${i + 1}`}</span></button>`;
  }).join('');
  for (const btn of el('shopItems').querySelectorAll('[data-buy]')) {
    btn.addEventListener('click', () => buyUpgrade(btn.dataset.buy));
  }
}

function saveGame() {
  if (shot) return;
  try {
    localStorage.setItem('tideledger-save', JSON.stringify({
      coins: state.coins, xp: state.xp, level: state.level,
      codex: state.codex, upgrades: state.upgrades, day: state.day,
    }));
  } catch (err) { /* private mode: play on without a save */ }
}

function loadGame() {
  if (shot) return;
  try {
    const raw = localStorage.getItem('tideledger-save');
    if (!raw) return;
    const save = JSON.parse(raw);
    state.coins = save.coins ?? state.coins;
    state.xp = save.xp ?? 0;
    state.level = save.level ?? 1;
    state.codex = save.codex || {};
    state.upgrades = { ...state.upgrades, ...(save.upgrades || {}) };
    state.day = save.day ?? 1;
  } catch (err) { /* a corrupt save never stops the fishing */ }
}

function startGame() {
  el('titleOverlay').classList.remove('open');
  toAim();
  say('Dusk on Lantern Pier. Aim for the deep ripple rings.', 3);
  sfx.ui();
}

function setupShot() {
  el('titleOverlay').classList.remove('open');
  state.coins = 486;
  state.level = 5;
  state.xp = 190;
  state.day = 3;
  state.hour = 17.65;
  state.phase = phaseForHour(state.hour);
  state.upgrades = { rod: 2, reel: 2, line: 1, bait: 2 };
  const preset = [
    ['perch', 1.42, 24, '16:12'], ['bream', 2.31, 47, '16:48'],
    ['pike', 3.84, 88, '17:05'], ['koi', 2.06, 132, '17:21'],
    ['sprat', 0.38, 8, '15:57'],
  ];
  state.ledger = preset.map(([id, kg, value, when]) => {
    const sp = SPECIES.find((s) => s.id === id);
    state.codex[id] = { count: 3, bestKg: kg };
    return { name: sp.name, kg, value, rarity: sp.rarity, when };
  });
  state.caughtToday = 5;
  state.earnedToday = 299;
  state.bestToday = 'Paper Koi (2.06 kg)';
  state.bestValue = 132;
  state.lastCatchSpecies = SPECIES.find((s) => s.id === 'koi');
  spawnAmbient();
  if (shot === 'cast') {
    state.aimX = 880;
    state.sweetSpot = 0.71;
    state.power = 0.64;
    setMode('charging');
    say('Release on the white mark for a perfect cast', 999);
  } else if (shot === 'catch') {
    const sp = SPECIES.find((s) => s.id === 'moonfish');
    state.codex[sp.id] = { count: 1, bestKg: 4.28 };
    state.caught = { sp, kg: 4.28, cm: 71, value: 286, xp: 42, isNew: true, rarityName: 'Epic', rarityColour: RARITY_COLOURS[4] };
    state.ledger.unshift({ name: sp.name, kg: 4.28, value: 286, rarity: 4, when: '17:39' });
    state.caughtToday = 6;
    state.earnedToday = 585;
    state.bestToday = 'Moonfin (4.28 kg)';
    setMode('caught');
    state.modeTime = 2;
  } else if (shot === 'shop') {
    toAim();
    el('shopOverlay').classList.add('open');
    renderShop();
  } else {
    // fight: the cover shot, a Moonfin thrashing on a tight line
    const sp = SPECIES.find((s) => s.id === 'moonfish');
    state.hooked = { sp, kg: 4.28, size: 196, x: 742, y: WATER_Y + 66, startX: 980, dir: 1, surge: 0.82, surgePeak: 0.9, surgeTimer: 9, stamina: 1.6 };
    state.lineTarget = { x: 824, y: WATER_Y + 60 };
    state.progress = 0.58;
    state.tension = 0.66;
    state.rodBend = 0.78;
    state.lean = -0.8;
    setMode('fight');
    splash(742, WATER_Y + 4, 20);
    say('Hold Space / mouse to reel · ease off in surges · it runs right: lean A ▶', 999);
  }
  renderLedger();
  renderCodex();
  renderShop();
  renderHud();
}

el('startBtn').addEventListener('click', startGame);
el('codexBtn').addEventListener('click', () => toggleOverlay('codexOverlay'));
el('shopBtn').addEventListener('click', () => toggleOverlay('shopOverlay'));
el('nextDayBtn').addEventListener('click', startNextDay);
for (const btn of document.querySelectorAll('[data-close]')) {
  btn.addEventListener('click', closeOverlays);
}
el('spotPrev').addEventListener('click', () => switchSpot(-1));
el('spotNext').addEventListener('click', () => switchSpot(1));

loadGame();
spawnAmbient();
renderLedger();
renderCodex();
renderShop();
renderHud();
if (shot) setupShot();
else el('titleOverlay').classList.add('open');

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (shot) update(0, t);
  else if (!state.paused && !anyOverlayOpen()) update(dt, t);
  drawScene(ctx, state, t);
  el('prompt').textContent = promptText();
  const fighting = state.mode === 'fight';
  el('fightHud').style.opacity = fighting ? '1' : '0';
  if (fighting) {
    el('tensionFill').style.width = `${clamp(state.tension * 100, 0, 100)}%`;
    el('tensionFill').style.background = state.tension > 0.8 ? '#ff6a5c' : state.tension > 0.55 ? '#ffd94d' : '#5ad48a';
    el('progressFill').style.width = `${clamp(state.progress * 100, 0, 100)}%`;
    el('fightLabel').textContent = state.hooked
      ? `${state.hooked.sp.rarity >= 4 ? 'Something legendary' : 'Fish on'} · tension ${Math.round(state.tension * 100)}%`
      : '';
  }
  renderHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
