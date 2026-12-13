// The fish of Lantern Lake: eight invented species, each with its own water,
// hours, appetite and temper. Zones are "reeds" (shallows), "lilies" (the
// bay) and "deep" (the channel); baits are "worm", "spoon" and "glow".
// Affinities multiply the base rarity weight when a bite is rolled.

export const SPECIES = [
  {
    id: "glass-minnow", name: "Glass Minnow", rarity: 1, weight: 30,
    kg: [0.05, 0.3], cm: [7, 14], coinsPerKg: 26, fight: 0.25, stamina: 0.5,
    zones: { reeds: 1.6, lilies: 1.1, deep: 0.4 },
    hours: { dawn: 1.3, day: 1.1, dusk: 1.0, night: 0.5 },
    baits: { worm: 1.5, spoon: 0.6, glow: 0.8 },
    body: "#bcd9e8", belly: "#eef7fb", fin: "#8fb8cf", pattern: "plain",
    shape: "slim", blurb: "A silver sliver that travels in shimmering schools.",
  },
  {
    id: "copper-dace", name: "Copper Dace", rarity: 1, weight: 26,
    kg: [0.2, 0.9], cm: [14, 26], coinsPerKg: 30, fight: 0.4, stamina: 0.8,
    zones: { reeds: 1.4, lilies: 1.2, deep: 0.6 },
    hours: { dawn: 1.2, day: 1.2, dusk: 0.9, night: 0.4 },
    baits: { worm: 1.4, spoon: 0.9, glow: 0.6 },
    body: "#c97e4a", belly: "#f2d3ac", fin: "#9c5527", pattern: "scales",
    shape: "round", blurb: "Warm as a new coin, quick as a dropped one.",
  },
  {
    id: "ember-perch", name: "Ember Perch", rarity: 2, weight: 18,
    kg: [0.4, 1.6], cm: [18, 34], coinsPerKg: 42, fight: 0.6, stamina: 1.1,
    zones: { reeds: 1.1, lilies: 1.5, deep: 0.7 },
    hours: { dawn: 1.1, day: 1.0, dusk: 1.4, night: 0.6 },
    baits: { worm: 1.0, spoon: 1.5, glow: 0.9 },
    body: "#d95f33", belly: "#f7c489", fin: "#8f2f1d", pattern: "stripes",
    shape: "deep", blurb: "Striped like banked coals; strikes a spoon hard.",
  },
  {
    id: "velvet-bream", name: "Velvet Bream", rarity: 2, weight: 15,
    kg: [0.6, 2.4], cm: [24, 42], coinsPerKg: 46, fight: 0.55, stamina: 1.3,
    zones: { reeds: 0.8, lilies: 1.6, deep: 0.8 },
    hours: { dawn: 1.3, day: 0.9, dusk: 1.3, night: 0.7 },
    baits: { worm: 1.5, spoon: 0.7, glow: 1.0 },
    body: "#6d7fae", belly: "#d7ddef", fin: "#43537e", pattern: "spots",
    shape: "deep", blurb: "A slow, broad shadow under the lily pads.",
  },
  {
    id: "reed-pike", name: "Reed Pike", rarity: 3, weight: 10,
    kg: [1.2, 4.5], cm: [45, 78], coinsPerKg: 58, fight: 0.95, stamina: 1.6,
    zones: { reeds: 1.7, lilies: 1.0, deep: 0.5 },
    hours: { dawn: 1.5, day: 0.8, dusk: 1.4, night: 0.5 },
    baits: { worm: 0.6, spoon: 1.8, glow: 0.7 },
    body: "#5d7d3c", belly: "#e3e8bd", fin: "#3c5625", pattern: "spots",
    shape: "pike", blurb: "All snout and patience in the reed beds.",
  },
  {
    id: "sunspot-carp", name: "Sunspot Carp", rarity: 3, weight: 9,
    kg: [1.5, 6.0], cm: [40, 72], coinsPerKg: 54, fight: 0.85, stamina: 2.0,
    zones: { reeds: 0.7, lilies: 1.3, deep: 1.1 },
    hours: { dawn: 1.0, day: 1.3, dusk: 1.1, night: 0.6 },
    baits: { worm: 1.6, spoon: 0.5, glow: 1.1 },
    body: "#d9a441", belly: "#f6e3ae", fin: "#a8741f", pattern: "scales",
    shape: "round", blurb: "Golden, whiskered, and heavier than it looks.",
  },
  {
    id: "lantern-eel", name: "Lantern Eel", rarity: 4, weight: 5,
    kg: [0.8, 3.2], cm: [55, 95], coinsPerKg: 95, fight: 1.1, stamina: 1.9,
    zones: { reeds: 0.5, lilies: 0.9, deep: 1.6 },
    hours: { dawn: 0.5, day: 0.3, dusk: 1.6, night: 2.2 },
    baits: { worm: 0.8, spoon: 0.6, glow: 2.2 },
    body: "#2e5f63", belly: "#bfe8d8", fin: "#1d4043", pattern: "glow",
    shape: "eel", blurb: "It carries its own light into the deep channel.",
  },
  {
    id: "dusk-sturgeon", name: "Dusk Sturgeon", rarity: 5, weight: 2.5,
    kg: [4.0, 14.0], cm: [80, 140], coinsPerKg: 120, fight: 1.45, stamina: 3.0,
    zones: { reeds: 0.2, lilies: 0.6, deep: 2.0 },
    hours: { dawn: 0.8, day: 0.5, dusk: 1.8, night: 1.4 },
    baits: { worm: 1.2, spoon: 0.8, glow: 1.6 },
    body: "#4a4e69", belly: "#c9cbe0", fin: "#2e3049", pattern: "plates",
    shape: "sturgeon", blurb: "The old king of the channel. Bring strong line.",
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Roll which species takes the bait in this water, at this hour, on this bait.
// A cast that lands in the chosen zone fishes "true" and favours its locals.
export function rollSpecies(rng, zone, hourBand, bait, trueCast) {
  const entries = SPECIES.map((s) => {
    let w = s.weight;
    w *= s.zones[zone] ?? 1;
    w *= s.hours[hourBand] ?? 1;
    w *= s.baits[bait] ?? 1;
    if (trueCast && (s.zones[zone] ?? 1) > 1.2) w *= 1.35;
    return { item: s, weight: w };
  });
  return rng.weighted(entries);
}

// A caught fish: size rolled on a curve so true giants stay rare, value from
// weight with a small rarity premium, length following the weight.
export function rollCatch(rng, species) {
  const t = Math.pow(rng.next(), 1.6);
  const kg = species.kg[0] + t * (species.kg[1] - species.kg[0]);
  const cm = species.cm[0] + Math.sqrt(t) * (species.cm[1] - species.cm[0]);
  const coins = Math.max(2, Math.round(kg * species.coinsPerKg * (0.9 + species.rarity * 0.08)));
  return {
    speciesId: species.id,
    name: species.name,
    kg: Math.round(kg * 100) / 100,
    cm: Math.round(cm),
    coins,
    rarity: species.rarity,
    trophy: t > 0.82,
  };
}
