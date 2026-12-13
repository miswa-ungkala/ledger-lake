// Mara, the rival angler on the far dock. Her intent is always readable:
// where she will cast next, what she is hunting, and when she will land it.
import { SPECIES, marketPrice } from './species-and-market.js';
export function createRival() {
  return { name: 'MARA', coins: 0, catches: 0, timer: 16, intent: 'rigging a dry fly…', target: null, depth: 0 };
}
export function rivalThink(rival, market, playerCoins, rng) {
  const behind = playerCoins - rival.coins;
  const sorted = [...SPECIES].filter(s => s.rarity !== 'JUNK')
    .sort((a, b) => marketPrice(b, market) - marketPrice(a, market));
  rival.target = behind > 60 ? sorted[Math.floor(rng() * 3)] : sorted[3 + Math.floor(rng() * 5)];
  rival.depth = rival.target.depth;
  rival.timer = behind > 60 ? 11 + rng() * 5 : 15 + rng() * 8;
  rival.intent = behind > 60
    ? `hunting ${rival.target.name} ${['shallow','mid','deep'][rival.depth]} to catch you`
    : `working ${['shallow','mid','deep'][rival.depth]} water for ${rival.target.name}`;
  return rival;
}
export function rivalTick(rival, dt, market, playerCoins, rng) {
  rival.timer -= dt;
  if (rival.timer > 0 || !rival.target) return null;
  const value = Math.round(marketPrice(rival.target, market) * (0.7 + rng() * 0.6));
  rival.coins += value; rival.catches += 1;
  const landed = { species: rival.target, value };
  rivalThink(rival, market, playerCoins, rng);
  return landed;
}
