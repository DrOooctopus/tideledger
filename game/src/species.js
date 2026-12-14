// Tideledger species table: every fish the pier can meet, with the
// depth band it swims in, the hours it feeds, how hard it fights and
// what the harbour ledger pays for it. Original names and colours.

export const SPOTS = [
  { id: 'pier', name: 'Lantern Pier', blurb: 'Warm planks, curious fish', unlockLevel: 1 },
  { id: 'reeds', name: 'Reed Shallows', blurb: 'Slow water, bright scales', unlockLevel: 2 },
  { id: 'channel', name: 'Moon Channel', blurb: 'Deep current, heavy shadows', unlockLevel: 4 },
];

export const DAY_PHASES = [
  { id: 'dawn', name: 'Dawn', from: 5, sky: ['#2b4a7a', '#e8906f', '#ffd9a0'], water: ['#1d5f74', '#0b3247'] },
  { id: 'day', name: 'Midday', from: 9, sky: ['#3a8fd9', '#8fd0f2', '#e8f7ff'], water: ['#1b7f96', '#0a4258'] },
  { id: 'dusk', name: 'Dusk', from: 16, sky: ['#3a3566', '#c65d7b', '#ffb36b'], water: ['#274b73', '#10283f'] },
  { id: 'night', name: 'Night', from: 20, sky: ['#0a1230', '#1d2c56', '#3c4a7a'], water: ['#123a52', '#061c2c'] },
];

export function phaseForHour(hour) {
  let current = DAY_PHASES[DAY_PHASES.length - 1];
  for (const phase of DAY_PHASES) if (hour >= phase.from) current = phase;
  if (hour < 5) current = DAY_PHASES[DAY_PHASES.length - 1];
  return current;
}

// depth: 0 surface .. 1 bottom. fight: stamina and surge strength.
// rarity: 1 common .. 5 legendary. hours: phases it feeds in.
export const SPECIES = [
  { id: 'sprat', name: 'Copper Sprat', rarity: 1, depth: [0.08, 0.3], spots: ['pier', 'reeds'], hours: ['dawn', 'day', 'dusk'], weight: [0.1, 0.5], value: 6, fight: 0.35, body: '#d98a4b', belly: '#f6d9ae', fin: '#a85a2a', pattern: 'stripe' },
  { id: 'perch', name: 'Lantern Perch', rarity: 1, depth: [0.2, 0.45], spots: ['pier', 'reeds', 'channel'], hours: ['dawn', 'day', 'dusk', 'night'], weight: [0.4, 1.6], value: 14, fight: 0.5, body: '#e8b64c', belly: '#fdf0c8', fin: '#b57e22', pattern: 'bars' },
  { id: 'dace', name: 'Silver Dace', rarity: 1, depth: [0.05, 0.25], spots: ['reeds'], hours: ['day'], weight: [0.2, 0.8], value: 9, fight: 0.4, body: '#b9c9d4', belly: '#f2f7fa', fin: '#7d96a6', pattern: 'plain' },
  { id: 'bream', name: 'Velvet Bream', rarity: 2, depth: [0.45, 0.7], spots: ['pier', 'reeds'], hours: ['dusk', 'night'], weight: [0.8, 2.8], value: 26, fight: 0.65, body: '#7a6fb0', belly: '#d9d2f2', fin: '#4c4380', pattern: 'spots' },
  { id: 'pike', name: 'Reed Pike', rarity: 2, depth: [0.25, 0.5], spots: ['reeds', 'channel'], hours: ['dawn', 'dusk'], weight: [1.2, 4.5], value: 38, fight: 0.9, body: '#5d8a4e', belly: '#e3efc8', fin: '#39592e', pattern: 'long' },
  { id: 'catfish', name: 'Mudwhisker', rarity: 2, depth: [0.7, 0.95], spots: ['pier', 'channel'], hours: ['night', 'dusk'], weight: [1.5, 6], value: 42, fight: 0.85, body: '#5a5f72', belly: '#c9cdd9', fin: '#383c4c', pattern: 'whiskers' },
  { id: 'koi', name: 'Paper Koi', rarity: 3, depth: [0.15, 0.4], spots: ['reeds'], hours: ['dawn', 'day'], weight: [0.9, 3.2], value: 85, fight: 0.7, body: '#f4ead8', belly: '#ffffff', fin: '#e07840', pattern: 'koi' },
  { id: 'eel', name: 'Glass Eel', rarity: 3, depth: [0.6, 0.9], spots: ['channel'], hours: ['night'], weight: [0.5, 1.8], value: 95, fight: 1.0, body: '#9fd8d2', belly: '#e6fffa', fin: '#5aa79f', pattern: 'eel' },
  { id: 'sturgeon', name: 'Harbour Sturgeon', rarity: 3, depth: [0.65, 0.92], spots: ['channel', 'pier'], hours: ['day', 'dusk'], weight: [4, 14], value: 120, fight: 1.25, body: '#6b7c8c', belly: '#d7e0e8', fin: '#43525f', pattern: 'plates' },
  { id: 'moonfish', name: 'Moonfin', rarity: 4, depth: [0.3, 0.6], spots: ['channel'], hours: ['night'], weight: [1.8, 5.5], value: 210, fight: 1.15, body: '#a8c8f0', belly: '#eef6ff', fin: '#6f9fd0', pattern: 'moon' },
  { id: 'ember', name: 'Ember Trout', rarity: 4, depth: [0.2, 0.45], spots: ['reeds', 'channel'], hours: ['dawn'], weight: [1, 3.6], value: 190, fight: 1.3, body: '#c8542e', belly: '#ffd9a8', fin: '#7a2c14', pattern: 'ember' },
  { id: 'leviathan', name: 'Old Tideledger', rarity: 5, depth: [0.55, 0.85], spots: ['channel'], hours: ['dusk', 'night'], weight: [12, 32], value: 600, fight: 1.9, body: '#2e6b6b', belly: '#bfe8d8', fin: '#d9a441', pattern: 'crown' },
];

export const RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLOURS = ['', '#c8d4dc', '#7fd48a', '#5ab0f0', '#c07ff0', '#ffc84d'];

export function pickSpecies(rng, spotId, phaseId, baitTier) {
  const pool = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spotId)) continue;
    const inHours = sp.hours.includes(phaseId);
    let weight = Math.pow(0.42, sp.rarity - 1) * (inHours ? 1 : 0.12);
    if (baitTier >= 2 && sp.rarity >= 3) weight *= 1.9;
    if (baitTier >= 3 && sp.rarity >= 4) weight *= 1.8;
    pool.push({ sp, weight });
  }
  let total = 0;
  for (const entry of pool) total += entry.weight;
  let roll = rng() * total;
  for (const entry of pool) {
    roll -= entry.weight;
    if (roll <= 0) return entry.sp;
  }
  return pool[pool.length - 1].sp;
}

export function rollWeight(rng, sp) {
  const t = Math.pow(rng(), 1.6);
  return sp.weight[0] + (sp.weight[1] - sp.weight[0]) * t;
}

export function valueFor(sp, kg) {
  const span = sp.weight[1] - sp.weight[0];
  const frac = span > 0 ? (kg - sp.weight[0]) / span : 0;
  return Math.round(sp.value * (0.7 + frac * 1.1));
}
