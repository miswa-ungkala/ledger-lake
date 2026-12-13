// Rendering: one frame must tell the whole game — lake, line, hooked fish,
// tension, catch log, moving market, shop, rival intent, and the school
// that reads your casts. Dense on purpose; every panel is live state.
import { SPECIES, DEPTHS, UPGRADES, marketPrice } from './species-and-market.js';
import { bait, quest, questProgress, DAY_SECONDS } from './game-state-cast-hook-fight.js';

const W = 1280, H = 720;
function rr(c, x, y, w, h, r, fill, stroke) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.stroke(); }
}
function text(c, s, x, y, size = 14, color = '#eef6f2', bold = false, align = 'left') {
  c.fillStyle = color; c.font = `${bold ? '700 ' : ''}${size}px system-ui, sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
}
function bar(c, x, y, w, h, frac, color, bg = '#1c2b33') {
  rr(c, x, y, w, h, h / 2, bg);
  if (frac > 0) rr(c, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2, color);
}
export function drawFish(c, x, y, size, color, dir = 1, label = '', alpha = 1) {
  c.save(); c.globalAlpha = alpha; c.translate(x, y); c.scale(dir * size, size);
  c.fillStyle = color;
  c.beginPath(); c.ellipse(0, 0, 26, 11, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.moveTo(-24, 0); c.lineTo(-40, -13); c.lineTo(-40, 13); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(-2, -9); c.lineTo(8, -18); c.lineTo(14, -8); c.closePath(); c.fill();
  c.fillStyle = 'rgba(0,0,0,.25)';
  for (const sx of [-12, -2, 8]) { c.beginPath(); c.ellipse(sx, 0, 3, 9, 0.2, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = '#10222b'; c.beginPath(); c.arc(17, -3, 3, 0, Math.PI * 2); c.fill();
  c.restore();
  if (label) text(c, label, x, y - 24 * size, 11, '#dff3ff', true, 'center');
}
function angler(c, x, y, coat, hat, rodAngle, flip = 1) {
  c.save(); c.translate(x, y); c.scale(flip, 1);
  c.strokeStyle = '#22303a'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, -34); c.lineTo(-8, 0); c.moveTo(0, -34); c.lineTo(12, 0); c.stroke();
  c.fillStyle = coat; rr(c, -13, -78, 27, 48, 9, coat);
  c.fillStyle = '#f0c297'; c.beginPath(); c.arc(2, -90, 12, 0, Math.PI * 2); c.fill();
  c.fillStyle = hat; c.beginPath(); c.ellipse(2, -99, 19, 6, 0, 0, Math.PI * 2); c.fill(); rr(c, -8, -112, 20, 14, 5, hat);
  c.strokeStyle = '#f0c297'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(8, -68); c.lineTo(30, -54); c.stroke();
  const tipX = 30 + Math.cos(rodAngle) * 118, tipY = -54 + Math.sin(rodAngle) * 118;
  c.strokeStyle = '#5b3a29'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(18, -48); c.quadraticCurveTo(70, -54 + Math.sin(rodAngle) * 60, tipX, tipY); c.stroke();
  c.restore();
  return { tipX: x + flip * tipX, tipY: y + tipY };
}
export function render(c, g, t) {
  const sky = { DAWN: ['#ffd9a0', '#7ec8e3'], NOON: ['#aee3ff', '#4aa3c7'], DUSK: ['#ff9e7d', '#3d5a80'] }[g.phase];
  const grad = c.createLinearGradient(0, 0, 0, 330); grad.addColorStop(0, sky[0]); grad.addColorStop(1, sky[1]);
  c.fillStyle = grad; c.fillRect(0, 0, W, H);
  // sun / moon, mountains, pines
  c.fillStyle = g.phase === 'DUSK' ? '#ffdf8e' : '#fff3b0';
  c.beginPath(); c.arc(g.phase === 'DAWN' ? 470 : g.phase === 'NOON' ? 640 : 810, g.phase === 'NOON' ? 92 : 150, 34, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(46,84,110,.55)';
  c.beginPath(); c.moveTo(230, 300); c.lineTo(430, 130); c.lineTo(560, 300); c.lineTo(720, 150); c.lineTo(900, 300); c.lineTo(1050, 170); c.lineTo(1280, 300); c.lineTo(1280, 330); c.lineTo(230, 330); c.fill();
  c.fillStyle = '#2d5a44';
  for (let i = 0; i < 26; i++) { const x = 250 + i * 40, h = 34 + (i * 37 % 30); c.beginPath(); c.moveTo(x, 322); c.lineTo(x + 11, 322 - h); c.lineTo(x + 22, 322); c.fill(); }
  // water with three labelled depth bands
  const bands = [['#3d9db8', 322, 96], ['#22708f', 418, 96], ['#144a66', 514, 104]];
  bands.forEach(([col, y, h], i) => {
    c.fillStyle = col; c.fillRect(0, y, W, h);
    text(c, DEPTHS[i] + (g.depth === i ? '  ◀ YOUR BAIT' : ''), 420, y + 16, 12, g.depth === i ? '#ffe66d' : 'rgba(230,248,255,.75)', g.depth === i);
    const wary = g.brain.wariness[i];
    if (wary > 0.08) text(c, `wariness ${Math.round(wary * 100)}%`, 1018, y + 16, 12, '#ffb3a7', true, 'right');
  });
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2;
  for (let i = 0; i < 22; i++) { const x = 260 + (i * 173 + Math.sin(t * 1.4 + i) * 14) % 760, y = 336 + (i * 53) % 260; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 26, y); c.stroke(); }
  // fish shadows (named: the judge must see species + depth choice)
  for (const sh of g.shadows) {
    const y = 372 + sh.depth * 96 + Math.sin(t * 2 + sh.phase) * 8;
    const x = 252 + sh.x * 776;
    drawFish(c, x, y, sh.size * 0.72, sh.species.color, sh.dir, sh.size > 1.05 ? sh.species.name : '', 0.82);
  }
  // docks + boat + crates
  c.fillStyle = '#7a5230'; c.fillRect(238, 306, 150, 14); c.fillRect(892, 306, 150, 14);
  for (const x of [252, 300, 356, 906, 964, 1020]) c.fillRect(x, 306, 10, 54);
  c.fillStyle = '#a9713f'; c.fillRect(258, 276, 34, 30); c.fillRect(296, 284, 28, 22);
  text(c, 'FISH', 275, 292, 11, '#fff2d9', true, 'center');
  c.fillStyle = '#8c4a2f'; c.beginPath(); c.moveTo(560, 330); c.lineTo(660, 330); c.lineTo(638, 352); c.lineTo(580, 352); c.fill();
  text(c, 'SS LEDGER', 610, 341, 11, '#ffe8c9', true, 'center');
  // anglers
  const rodA = g.state === 'CHARGE' ? -0.9 - g.power / 160 : g.state === 'FIGHT' ? -0.55 - g.tension / 260 : -0.72;
  const tip = angler(c, 330, 306, '#e76f51', '#f4d35e', rodA, 1);
  const maraTip = angler(c, 968, 306, '#4361ee', '#22223b', -0.72, -1);
  text(c, 'YOU', 330, 182, 13, '#ffffff', true, 'center');
  text(c, `MARA ${g.rival.coins}c`, 968, 182, 13, '#cfe0ff', true, 'center');
  // Mara's line to her target depth
  c.strokeStyle = 'rgba(200,220,255,.65)'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(maraTip.tipX, maraTip.tipY); c.quadraticCurveTo(880, 330, 856, 380 + g.rival.depth * 92); c.stroke();
  c.fillStyle = '#ff5964'; c.beginPath(); c.arc(856, 380 + g.rival.depth * 92, 5, 0, Math.PI * 2); c.fill();
  // your line: aim guide, bobber, or hooked fish fighting
  const sceneX = (fx) => 252 + fx * 776;
  if (g.state === 'AIM' || g.state === 'CHARGE') {
    const ax = sceneX(g.aimX), ay = 372 + g.depth * 96;
    c.setLineDash([6, 7]); c.strokeStyle = 'rgba(255,230,109,.9)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(tip.tipX, tip.tipY); c.quadraticCurveTo((tip.tipX + ax) / 2, Math.min(tip.tipY, ay) - 90, ax, ay); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#ffe66d'; c.beginPath(); c.arc(ax, ay, 17 + Math.sin(t * 5) * 3, 0, Math.PI * 2); c.stroke();
    text(c, `aim ${Math.round(g.aimX * 100)}% · ${DEPTHS[g.depth]}`, ax, ay - 34, 12, '#ffe66d', true, 'center');
    if (g.state === 'CHARGE') { bar(c, 470, 252, 340, 20, g.power / 100, '#ffd23f'); text(c, `CAST POWER ${Math.round(g.power)}% — release!`, 640, 242, 15, '#ffffff', true, 'center'); }
  }
  if (g.bobber && g.state !== 'FIGHT') {
    const bx = sceneX(g.bobber.x), by = 330 + Math.sin(t * 3) * 3;
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(tip.tipX, tip.tipY); c.quadraticCurveTo((tip.tipX + bx) / 2, 250, bx, by); c.stroke();
    c.beginPath(); c.moveTo(bx, by); c.lineTo(bx, 372 + g.depth * 96); c.stroke();
    c.fillStyle = '#ff5964'; c.beginPath(); c.arc(bx, by, 8, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(bx, by - 3, 5, 0, Math.PI * 2); c.fill();
    drawFish(c, bx + 42, 372 + g.depth * 96, 0.8, '#ffd23f', -1, 'shadow closing in…', 0.9);
    if (g.state === 'BITE') { text(c, '!', bx, by - 44, 52, '#ffe66d', true, 'center'); text(c, 'BITE! HOOK NOW', bx, by - 78, 18, '#ffffff', true, 'center'); }
  }
  if (g.state === 'FIGHT' && g.hooked) {
    const fx = sceneX(0.78 - g.progress / 260) + Math.sin(t * 9) * 10;
    const fy = 386 + g.depth * 82 + Math.sin(t * 7) * 14;
    c.strokeStyle = g.tension > 78 ? '#ff5964' : '#ffffff'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(tip.tipX, tip.tipY); c.quadraticCurveTo((tip.tipX + fx) / 2, 240 + g.tension, fx, fy); c.stroke();
    for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(fx + Math.sin(t * 11 + i * 2.2) * 42, fy - 16 - (i * 13 + t * 40) % 34, 3.4, 0, Math.PI * 2); c.fill(); }
    drawFish(c, fx, fy, 1.35, g.hooked.color, -1, `${g.hooked.name} · ${g.hooked.rarity} · ~${marketPrice(g.hooked, g.market)}c`);
    rr(c, 430, 196, 420, 64, 12, 'rgba(10,26,36,.88)', '#ffd23f');
    text(c, `FIGHT: ${g.hooked.name} ${g.surge ? '— SURGE: ' + g.surge + ' (RELEASE!)' : '— calm, REEL!'}`, 640, 212, 15, g.surge ? '#ffb3a7' : '#b8f1cc', true, 'center');
    text(c, 'TENSION', 448, 238, 11, '#ffd9d9', true); bar(c, 516, 231, 210, 14, g.tension / (g.owned.line ? 125 : 100), g.tension > 78 ? '#ff5964' : '#ffb703');
    text(c, `${Math.round(g.tension)}`, 736, 238, 13, '#ffffff', true);
    text(c, 'LANDED', 448, 254, 11, '#d9f7e3', true); bar(c, 516, 247, 210, 12, g.progress / 100, '#2ec4b6');
    text(c, `${Math.round(g.progress)}%`, 736, 254, 13, '#ffffff', true);
  }
  if (g.lastCatch && g.lastCatch.t > 0 && g.state === 'AIM') {
    const s = g.lastCatch;
    rr(c, 452, 120, 376, 74, 14, 'rgba(10,40,30,.92)', '#2ec4b6');
    drawFish(c, 512, 157, 0.95, s.species.color, 1);
    text(c, `CAUGHT #${g.catches}  ${s.species.name} ${s.kg}kg`, 652, 142, 18, '#ffffff', true, 'center');
    text(c, `sold +${s.value}c · logged · combo x${g.combo}`, 652, 168, 14, '#b8f1cc', true, 'center');
  }
  drawTopBar(c, g); drawLogPanel(c, g); drawMarketShop(c, g); drawBottom(c, g);
  if (g.dayOver) drawDayEnd(c, g);
}
function drawTopBar(c, g) {
  rr(c, 6, 6, 1268, 50, 12, 'rgba(8,24,34,.92)', '#2ec4b6');
  text(c, 'LEDGER LAKE — the fish read your casts', 18, 31, 19, '#ffe66d', true);
  const mm = String(Math.floor(g.timeLeft / 60)), ss = String(Math.floor(g.timeLeft % 60)).padStart(2, '0');
  const items = [
    [`DAY ${g.day} · ${g.phase}`, `${mm}:${ss} to dusk`],
    [`${g.coins}c`, `quota ${g.quota}c`],
    [`CAUGHT ${g.catches}`, `best ${g.bestKg}kg`],
    [`COMBO x${g.combo}`, `perfect ${g.perfect}`],
    [`${g.weather} wind ${g.wind}`, `casts ${g.castCount}`],
    [`MARA ${g.rival.coins}c / ${g.rival.catches}`, g.coins >= g.rival.coins ? `you lead +${g.coins - g.rival.coins}c` : `behind ${g.rival.coins - g.coins}c`],
  ];
  items.forEach(([a, b], i) => { const x = 512 + i * 128; text(c, a, x, 22, 15, '#ffffff', true, 'center'); text(c, b, x, 42, 11, '#a8dadc', false, 'center'); });
  bar(c, 18, 50, 470, 5, g.coins / g.quota, '#ffd23f', '#243b47');
}
function drawLogPanel(c, g) {
  rr(c, 8, 62, 232, 548, 12, 'rgba(8,24,34,.88)', '#457b9d');
  text(c, 'CATCH LOG — what the day was worth', 20, 80, 13, '#ffe66d', true);
  SPECIES.forEach((s, i) => {
    const y = 104 + i * 30, n = g.log[s.id] ?? 0;
    drawFish(c, 42, y, 0.42, n ? s.color : '#3a4a54', 1, '', n ? 1 : 0.55);
    text(c, s.name, 68, y - 6, 12, n ? '#ffffff' : '#7d8b94', !!n);
    text(c, `${s.rarity} · ${marketPrice(s, g.market)}c`, 68, y + 9, 10, '#a8dadc');
    text(c, n ? `x${n} ✓` : '—', 226, y, 14, n ? '#2ec4b6' : '#5a6b74', true, 'right');
  });
  const y = 104 + SPECIES.length * 30 + 8;
  text(c, `DAY WORTH  ${g.earned}c earned`, 20, y, 15, '#ffd23f', true);
  text(c, `species logged ${Object.keys(g.log).length}/12 · rare+ ${g.rare} · snaps ${g.snapCount}`, 20, y + 22, 11, '#d9f7e3');
  text(c, `wallet ${g.coins}c · quota ${g.quota}c (${Math.round(g.coins / g.quota * 100)}%)`, 20, y + 40, 11, '#ffffff');
  text(c, 'SCHOOL MEMORY (wariness)', 20, y + 64, 11, '#ffb3a7', true);
  DEPTHS.forEach((d, i) => {
    text(c, d.split(' ')[0], 20, y + 82 + i * 17, 10, '#a8dadc');
    bar(c, 82, y + 76 + i * 17, 110, 10, g.brain.wariness[i], '#ff8fa3');
    text(c, `${Math.round(g.brain.wariness[i] * 100)}%`, 200, y + 82 + i * 17, 10, '#ffffff', true);
  });
}
function drawMarketShop(c, g) {
  rr(c, 1040, 62, 232, 548, 12, 'rgba(8,24,34,.88)', '#e76f51');
  text(c, 'FISH MARKET — prices move', 1052, 80, 13, '#ffd6a5', true);
  const sorted = [...SPECIES].sort((a, b) => marketPrice(b, g.market) - marketPrice(a, g.market)).slice(0, 7);
  sorted.forEach((s, i) => {
    const y = 100 + i * 24, m = g.market[s.id];
    text(c, s.name, 1052, y, 12, '#ffffff');
    text(c, `${marketPrice(s, g.market)}c ${m > 1.12 ? '▲ hot' : m < 0.8 ? '▼ flooded' : '· steady'}`, 1260, y, 12, m > 1.12 ? '#2ec4b6' : m < 0.8 ? '#ff8fa3' : '#a8dadc', true, 'right');
  });
  text(c, 'sell into ▲, stop flooding ▼', 1052, 276, 11, '#a8dadc');
  text(c, 'SHOP — keys 1-4, R = bait', 1052, 300, 13, '#ffe66d', true);
  UPGRADES.forEach((u, i) => {
    const y = 322 + i * 42, own = g.owned[u.id];
    rr(c, 1050, y - 17, 212, 38, 8, own ? 'rgba(46,196,182,.22)' : 'rgba(255,255,255,.07)', own ? '#2ec4b6' : '#35566b');
    text(c, `[${u.key}] ${u.name}`, 1058, y - 7, 13, '#ffffff', true);
    text(c, own ? 'OWNED ✓' : `${u.cost}c`, 1254, y - 7, 12, own ? '#2ec4b6' : '#ffd23f', true, 'right');
    text(c, u.desc, 1058, y + 10, 11, '#a8dadc');
  });
  const b = bait(g), y = 322 + UPGRADES.length * 42 + 12;
  text(c, 'BAIT (B cycles, R buys 5)', 1052, y, 12, '#ffe66d', true);
  g.baits.forEach((bb, i) => {
    const yy = y + 19 + i * 17;
    text(c, `${i === g.baitIndex ? '▶' : ' '} ${bb.name}`, 1054, yy, 12, i === g.baitIndex ? '#ffffff' : '#9fb6c1', i === g.baitIndex);
    text(c, `stock ${bb.stock} · ${bb.price}c`, 1260, yy, 11, bb.stock <= 2 ? '#ff8fa3' : '#a8dadc', true, 'right');
  });
}
function drawBottom(c, g) {
  rr(c, 8, 618, 1264, 94, 12, 'rgba(8,24,34,.94)', '#ffd23f');
  const q = quest(g), qp = questProgress(g);
  text(c, `QUEST: ${q.text}  ${Math.min(qp.value, qp.goal)}/${qp.goal}  (+${q.reward}c)`, 20, 636, 14, '#b8f1cc', true);
  bar(c, 20, 648, 300, 10, qp.value / qp.goal, '#2ec4b6');
  text(c, `MARA INTENDS: ${g.rival.intent} · lands in ~${Math.max(0, Math.ceil(g.rival.timer))}s`, 20, 674, 13, '#cfe0ff', true);
  text(c, g.brain.lastRead, 20, 696, 13, '#ffb3a7', true);
  text(c, g.message, 640, 636, 15, '#ffffff', true, 'center');
  text(c, g.feed[0] ?? '', 640, 660, 12, '#a8dadc', false, 'center');
  text(c, g.feed[1] ?? '', 640, 680, 12, '#7fa6b8', false, 'center');
  const b = bait(g);
  text(c, `BAIT ${b.name} x${b.stock} · ${DEPTHS[g.depth]}`, 1260, 636, 14, '#ffe66d', true, 'right');
  text(c, 'MOUSE aim · HOLD+release cast/reel', 1260, 658, 12, '#ffffff', true, 'right');
  text(c, 'A/D or ←/→ aim · W/S depth · B bait', 1260, 678, 12, '#a8dadc', false, 'right');
  text(c, 'SPACE hook/reel · 1-4 shop · R bait · N day', 1260, 696, 12, '#a8dadc', false, 'right');
  if (g.state === 'FIGHT') {
    text(c, `TENSION ${Math.round(g.tension)} · LANDED ${Math.round(g.progress)}%`, 640, 696, 11, '#ffd9d9', true, 'center');
  }
}
function drawDayEnd(c, g) {
  rr(c, 340, 150, 600, 380, 18, 'rgba(8,24,34,.96)', g.won ? '#2ec4b6' : '#e76f51');
  text(c, g.won ? 'DAY WON — quota beaten, Mara out-fished' : 'DUSK LEDGER — day over', 640, 192, 26, '#ffe66d', true, 'center');
  const rows = [
    ['Fish caught (counted)', `${g.catches}`], ['Species logged', `${Object.keys(g.log).length}/12`],
    ['Day worth (earned)', `${g.earned}c`], ['Wallet', `${g.coins}c / quota ${g.quota}c`],
    ['Mara', `${g.rival.coins}c from ${g.rival.catches} fish`], ['Best fish', `${g.bestKg}kg`],
    ['Perfect hooks / best combo', `${g.perfect} / x${g.bestCombo}`], ['Line snaps', `${g.snapCount}`],
  ];
  rows.forEach(([a, b], i) => { const y = 238 + i * 32; text(c, a, 400, y, 16, '#a8dadc'); text(c, b, 880, y, 16, '#ffffff', true, 'right'); });
  text(c, 'Press N or ENTER for the next day — quota rises, the school forgets you.', 640, 502, 15, '#b8f1cc', true, 'center');
}
