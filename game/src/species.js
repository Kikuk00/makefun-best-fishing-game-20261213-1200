// species.js — Tideledger's pure data tables (no DOM, unit-testable in Node).
// 12 species across 5 rarities, 3 rod tiers, 4 baits, 7 shop upgrades,
// 3 depth zones (shallows / reedbed / deep channel) and the coin economy.
export const RARITIES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['#b8c7c2', '#7fd08a', '#5db9e8', '#c792ea', '#ffc94d'];

// body/belly/fin/accent drive the procedural fish art in fishart.js.
// pattern: none | stripes | spots | bands | glow. shape: slim | round | long | deep.
export const SPECIES = [
  { id: 'minnow', name: 'Glass Minnow', rarity: 0, weight: [0.08, 0.4], price: 6, fight: 0.35, zone: 0, bait: 0, shape: 'slim', pattern: 'none', body: '#a8c8c0', belly: '#e8f2ec', fin: '#7fa89c', accent: '#5d8577' },
  { id: 'perch', name: 'Ember Perch', rarity: 0, weight: [0.3, 1.4], price: 14, fight: 0.55, zone: 0, bait: 0, shape: 'deep', pattern: 'stripes', body: '#e08a3c', belly: '#f7d9a8', fin: '#b85f22', accent: '#7a3c14' },
  { id: 'dace', name: 'Silver Dace', rarity: 0, weight: [0.2, 0.9], price: 11, fight: 0.5, zone: 1, bait: 1, shape: 'slim', pattern: 'none', body: '#c3d4dc', belly: '#f2f7f9', fin: '#8fa8b4', accent: '#5f7d8a' },
  { id: 'catfish', name: 'Mudwhisker', rarity: 1, weight: [1.2, 5.5], price: 34, fight: 0.9, zone: 1, bait: 1, shape: 'long', pattern: 'spots', body: '#6b7a5e', belly: '#c9cfae', fin: '#4c5a42', accent: '#33402c' },
  { id: 'trout', name: 'Copper Trout', rarity: 1, weight: [0.6, 3.2], price: 38, fight: 0.95, zone: 1, bait: 2, shape: 'slim', pattern: 'spots', body: '#b87333', belly: '#f0d7b0', fin: '#8a4f1e', accent: '#5e3410' },
  { id: 'pike', name: 'Reed Pike', rarity: 1, weight: [1.0, 6.0], price: 44, fight: 1.1, zone: 1, bait: 2, shape: 'long', pattern: 'bands', body: '#5e8a4c', belly: '#d8e6b8', fin: '#3f6634', accent: '#2c4a24' },
  { id: 'koi', name: 'Lantern Koi', rarity: 2, weight: [0.8, 4.0], price: 95, fight: 1.0, zone: 0, bait: 3, shape: 'round', pattern: 'spots', body: '#f2ede2', belly: '#ffffff', fin: '#e8a13c', accent: '#d94f30' },
  { id: 'sturgeon', name: 'Slate Sturgeon', rarity: 2, weight: [4, 18], price: 130, fight: 1.45, zone: 2, bait: 1, shape: 'long', pattern: 'bands', body: '#5a6b7a', belly: '#b9c6cf', fin: '#3d4c59', accent: '#28363f' },
  { id: 'moonfish', name: 'Moonfin', rarity: 2, weight: [0.5, 2.6], price: 115, fight: 1.15, zone: 2, bait: 3, shape: 'deep', pattern: 'glow', body: '#7a9fd4', belly: '#dcebfb', fin: '#4c74b0', accent: '#bfe3ff' },
  { id: 'eel', name: 'Storm Eel', rarity: 3, weight: [2, 9], price: 240, fight: 1.7, zone: 2, bait: 2, shape: 'long', pattern: 'glow', body: '#3c4a8a', belly: '#93a7e8', fin: '#27336b', accent: '#ffe066' },
  { id: 'crimson', name: 'Crimson Arowana', rarity: 3, weight: [1.5, 7], price: 310, fight: 1.6, zone: 1, bait: 3, shape: 'deep', pattern: 'bands', body: '#c62f3b', belly: '#f2a65a', fin: '#8f1d28', accent: '#ffd166' },
  { id: 'leviathan', name: 'Old Gildscale', rarity: 4, weight: [12, 40], price: 900, fight: 2.2, zone: 2, bait: 3, shape: 'deep', pattern: 'glow', body: '#d9a441', belly: '#fbe8b8', fin: '#a8741f', accent: '#fff3c4' },
];

// Relative bite weights by rarity before bait/zone modifiers.
export const RARITY_WEIGHTS = [100, 55, 22, 7, 1.2];

export const RODS = [
  { name: 'Willow Rod', cast: 1.0, reel: 1.0, tolerance: 1.0, price: 0, blurb: 'A bent willow branch and hope.' },
  { name: 'Carbon Rod', cast: 1.18, reel: 1.3, tolerance: 1.25, price: 220, blurb: '+18% cast, +30% reel speed.' },
  { name: 'Tideglass Rod', cast: 1.38, reel: 1.65, tolerance: 1.6, price: 650, blurb: '+38% cast, +65% reel, forgiving tip.' },
];

export const BAITS = [
  { name: 'Bread Crumb', luck: 1.0, price: 0, blurb: 'Free. The minnows approve.' },
  { name: 'Fat Worm', luck: 1.7, price: 90, blurb: 'Bottom feeders cannot resist.' },
  { name: 'River Shrimp', luck: 2.8, price: 260, blurb: 'Predators smell it three zones away.' },
  { name: 'Glow Moth', luck: 4.6, price: 600, blurb: 'It shines. Rare things come to look.' },
];

// The 7 purchasable upgrades: 2 rods + 3 baits + braided line + lantern.
export const UPGRADES = [
  { id: 'rod1', kind: 'rod', index: 1, name: 'Carbon Rod', price: 220, blurb: '+18% cast distance, +30% reel speed' },
  { id: 'rod2', kind: 'rod', index: 2, name: 'Tideglass Rod', price: 650, blurb: '+38% cast, +65% reel, +60% line tolerance' },
  { id: 'bait1', kind: 'bait', index: 1, name: 'Fat Worm bait', price: 90, blurb: '1.7x rare-fish luck, bottom feeders' },
  { id: 'bait2', kind: 'bait', index: 2, name: 'River Shrimp bait', price: 260, blurb: '2.8x rare-fish luck, draws predators' },
  { id: 'bait3', kind: 'bait', index: 3, name: 'Glow Moth bait', price: 600, blurb: '4.6x rare-fish luck, legendary lure' },
  { id: 'line', kind: 'line', index: 1, name: 'Braided Line', price: 180, blurb: 'Line holds 1.6x longer at max tension' },
  { id: 'lantern', kind: 'lantern', index: 1, name: 'Harbour Lantern', price: 150, blurb: '+30 seconds of light every day' },
];

export const ZONES = [
  { name: 'Shallows', hint: 'small, quick, honest fish' },
  { name: 'Reedbed', hint: 'pike and perch country' },
  { name: 'Deep Channel', hint: 'old things live down there' },
];

// Deterministic seeded RNG (mulberry32) so ?seed= screenshots are stable.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Which depth zone a cast lands in: 0 shallows, 1 reedbed, 2 deep channel.
export function zoneForCast(power01) {
  if (power01 < 0.38) return 0;
  if (power01 < 0.72) return 1;
  return 2;
}

// Weighted species pick: bait luck lifts rarities, zone and favourite bait
// multiply a species' own weight. Returns a SPECIES entry.
export function pickSpecies(rng, baitIndex, zone) {
  const luck = BAITS[baitIndex].luck;
  let total = 0;
  const weights = SPECIES.map((sp) => {
    let w = RARITY_WEIGHTS[sp.rarity] * Math.pow(luck, sp.rarity * 0.85);
    if (sp.zone === zone) w *= 3.2; else if (Math.abs(sp.zone - zone) === 2) w *= 0.12;
    if (sp.bait === baitIndex) w *= 2.4;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

// A caught fish: weight rolls toward the middle, price scales with size.
export function rollCatch(rng, species) {
  const [lo, hi] = species.weight;
  const t = (rng() + rng() + rng()) / 3;
  const kg = lo + (hi - lo) * t;
  const sizeBonus = 0.55 + 1.15 * t;
  const coins = Math.max(1, Math.round(species.price * sizeBonus));
  return { species, kg, coins, sizeT: t };
}

// Daily coin quota: gentle on day 1, demanding by day 7.
export function quotaForDay(day) {
  return Math.round(90 * Math.pow(1.42, day - 1) / 5) * 5;
}
