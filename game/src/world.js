// Lantern Lake itself: three fishing waters, three baits, the turning day
// and the wind. Everything the cast, the bite and the shop read from.

export const SCENE_W = 940;          // the lake picture, left of the ledger
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WATER_Y = 438;          // the surface line in scene pixels
export const PIER_Y = 404;           // deck height the angler stands on
export const ANGLER_X = 212;

// The three waters a cast can land in, left to right across the scene.
export const ZONES = [
  {
    id: "reeds", name: "Reed Shallows", x0: 330, x1: 520,
    note: "Pike lurk here at first and last light.",
    depth: "shallow",
  },
  {
    id: "lilies", name: "Lily Bay", x0: 520, x1: 720,
    note: "Perch and bream cruise the pads.",
    depth: "mid",
  },
  {
    id: "deep", name: "Deep Channel", x0: 720, x1: 918,
    note: "Eels and the old sturgeon, after dark.",
    depth: "deep",
  },
];

export function zoneAtX(x) {
  for (const z of ZONES) if (x >= z.x0 && x < z.x1) return z;
  return x < ZONES[0].x0 ? ZONES[0] : ZONES[ZONES.length - 1];
}

export const BAITS = [
  { id: "worm", name: "Garden Worm", key: "1", note: "Honest bait. Carp and bream approve." },
  { id: "spoon", name: "Copper Spoon", key: "2", note: "A flashing lure for hunters: perch, pike." },
  { id: "glow", name: "Glow Grub", key: "3", note: "Shines in deep water. Eels cannot resist." },
];

// The fishing day runs 06:00 to 20:00; each cast spends a slice of it.
export const DAY_START = 6 * 60;
export const DAY_END = 20 * 60;

export function hourBand(minutes) {
  if (minutes < 8 * 60 + 30) return "dawn";
  if (minutes < 16 * 60 + 30) return "day";
  if (minutes < 19 * 60) return "dusk";
  return "night";
}

export function clockText(minutes) {
  const m = Math.floor(minutes);
  const hh = String(Math.floor(m / 60)).padStart(2, "0");
  const mm = String(m % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

// Sky, sun and water colours for a moment of the day, as [top, horizon, water].
const SKY_STOPS = [
  { at: 6 * 60, sky: ["#3a4a7a", "#e8a06a"], water: ["#2c5a74", "#14384e"], sun: 0.04 },
  { at: 9 * 60, sky: ["#5d9ec9", "#cfe8ef"], water: ["#3d7f9e", "#1b4c66"], sun: 0.34 },
  { at: 13 * 60, sky: ["#4f97c4", "#dff2f2"], water: ["#357b9b", "#174863"], sun: 0.62 },
  { at: 17 * 60, sky: ["#5b7fb8", "#f2c184"], water: ["#336b8c", "#163d57"], sun: 0.86 },
  { at: 19 * 60, sky: ["#3c3f74", "#e2703a"], water: ["#274b6b", "#10293f"], sun: 0.99 },
  { at: 20 * 60, sky: ["#1d2447", "#7a4460"], water: ["#1a3650", "#0a1e30"], sun: 1.06 },
];

function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mixed = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${mixed[0]},${mixed[1]},${mixed[2]})`;
}

export function skyAt(minutes) {
  const stops = SKY_STOPS;
  if (minutes <= stops[0].at) return stops[0];
  for (let i = 1; i < stops.length; i++) {
    if (minutes <= stops[i].at) {
      const a = stops[i - 1], b = stops[i];
      const t = (minutes - a.at) / (b.at - a.at);
      return {
        sky: [mixHex(a.sky[0], b.sky[0], t), mixHex(a.sky[1], b.sky[1], t)],
        water: [mixHex(a.water[0], b.water[0], t), mixHex(a.water[1], b.water[1], t)],
        sun: a.sun + (b.sun - a.sun) * t,
      };
    }
  }
  return stops[stops.length - 1];
}

// Gear the shop sells. Each level is a real change to the cast or the fight,
// not a number for its own sake.
export const GEAR = [
  {
    id: "rod", name: "Rod",
    levels: ["Willow Rod", "Ash Rod", "Carbon Rod", "Lantern Rod"],
    prices: [0, 60, 140, 300],
    note: "Longer casts, wider strike moment.",
  },
  {
    id: "line", name: "Line",
    levels: ["Cotton Line", "Braided Line", "Steel Leader", "Moonwire"],
    prices: [0, 50, 120, 260],
    note: "Holds more tension before it snaps.",
  },
  {
    id: "lures", name: "Lure Box",
    levels: ["Tin of Worms", "Spoon & Worms", "Full Lure Box", "Master's Box"],
    prices: [0, 45, 110, 240],
    note: "Unlocks baits; fish find them faster.",
  },
  {
    id: "lantern", name: "Lantern",
    levels: ["No Lantern", "Pier Lantern", "Bright Lantern", "Harbour Light"],
    prices: [0, 40, 100, 220],
    note: "Night bites sooner; fish show clear.",
  },
];

export function gearLevelName(id, level) {
  const g = GEAR.find((item) => item.id === id);
  return g ? g.levels[Math.min(level, g.levels.length - 1)] : "";
}
