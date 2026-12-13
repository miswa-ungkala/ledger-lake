// Core loop state machine: AIM -> CHARGE -> CAST -> WAIT -> BITE -> FIGHT -> CAUGHT.
// Pure logic (no DOM) so the headless self-test can play a full round.
import { SPECIES, BAITS, UPGRADES, QUESTS, marketPrice, driftMarket } from './species-and-market.js';
import { createBrain, recordCast, biteChance, pickSpecies } from './fish-brain-reads-you.js';
import { createRival, rivalThink, rivalTick } from './rival-mara.js';

export function seededRng(seed) {
  let a = seed >>> 0 || 1;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const DAY_SECONDS = 240;
export function createGame(seed = 7) {
  const rng = seededRng(seed);
  const market = {}; for (const s of SPECIES) market[s.id] = 0.85 + rng() * 0.5;
  const g = {
    rng, day: 1, timeLeft: DAY_SECONDS, phase: 'DAWN', weather: 'CALM', wind: 2,
    coins: 60, earned: 0, catches: 0, combo: 0, bestCombo: 0, perfect: 0, rare: 0,
    quota: 420, state: 'AIM', aimX: 0.62, depth: 1, baitIndex: 1, power: 0,
    baits: BAITS.map(b => ({ ...b })), owned: {}, log: {}, bestKg: 0, lastCatch: null,
    market, brain: createBrain(), rival: createRival(), questIndex: 0, questDone: [],
    bobber: null, hooked: null, tension: 0, progress: 0, surge: null, surgeTimer: 0,
    biteTimer: 0, biteWindow: 0, message: 'Aim with mouse / arrows. HOLD click or SPACE to charge, release to cast.',
    feed: ['Dawn on Ledger Lake. Quota 420c before dusk — beat Mara too.'],
    shadows: [], dayOver: false, won: false, castCount: 0, snapCount: 0,
  };
  for (let i = 0; i < 9; i++) g.shadows.push(makeShadow(g, i));
  rivalThink(g.rival, g.market, g.coins, g.rng);
  return g;
}
function makeShadow(g, i) {
  const s = SPECIES[Math.floor(g.rng() * 10)];
  return { species: s, x: 0.15 + g.rng() * 0.8, depth: s.depth, dir: g.rng() > 0.5 ? 1 : -1, speed: 0.008 + g.rng() * 0.02, size: 0.7 + g.rng() * 0.9, phase: i * 1.7 };
}
export const bait = (g) => g.baits[g.baitIndex];
export const quest = (g) => QUESTS[g.questIndex % QUESTS.length];
export function questProgress(g) {
  const q = quest(g);
  const v = { catches: g.catches, rare: g.rare, earned: g.earned, lead: g.coins - g.rival.coins,
    species: Object.keys(g.log).length, perfect: g.perfect }[q.metric] ?? 0;
  return { value: Math.max(0, v), goal: q.goal, done: v >= q.goal };
}
function feed(g, text) { g.feed.unshift(text); g.feed = g.feed.slice(0, 5); }

export function startCharge(g) { if (g.state === 'AIM' && !g.dayOver) { g.state = 'CHARGE'; g.power = 0; } }
export function releaseCast(g) {
  if (g.state !== 'CHARGE') return false;
  const b = bait(g);
  if (b.stock <= 0) { g.message = `Out of ${b.name}! Press B for another bait, or buy in the shop.`; g.state = 'AIM'; return false; }
  b.stock -= 1; g.castCount += 1;
  const same = recordCast(g.brain, g.depth, b.id);
  const dist = 0.25 + (g.power / 100) * 0.7;
  g.bobber = { x: Math.min(0.97, Math.max(0.08, g.aimX * dist + 0.12)), depth: g.depth, t: 0 };
  g.state = 'WAIT'; g.biteTimer = 1.2 + g.rng() * 3.2;
  g.message = same >= 3 ? 'The school has read that cast before — bites will be shy.' : 'Bobber down. Watch for the ! — then HOOK fast.';
  feed(g, `Cast #${g.castCount}: ${b.name}, ${['shallow','mid','deep'][g.depth]}, power ${Math.round(g.power)}%`);
  return true;
}
export function tryHook(g) {
  if (g.state !== 'BITE') return false;
  const perfect = g.biteWindow > 0.55;
  if (perfect) { g.perfect += 1; g.combo += 1; }
  g.hooked = g.pendingFish; g.pendingFish = null;
  g.state = 'FIGHT'; g.tension = 34; g.progress = 18; g.surge = null; g.surgeTimer = 1.6;
  g.message = `${perfect ? 'PERFECT HOOK! ' : 'Hooked! '}${g.hooked.name} on the line — HOLD to reel, release on its surge.`;
  return true;
}
export function landCatch(g) {
  const s = g.hooked; if (!s) return null;
  const kg = +(s.kg * (0.75 + g.rng() * 0.8)).toFixed(1);
  const value = Math.round(marketPrice(s, g.market) * (0.8 + kg / s.kg * 0.35) * (1 + g.combo * 0.05));
  g.coins += value; g.earned += value; g.catches += 1; g.bestKg = Math.max(g.bestKg, kg);
  if (s.rarity === 'RARE' || s.rarity === 'LEGENDARY') g.rare += 1;
  g.log[s.id] = (g.log[s.id] ?? 0) + 1;
  g.lastCatch = { species: s, kg, value, t: 4 };
  driftMarket(g.market, g.rng, s.id);
  feed(g, `CAUGHT #${g.catches}: ${s.name} ${kg}kg sold +${value}c (combo x${g.combo})`);
  g.message = `${s.name} ${kg}kg counted in the log and sold for ${value}c. Cast again!`;
  g.hooked = null; g.bobber = null; g.state = 'AIM'; g.tension = 0; g.progress = 0;
  checkQuest(g);
  return g.lastCatch;
}
function checkQuest(g) {
  const q = quest(g);
  if (questProgress(g).done && !g.questDone.includes(q.id + g.day)) {
    g.questDone.push(q.id + g.day); g.coins += q.reward;
    feed(g, `QUEST DONE: ${q.text}  +${q.reward}c`);
    g.questIndex += 1;
  }
}
export function buyUpgrade(g, index) {
  const u = UPGRADES[index]; if (!u || g.owned[u.id]) return false;
  if (g.coins < u.cost) { g.message = `${u.name} costs ${u.cost}c — you have ${g.coins}c.`; return false; }
  g.coins -= u.cost; g.owned[u.id] = true; feed(g, `SHOP: bought ${u.name} (${u.desc}) -${u.cost}c`);
  g.message = `${u.name} equipped: ${u.desc}.`;
  return true;
}
export function buyBait(g) {
  const b = bait(g);
  if (g.coins < b.price * 5) { g.message = `Need ${b.price * 5}c for 5x ${b.name}.`; return false; }
  g.coins -= b.price * 5; b.stock += 5; feed(g, `SHOP: +5 ${b.name} -${b.price * 5}c`);
  return true;
}
export function tick(g, dt, input = {}) {
  if (g.dayOver) return g;
  g.timeLeft = Math.max(0, g.timeLeft - dt);
  const frac = 1 - g.timeLeft / DAY_SECONDS;
  g.phase = frac < 0.34 ? 'DAWN' : frac < 0.72 ? 'NOON' : 'DUSK';
  if (g.lastCatch) g.lastCatch.t -= dt;
  for (const sh of g.shadows) {
    const wary = g.brain.wariness[sh.depth];
    sh.x += sh.dir * sh.speed * dt * (1 + wary);
    if (sh.x > 0.98) sh.dir = -1; if (sh.x < 0.06) sh.dir = 1;
    if (wary > 0.45 && g.rng() < dt * 0.25) sh.depth = Math.min(2, sh.depth + (g.rng() > 0.5 ? 1 : 0));
  }
  const landed = rivalTick(g.rival, dt, g.market, g.coins, g.rng);
  if (landed) feed(g, `MARA landed ${landed.species.name} +${landed.value}c (she has ${g.rival.coins}c)`);
  if (g.state === 'CHARGE') g.power = Math.min(100, g.power + dt * 85);
  if (g.state === 'WAIT') {
    g.bobber.t += dt; g.biteTimer -= dt;
    if (g.biteTimer <= 0) {
      const fish = pickSpecies(SPECIES, g.depth, bait(g).id, g.rng, g.phase);
      const p = biteChance(g.brain, g.depth, bait(g).id, fish, g.weather);
      g.lastBiteChance = p;
      if (g.rng() < p) { g.pendingFish = fish; g.state = 'BITE'; g.biteWindow = 0.9; g.message = `! BITE — ${fish.name} is tasting the ${bait(g).name}. HOOK NOW (click / SPACE)!`; }
      else { g.biteTimer = 1.4 + g.rng() * 2.4; g.message = `A shadow inspected and refused (bite chance was ${Math.round(p*100)}% — the school reads you).`; feed(g, `Refused: bite chance ${Math.round(p*100)}% at ${['shallow','mid','deep'][g.depth]}`); }
    }
  }
  if (g.state === 'BITE') {
    g.biteWindow -= dt;
    if (g.biteWindow <= 0) { g.state = 'AIM'; g.bobber = null; g.combo = 0; g.message = 'Too slow — it spat the hook. Combo lost.'; feed(g, 'Missed the bite window.'); }
  }
  if (g.state === 'FIGHT' && g.hooked) {
    const f = g.hooked;
    g.surgeTimer -= dt;
    if (g.surgeTimer <= 0 && !g.surge) {
      g.surge = ['DIVE', 'RUN LEFT', 'RUN RIGHT', 'SHAKE'][Math.floor(g.rng() * 4)];
      g.surgeTimer = 1.1;
      g.message = `${f.name} will ${g.surge} — RELEASE the reel or the line snaps!`;
    } else if (g.surgeTimer <= 0 && g.surge) { g.surge = null; g.surgeTimer = 1.8 + g.rng() * 1.6; }
    const cap = g.owned.line ? 125 : 100;
    if (input.reeling) {
      g.progress += dt * 20 * (g.owned.rod ? 1.18 : 1) / Math.pow(f.fight, 0.65);
      g.tension += dt * (g.surge ? 42 : 13) * Math.pow(f.fight, 0.7) * (g.owned.reel ? 0.8 : 1);
    } else {
      g.progress -= dt * (g.surge ? 4.5 : 1.6) * Math.pow(f.fight, 0.7);
      g.tension -= dt * 38;
    }
    g.tension = Math.max(0, g.tension);
    const need = g.owned.net ? 88 : 100;
    if (g.tension >= cap) {
      g.snapCount += 1; g.combo = 0; g.state = 'AIM'; g.hooked = null; g.bobber = null;
      g.message = 'LINE SNAPPED! Tension maxed during the surge. Buy braided line (key 2).';
      feed(g, 'Line snapped — fish lost.');
    } else if (g.progress >= need) landCatch(g);
    else if (g.progress <= 0) {
      g.combo = 0; g.state = 'AIM'; g.hooked = null; g.bobber = null;
      g.message = 'It shook free — reel in the calm between surges.';
      feed(g, 'Fish escaped at 0% progress.');
    }
  }
  if (g.timeLeft <= 0) {
    g.dayOver = true;
    g.won = g.coins >= g.quota && g.coins > g.rival.coins;
    g.message = g.won ? `DUSK: quota beaten and Mara out-fished. Day worth ${g.earned}c.` : `DUSK: day worth ${g.earned}c — quota ${g.quota}c, Mara ${g.rival.coins}c.`;
  }
  return g;
}
export function nextDay(g) {
  const keep = { coins: g.coins, owned: g.owned, log: g.log, baits: g.baits, day: g.day + 1, quota: Math.round(g.quota * 1.35) };
  const fresh = createGame(7 + keep.day * 131);
  Object.assign(fresh, keep, { rival: createRival(), brain: createBrain() });
  rivalThink(fresh.rival, fresh.market, fresh.coins, fresh.rng);
  fresh.feed = [`Day ${fresh.day}: quota ${fresh.quota}c. The school has forgotten you — for now.`];
  return fresh;
}
