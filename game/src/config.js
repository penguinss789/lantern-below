// The Lantern Below — layout, spots, bait, gear and the shape of a day.
// The scene is a side-view cross-section: sky and pier above the waterline,
// the living water below it, so the judge (and the player) can read the
// bobber, the approaching fish and the fight in one frame.

export const W = 1280;
export const H = 720;
export const WATER_Y = 252; // the waterline
export const PIER_DECK_Y = 240;
export const ANGLER_X = 252;
export const ROD_TIP = { x: 318, y: 168 }; // at rest; bends under tension

// Casting spots, left to right. Where the bobber lands decides which fish
// can find the bait; the far spots need a longer rod to reach at all.
export const SPOTS = [
  { id: 'shallows', name: 'Reed Shallows', x0: 330, x1: 560, depth: 0.35, blurb: 'warm, weedy, busy' },
  { id: 'open', name: 'Open Water', x0: 560, x1: 855, depth: 0.6, blurb: 'cruisers pass through' },
  { id: 'deep', name: 'Deep Channel', x0: 855, x1: 1075, depth: 0.9, blurb: 'cold and patient' },
  { id: 'wreck', name: 'The Wreck', x0: 1075, x1: 1255, depth: 0.8, blurb: 'old timber, big tenants' },
];
export const spotAt = (x) => SPOTS.find((s) => x >= s.x0 && x < s.x1) ?? SPOTS[SPOTS.length - 1];

// Bait is chosen per cast and paid for when the bobber lands. Better bait
// does not just speed things up: it changes who comes to look.
export const BAITS = [
  { id: 'worm', name: 'Garden Worm', cost: 0, lure: 1.0, rare: 1.0, blurb: 'honest and free' },
  { id: 'shrimp', name: 'Brine Shrimp', cost: 4, lure: 1.25, rare: 1.5, blurb: 'predators notice' },
  { id: 'glow', name: 'Glow Lure', cost: 9, lure: 1.1, rare: 2.6, blurb: 'night fish cannot resist' },
  { id: 'gold', name: 'Golden Fly', cost: 18, lure: 1.4, rare: 4.2, blurb: 'for the one that got away' },
];

// Three gear tracks, two upgrades each. Gear changes the cast itself:
// rod reach opens the far spots, reel speed wins rests, line forgives surges.
export const GEAR = [
  { id: 'rod', name: 'Rod', tiers: ['Bamboo Rod', 'Split-Cane Rod', 'Moonwood Rod'], prices: [60, 150],
    blurb: 'cast further, reach the Wreck' },
  { id: 'reel', name: 'Reel', tiers: ['Hand Reel', 'Brass Reel', 'Tide Reel'], prices: [50, 130],
    blurb: 'win line back faster' },
  { id: 'line', name: 'Line', tiers: ['Twine', 'Silk Line', 'Starbraid'], prices: [45, 120],
    blurb: 'survive a harder surge' },
];
export const ROD_REACH = [835, 1060, 1250]; // furthest bobber x per rod tier
export const REEL_SPEED = [46, 64, 86]; // px of line won per second of reeling
export const LINE_FORGIVE = [1.0, 1.35, 1.8]; // tension headroom multiplier

// One day: first cast at 16:00, last light gone by midnight. Every resolved
// cast moves the clock, so spots and species rotate under the player.
export const DAY_START = 16 * 60; // minutes
export const DAY_END = 24 * 60;
export const CAST_MINUTES = [32, 46]; // clock advance per resolved cast

export function phaseAt(minutes) {
  if (minutes < 18 * 60) return 'afternoon';
  if (minutes < 20 * 60) return 'dusk';
  return 'night';
}
export const PHASE_LABEL = { afternoon: 'Afternoon', dusk: 'Dusk', night: 'Night' };

// Weather turns over through the day; moonrise is the clear night window
// when the rarest fish feed. The schedule is seeded per day.
export const WEATHERS = {
  calm: { name: 'Calm', bite: 1.0, rare: 1.0 },
  breeze: { name: 'Breeze', bite: 1.15, rare: 1.1 },
  rain: { name: 'Rain', bite: 1.3, rare: 1.35 },
  moonrise: { name: 'Moonrise', bite: 1.1, rare: 2.2 },
};

export const RARITY = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLOR = ['', '#b8c7c9', '#7fd08a', '#5fb6e8', '#c792ea', '#ffd166'];
