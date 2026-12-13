// Twelve species, four baits, four upgrades, quests: the whole economy in one table.
export const SPECIES = [
  { id:'minnow', name:'Minnow',      depth:0, base:6,   kg:0.2, fight:0.5, color:'#9fd8e8', rarity:'COMMON',    likes:'worm' },
  { id:'perch',  name:'Perch',       depth:0, base:14,  kg:0.6, fight:0.8, color:'#f2b04e', rarity:'COMMON',    likes:'worm' },
  { id:'trout',  name:'Rainbow Trout',depth:1,base:26,  kg:1.1, fight:1.1, color:'#e88bb0', rarity:'COMMON',    likes:'fly' },
  { id:'bass',   name:'Largemouth Bass',depth:1,base:34,kg:1.8, fight:1.3, color:'#7fb069', rarity:'UNCOMMON',  likes:'lure' },
  { id:'pike',   name:'Northern Pike',depth:1, base:48,  kg:2.6, fight:1.6, color:'#5a9367', rarity:'UNCOMMON',  likes:'lure' },
  { id:'catfish',name:'Mud Catfish', depth:2, base:44,  kg:3.4, fight:1.5, color:'#8d7b9e', rarity:'UNCOMMON',  likes:'shrimp' },
  { id:'eel',    name:'Glass Eel',   depth:2, base:62,  kg:1.4, fight:1.8, color:'#b8e6d9', rarity:'RARE',      likes:'shrimp' },
  { id:'sturgeon',name:'Sturgeon',   depth:2, base:96,  kg:6.2, fight:2.2, color:'#6c7a89', rarity:'RARE',      likes:'shrimp' },
  { id:'koi',    name:'Golden Koi',  depth:1, base:150, kg:2.2, fight:2.0, color:'#ffd23f', rarity:'LEGENDARY', likes:'fly' },
  { id:'salmon', name:'King Salmon', depth:0, base:88,  kg:4.8, fight:2.1, color:'#e76f51', rarity:'RARE',      likes:'fly' },
  { id:'moon',   name:'Moonfish',    depth:2, base:180, kg:1.9, fight:2.4, color:'#cdb4f6', rarity:'LEGENDARY', likes:'lure' },
  { id:'boot',   name:'Old Boot',    depth:2, base:2,   kg:0.9, fight:0.2, color:'#a98467', rarity:'JUNK',      likes:'worm' },
];
export const DEPTHS = ['SHALLOW 0-2m', 'MID 2-5m', 'DEEP 5-9m'];
export const BAITS = [
  { id:'worm',   name:'Worm',   price:3,  stock:14 },
  { id:'fly',    name:'Dry Fly',price:6,  stock:8 },
  { id:'lure',   name:'Lure',   price:10, stock:6 },
  { id:'shrimp', name:'Shrimp', price:8,  stock:7 },
];
export const UPGRADES = [
  { id:'rod',  name:'Carbon Rod',  cost:90,  desc:'+18% reel speed', key:'1' },
  { id:'line', name:'Braided Line',cost:70,  desc:'+25 tension cap', key:'2' },
  { id:'reel', name:'Smooth Reel', cost:80,  desc:'-20% tension gain', key:'3' },
  { id:'net',  name:'Wide Net',    cost:60,  desc:'catch at 88% progress', key:'4' },
];
export const QUESTS = [
  { id:'q1', text:'Catch 5 fish',        goal:5,   metric:'catches', reward:40 },
  { id:'q2', text:'Land 2 RARE+ fish',   goal:2,   metric:'rare',    reward:70 },
  { id:'q3', text:'Earn 250c from fish', goal:250, metric:'earned',  reward:60 },
  { id:'q4', text:'Beat Mara by 100c',   goal:100, metric:'lead',    reward:90 },
  { id:'q5', text:'Log 6 species',       goal:6,   metric:'species', reward:80 },
  { id:'q6', text:'Hook 3 PERFECT bites',goal:3,   metric:'perfect', reward:65 },
];
export const speciesById = (id) => SPECIES.find(s => s.id === id);
export function marketPrice(species, market) {
  return Math.max(1, Math.round(species.base * (market[species.id] ?? 1)));
}
export function driftMarket(market, rng, caughtId) {
  for (const s of SPECIES) {
    let m = (market[s.id] ?? 1) + (rng() - 0.5) * 0.14;
    if (s.id === caughtId) m -= 0.16;           // flooding the stall drops that price
    market[s.id] = Math.min(1.9, Math.max(0.45, m));
  }
  return market;
}
