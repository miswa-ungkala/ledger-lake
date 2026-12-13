// THE TWIST: the school reads your habits. Repeat a depth+bait and wariness
// climbs, bite chance falls, and the shadows visibly drift away from that zone.
// Vary depth or bait and the school forgets. All of it is shown on screen.
export function createBrain() {
  return { casts: [], wariness: [0, 0, 0], lastRead: 'school is calm — no pattern yet' };
}
export function recordCast(brain, depth, baitId) {
  brain.casts.push({ depth, baitId });
  if (brain.casts.length > 12) brain.casts.shift();
  const same = brain.casts.filter(c => c.depth === depth && c.baitId === baitId).length;
  brain.wariness[depth] = Math.min(0.85, brain.wariness[depth] + 0.16 + same * 0.05);
  for (let d = 0; d < 3; d++) if (d !== depth) brain.wariness[d] = Math.max(0, brain.wariness[d] - 0.22);
  brain.lastRead = same >= 2
    ? `READS YOU: ${same}x ${['shallow','mid','deep'][depth]} + ${baitId} — school drifts away, bite -${Math.round(brain.wariness[depth]*100)}%`
    : `school notes your ${['shallow','mid','deep'][depth]} ${baitId} cast — vary it to stay unread`;
  return same;
}
export function biteChance(brain, depth, baitId, species, weather) {
  let p = 0.52;
  if (species && species.depth === depth) p += 0.22;
  if (species && species.likes === baitId) p += 0.20;
  if (weather === 'RAIN') p += 0.08;
  if (weather === 'WINDY') p -= 0.07;
  p -= brain.wariness[depth] * 0.55;
  return Math.max(0.06, Math.min(0.96, p));
}
export function pickSpecies(species, depth, baitId, rng, phase) {
  const pool = species.map(s => {
    let w = s.rarity === 'LEGENDARY' ? 0.5 : s.rarity === 'RARE' ? 2 : s.rarity === 'UNCOMMON' ? 5 : 10;
    if (s.depth === depth) w *= 4; else w *= 0.25;
    if (s.likes === baitId) w *= 3;
    if (phase === 'DUSK' && (s.id === 'moon' || s.id === 'eel')) w *= 4;
    if (phase === 'DAWN' && (s.id === 'trout' || s.id === 'salmon')) w *= 2.5;
    return { s, w };
  });
  let total = pool.reduce((a, b) => a + b.w, 0), roll = rng() * total;
  for (const { s, w } of pool) { roll -= w; if (roll <= 0) return s; }
  return pool[0].s;
}
