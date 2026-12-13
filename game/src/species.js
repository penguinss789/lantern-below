// The fourteen fish of The Lantern Below. Each species has a home spot, a time
// of day, weather and bait it prefers, a fight pattern the player must read,
// and a silhouette drawn from its shape numbers — no two look alike.
// fight: steady | darter | diver | jumper | brute
// pattern: plain | stripes | spots | bands | glow
export const SPECIES = [
  { id: 'sunperch', name: 'Sunperch', rarity: 1, spots: ['shallows', 'open'], times: ['afternoon', 'dusk'],
    weather: ['calm', 'breeze'], baits: ['worm', 'shrimp'], kg: [0.2, 0.9], value: 6, fight: 'steady',
    strength: 0.35, stamina: 0.4, len: 54, tall: 0.52, pattern: 'stripes',
    colors: ['#f2b04e', '#d97b2f', '#ffe3a3'], note: 'Wears the afternoon on its sides.' },
  { id: 'reedminnow', name: 'Reed Minnow', rarity: 1, spots: ['shallows'], times: ['afternoon', 'dusk', 'night'],
    weather: ['calm', 'breeze', 'rain'], baits: ['worm'], kg: [0.05, 0.3], value: 3, fight: 'darter',
    strength: 0.2, stamina: 0.25, len: 40, tall: 0.34, pattern: 'plain',
    colors: ['#a8c8a0', '#6f9a6a', '#e6f2d8'], note: 'Small, quick, everywhere.' },
  { id: 'silverdace', name: 'Silver Dace', rarity: 1, spots: ['open'], times: ['afternoon', 'dusk'],
    weather: ['breeze', 'calm'], baits: ['worm', 'shrimp'], kg: [0.3, 1.1], value: 8, fight: 'darter',
    strength: 0.45, stamina: 0.5, len: 62, tall: 0.38, pattern: 'plain',
    colors: ['#cfd8dc', '#8fa6ad', '#ffffff'], note: 'A coin flashing in open water.' },
  { id: 'mudcarp', name: 'Mud Carp', rarity: 1, spots: ['deep', 'shallows'], times: ['afternoon', 'dusk', 'night'],
    weather: ['rain', 'calm'], baits: ['worm'], kg: [1.2, 4.5], value: 14, fight: 'steady',
    strength: 0.6, stamina: 0.85, len: 86, tall: 0.5, pattern: 'spots',
    colors: ['#9a7b4f', '#6e5636', '#d9c49a'], note: 'Slow, heavy, unbothered.' },
  { id: 'ambertrout', name: 'Amber Trout', rarity: 2, spots: ['open', 'deep'], times: ['dusk'],
    weather: ['calm', 'breeze'], baits: ['shrimp', 'gold'], kg: [0.6, 2.2], value: 26, fight: 'jumper',
    strength: 0.65, stamina: 0.6, len: 74, tall: 0.42, pattern: 'spots',
    colors: ['#e08a3c', '#a85a24', '#ffd9a0'], note: 'Only feeds while the sky is amber.' },
  { id: 'brinepike', name: 'Brine Pike', rarity: 2, spots: ['shallows', 'open'], times: ['afternoon', 'dusk'],
    weather: ['breeze', 'rain'], baits: ['shrimp'], kg: [1.0, 3.8], value: 30, fight: 'darter',
    strength: 0.8, stamina: 0.55, len: 98, tall: 0.3, pattern: 'stripes',
    colors: ['#5f8f6e', '#3c5f49', '#cfe8c8'], note: 'Teeth first, questions later.' },
  { id: 'glasseel', name: 'Glass Eel', rarity: 2, spots: ['deep', 'wreck'], times: ['night'],
    weather: ['calm', 'rain', 'moonrise'], baits: ['glow', 'worm'], kg: [0.4, 1.6], value: 34, fight: 'diver',
    strength: 0.55, stamina: 0.7, len: 110, tall: 0.18, pattern: 'glow',
    colors: ['#9fd8d2', '#5f9a94', '#eafffb'], note: 'You see through it to the dark.' },
  { id: 'velvetcat', name: 'Velvet Catfish', rarity: 2, spots: ['deep'], times: ['dusk', 'night'],
    weather: ['rain'], baits: ['worm', 'shrimp'], kg: [2.0, 6.5], value: 40, fight: 'brute',
    strength: 0.9, stamina: 1.0, len: 104, tall: 0.46, pattern: 'plain',
    colors: ['#5a5f7a', '#3a3e55', '#b9bdd6'], note: 'Whiskers tasting the rain.' },
  { id: 'lanternkoi', name: 'Lantern Koi', rarity: 3, spots: ['shallows', 'open'], times: ['night'],
    weather: ['calm', 'moonrise'], baits: ['glow'], kg: [0.8, 2.6], value: 72, fight: 'steady',
    strength: 0.6, stamina: 0.65, len: 80, tall: 0.48, pattern: 'glow',
    colors: ['#ffb35c', '#e07b39', '#fff0c8'], note: 'Carries its own small moon.' },
  { id: 'embersalmon', name: 'Ember Salmon', rarity: 3, spots: ['open', 'deep'], times: ['dusk'],
    weather: ['breeze', 'calm'], baits: ['gold', 'shrimp'], kg: [1.8, 5.2], value: 88, fight: 'jumper',
    strength: 1.0, stamina: 0.8, len: 102, tall: 0.44, pattern: 'bands',
    colors: ['#e85d4a', '#b03a2e', '#ffc4a3'], note: 'Leaps like a spark off the water.' },
  { id: 'moonfin', name: 'Moonfin', rarity: 3, spots: ['open', 'deep'], times: ['night'],
    weather: ['moonrise'], baits: ['glow', 'gold'], kg: [1.0, 3.2], value: 96, fight: 'diver',
    strength: 0.85, stamina: 0.75, len: 98, tall: 0.4, pattern: 'glow',
    colors: ['#7fb0dd', '#4a74a8', '#eaf6ff'], note: 'Only rises when the moon does.' },
  { id: 'wreckgrouper', name: 'Wreck Grouper', rarity: 3, spots: ['wreck'], times: ['afternoon', 'dusk', 'night'],
    weather: ['calm', 'rain'], baits: ['shrimp', 'gold'], kg: [3.5, 9.0], value: 110, fight: 'brute',
    strength: 1.15, stamina: 1.1, len: 118, tall: 0.58, pattern: 'spots',
    colors: ['#7a6a8f', '#524663', '#d8cdea'], note: 'Landlord of the old timber.' },
  { id: 'starsturgeon', name: 'Starlit Sturgeon', rarity: 4, spots: ['deep', 'wreck'], times: ['night'],
    weather: ['moonrise', 'calm'], baits: ['glow', 'gold'], kg: [5.0, 14.0], value: 210, fight: 'brute',
    strength: 1.35, stamina: 1.3, len: 146, tall: 0.36, pattern: 'glow',
    colors: ['#4a5a8a', '#2e3a5f', '#ffe9a8'], note: 'Older than the pier, twice as patient.' },
  { id: 'leviathan', name: 'The Pale Leviathan', rarity: 5, spots: ['wreck', 'deep'], times: ['night'],
    weather: ['moonrise'], baits: ['gold'], kg: [16.0, 30.0], value: 520, fight: 'brute',
    strength: 1.7, stamina: 1.8, len: 196, tall: 0.42, pattern: 'glow',
    colors: ['#e8e4d8', '#b8b2a0', '#ffffff'], note: 'The one the lanterns are lit for.' },
];
export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// Who finds the bait? A species must live in the spot; time, weather and
// bait then bend the odds, and rarity is bent by bait and moonrise so the
// shop choices visibly change the catch.
export function pickSpecies(rng, { spotId, phase, weather, bait }) {
  const pairs = [];
  for (const s of SPECIES) {
    if (!s.spots.includes(spotId)) continue;
    let w = [0, 100, 42, 15, 5, 1.2][s.rarity];
    if (s.times.includes(phase)) w *= 2.4; else w *= 0.12;
    if (s.weather.includes(weather.id)) w *= 1.9;
    if (s.baits.includes(bait.id)) w *= 2.2; else if (s.rarity >= 3) w *= 0.25;
    if (s.rarity >= 3) w *= bait.rare * weather.rare;
    pairs.push([s, w]);
  }
  return rng.weighted(pairs);
}

// A caught fish: weight rolled toward the small end, value scaled by size,
// with a trophy roll for the top of the range.
export function rollCatch(rng, species) {
  const t = Math.pow(rng.next(), 1.6);
  const kg = species.kg[0] + t * (species.kg[1] - species.kg[0]);
  const sizeT = (kg - species.kg[0]) / (species.kg[1] - species.kg[0]);
  const coins = Math.round(species.value * (0.55 + sizeT * 1.15));
  return { speciesId: species.id, kg: Math.round(kg * 100) / 100, coins, trophy: sizeT > 0.9 };
}
