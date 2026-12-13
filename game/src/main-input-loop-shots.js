// Input, loop, deterministic screenshot states, and a headless self-test
// that plays cast -> bite -> hook -> fight -> catch through the real logic.
import { createGame, tick, startCharge, releaseCast, tryHook, buyUpgrade, buyBait, nextDay, bait } from './game-state-cast-hook-fight.js';
import { speciesById } from './species-and-market.js';
import { render } from './render-lake-hud-cover.js';

const params = new URLSearchParams(location.search);
let g = createGame(Number(params.get('seed') ?? 7));
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
let holding = false;
const keys = new Set();

function presetRich() {
  g.day = 2; g.quota = 567; g.coins = 438; g.earned = 512; g.catches = 14; g.combo = 4; g.bestCombo = 5;
  g.perfect = 3; g.rare = 4; g.bestKg = 4.6; g.castCount = 19; g.snapCount = 1; g.timeLeft = 96;
  g.weather = 'RAIN'; g.wind = 5; g.phase = 'DUSK';
  g.log = { minnow: 3, perch: 2, trout: 3, bass: 2, pike: 1, catfish: 1, salmon: 1, koi: 1 };
  g.owned = { rod: true };
  g.baits[0].stock = 9; g.baits[1].stock = 5; g.baits[2].stock = 4; g.baits[3].stock = 6;
  g.baitIndex = 1; g.depth = 1; g.aimX = 0.72; g.questIndex = 3;
  g.brain.wariness = [0.12, 0.58, 0.05];
  g.brain.lastRead = 'READS YOU: 3x mid + fly — school drifts deep, bite -58% · vary depth/bait!';
  g.rival.coins = 371; g.rival.catches = 11; g.rival.timer = 8; g.rival.depth = 2;
  g.rival.intent = 'hunting Moonfish deep to catch you';
  g.feed = ['CAUGHT #14: Golden Koi 2.4kg sold +168c (combo x4)', 'MARA landed King Salmon +74c (she has 371c)'];
  g.market.koi = 1.62; g.market.moon = 1.48; g.market.minnow = 0.55; g.market.trout = 1.24;
  return g;
}
const shot = params.get('shot');
if (shot === 'cover') {
  presetRich();
  g.state = 'FIGHT'; g.hooked = speciesById('koi'); g.tension = 68; g.progress = 57;
  g.surge = 'DIVE'; g.bobber = { x: 0.74, depth: 1, t: 2 };
  g.message = 'Golden Koi SURGE: DIVE — RELEASE the reel or the line snaps!';
} else if (shot === 'aim') {
  presetRich(); g.state = 'CHARGE'; g.power = 72; g.timeLeft = 205; g.phase = 'DAWN'; g.weather = 'CALM';
  g.message = 'Charge the cast — depth, bait and the school\u2019s memory all matter.';
} else if (shot === 'caught') {
  presetRich(); g.state = 'AIM';
  g.lastCatch = { species: speciesById('salmon'), kg: 4.6, value: 121, t: 4 };
  g.message = 'King Salmon 4.6kg counted in the log and sold for 121c. Cast again!';
} else if (shot === 'dusk') {
  presetRich(); g.state = 'AIM'; g.dayOver = true; g.won = true; g.timeLeft = 0; g.coins = 612;
}

function press() {
  if (g.dayOver) return;
  if (g.state === 'BITE') tryHook(g);
  else if (g.state === 'AIM') startCharge(g);
  holding = true;
}
function release() {
  if (g.state === 'CHARGE') releaseCast(g);
  holding = false;
}
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width * 1280, y = (e.clientY - r.top) / r.height * 720;
  g.aimX = Math.min(0.97, Math.max(0.05, (x - 252) / 776));
  if (y > 322 && y < 618) g.depth = y < 418 ? 0 : y < 514 ? 1 : 2;
});
canvas.addEventListener('pointerdown', press);
addEventListener('pointerup', release);
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase(); keys.add(k);
  if (k === ' ' || k === 'enter') { e.preventDefault(); if (g.dayOver) g = nextDay(g); else press(); }
  if (k === 'w' || k === 'arrowup') g.depth = Math.max(0, g.depth - 1);
  if (k === 's' || k === 'arrowdown') g.depth = Math.min(2, g.depth + 1);
  if (k === 'b') { g.baitIndex = (g.baitIndex + 1) % g.baits.length; g.message = `Bait: ${bait(g).name} (stock ${bait(g).stock}). The school may not know this one.`; }
  if (k === 'r') buyBait(g);
  if (['1', '2', '3', '4'].includes(k)) buyUpgrade(g, Number(k) - 1);
  if (k === 'n' && g.dayOver) g = nextDay(g);
});
addEventListener('keyup', (e) => { keys.delete(e.key.toLowerCase()); if (e.key === ' ') release(); });

let last = performance.now(), elapsed = shot ? 3.7 : 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) {
    if (keys.has('a') || keys.has('arrowleft')) g.aimX = Math.max(0.05, g.aimX - dt * 0.55);
    if (keys.has('d') || keys.has('arrowright')) g.aimX = Math.min(0.97, g.aimX + dt * 0.55);
    tick(g, dt, { reeling: holding || keys.has(' ') });
    g.bestCombo = Math.max(g.bestCombo, g.combo);
    elapsed += dt;
  }
  render(ctx, g, elapsed);
  status.textContent = `${g.state} caught ${g.catches} coins ${g.coins} ${g.message}`;
  if (!shot) requestAnimationFrame(frame);
}
render(ctx, g, elapsed);
if (!shot) requestAnimationFrame(frame);
window.__ledgerLake = { get game() { return g; } };

if (params.get('selftest') === '1') {
  const s = createGame(42); const log = [];
  let rounds = 0;
  while (s.catches < 1 && rounds < 40) {
    rounds++;
    s.depth = rounds % 3; s.baitIndex = rounds % 4; s.aimX = 0.7;
    startCharge(s); s.power = 78; releaseCast(s);
    for (let i = 0; i < 900 && s.state === 'WAIT'; i++) tick(s, 0.05, {});
    log.push(`round ${rounds}: state=${s.state} biteChance=${s.lastBiteChance?.toFixed(2)}`);
    if (s.state === 'BITE') {
      tryHook(s);
      for (let i = 0; i < 3000 && s.state === 'FIGHT'; i++) tick(s, 0.05, { reeling: !s.surge && s.tension < 72 });
      log.push(`  fight -> state=${s.state} catches=${s.catches} coins=${s.coins}`);
    }
  }
  const ok = s.catches >= 1 && s.earned > 0 && Object.keys(s.log).length >= 1;
  document.title = ok ? 'SELFTEST PASS' : 'SELFTEST FAIL';
  status.textContent = (ok ? 'SELFTEST PASS ' : 'SELFTEST FAIL ') + log.join(' | ');
  const pre = document.createElement('pre'); pre.id = 'selftest'; pre.textContent = status.textContent;
  document.body.appendChild(pre);
}
