// Duskline — a lantern fishing day. State, input and the fishing itself:
// charge and cast into three waters, read the bobber (nibbles lie, a plunge
// tells the truth), then reel against the run while the line tension
// decides. Sell the bucket, better the gear, fill the species log.

import { draw, rodPose } from "./render.js";
import { ZONES, BAITS, GEAR, DAY_START, DAY_END, hourBand, zoneAtX, WATER_Y, ANGLER_X } from "./world.js";
import { SPECIES, speciesById, rollSpecies, rollCatch } from "./species.js";
import { LakeAudio } from "./audio.js";
import { makeRng, seedFromWord, clamp, lerp } from "./rng.js";

const params = new URLSearchParams(location.search);
const rng = makeRng(seedFromWord(params.get("seed") || "lantern-lake"));
const audio = new LakeAudio();
const canvas = document.getElementById("lake");
const ctx = canvas.getContext("2d");
document.getElementById("fallback").remove();

const state = {
  mode: "title",
  paused: false,
  time: 0,
  day: 1,
  minutes: DAY_START + 40,
  coins: 25,
  catches: 0,
  dayCatches: 0,
  dayEarned: 0,
  bucket: [],
  catchLog: [],
  log: {},
  zoneId: "lilies",
  baitId: "worm",
  gear: { rod: 0, line: 0, lures: 0, lantern: 0 },
  wind: 0,
  power: 0,
  powerDir: 1,
  castT: 0,
  bobber: { x: 560, y: WATER_Y + 10 },
  castFrom: { x: 0, y: 0 },
  castToX: 560,
  waitT: 0,
  biteAt: 0,
  nibbles: [],
  nibbleUntil: 0,
  pendingSpecies: null,
  biteLeft: 0,
  biteWindow: 0.85,
  fight: null,
  lastCatch: null,
  daySummary: null,
  message: null,
  particles: [],
  ripples: [],
  shadows: [],
  buttons: [],
  hoverId: null,
  holding: false,
  leanKey: 0,
  goal: { catches: 6, coins: 120 },
  shot: params.get("shot") || "",
  castTargetX() {
    const reach = 560 + this.gear.rod * 26;
    return clamp(300 + (this.power / 100) * reach + this.wind * 26, 322, 912);
  },
  prompt() {
    switch (this.mode) {
      case "idle": return "Hold Space to charge the cast — A/D picks the water";
      case "charging": return "Release to cast into the " + zoneName(this.zoneId);
      case "casting": return "Away it goes…";
      case "waiting": return "Watch the bobber. Nibbles lie; a plunge tells the truth.";
      case "bite": return "It plunges — strike!";
      case "fight": return "Hold to reel. Ease off in the red, lean against the run.";
      default: return "";
    }
  },
};

function zoneName(id) {
  const z = ZONES.find((zone) => zone.id === id);
  return z ? z.name : id;
}

function say(text, seconds = 2.6) {
  state.message = { text, until: state.time + seconds };
}

function splashAt(x, y, count = 22, color = "#eaf6fb") {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y,
      vx: rng.range(-95, 95),
      vy: rng.range(-210, -40),
      life: rng.range(0.35, 0.8),
      maxLife: 0.8,
      size: rng.range(1.6, 3.6),
      color,
      grav: 520,
    });
  }
  state.ripples.push({ x, y: WATER_Y + 10, r: 8, alpha: 0.85 });
  state.ripples.push({ x, y: WATER_Y + 10, r: 3, alpha: 0.7 });
}

function sparkleAt(x, y, count = 16) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: x + rng.range(-30, 30), y: y + rng.range(-16, 16),
      vx: rng.range(-24, 24), vy: rng.range(-56, -12),
      life: rng.range(0.5, 1.1), maxLife: 1.1,
      size: rng.range(1.8, 3.4), color: "#ffd98a", grav: -30,
    });
  }
}

function seedShadows() {
  state.shadows = [];
  for (let i = 0; i < 8; i++) {
    const zone = ZONES[i % ZONES.length];
    state.shadows.push({
      speciesId: SPECIES[i % SPECIES.length].id,
      x: rng.range(zone.x0 + 40, zone.x1 - 40),
      y: WATER_Y + rng.range(70, 215),
      dir: rng.chance(0.5) ? 1 : -1,
      speed: rng.range(9, 26),
      len: rng.range(46, 104),
      phase: rng.range(0, 6),
    });
  }
}

function rollWind() {
  state.wind = rng.weighted([
    { item: -2, weight: 1 }, { item: -1, weight: 3 }, { item: 0, weight: 4 },
    { item: 1, weight: 3 }, { item: 2, weight: 1 },
  ]);
}

function startDay(day) {
  state.day = day;
  state.minutes = DAY_START + 25;
  state.dayCatches = 0;
  state.dayEarned = 0;
  state.goal = { catches: 5 + day, coins: 90 + day * 30 };
  state.mode = "idle";
  rollWind();
  say(`Day ${day} on Lantern Lake. Goal: ${state.goal.catches} catches or ${state.goal.coins} coins.`, 3.6);
}

function beginCharge() {
  if (state.mode !== "idle") return;
  state.mode = "charging";
  state.power = 0;
  state.powerDir = 1;
}

function releaseCast() {
  if (state.mode !== "charging") return;
  const tip = rodPose(state).tip;
  state.castFrom = { x: tip.x + 12, y: tip.y + 26 };
  state.castToX = state.castTargetX();
  state.castT = 0;
  state.mode = "casting";
  state.minutes += 22;
  audio.castWhoosh(state.power);
}

function landCast() {
  const x = state.castToX;
  state.bobber = { x, y: WATER_Y + 10 };
  splashAt(x, WATER_Y + 8, 18);
  audio.splash(false);
  const landed = zoneAtX(x);
  const trueCast = landed.id === state.zoneId;
  state.pendingSpecies = rollSpecies(rng, landed.id, hourBand(state.minutes), state.baitId, trueCast);
  // How long until the real bite: bait, lure box, lantern and hour all tell.
  let wait = rng.range(2.4, 5.6);
  wait *= 1 - state.gear.lures * 0.1;
  const band = hourBand(state.minutes);
  if (band === "dawn" || band === "dusk") wait *= 0.78;
  if (band === "night") wait *= state.gear.lantern > 0 ? 0.85 : 1.35;
  if (trueCast) wait *= 0.85;
  state.biteAt = wait;
  state.waitT = 0;
  state.nibbles = [];
  const nibbleCount = rng.int(1, 3);
  for (let i = 0; i < nibbleCount; i++) state.nibbles.push(wait * rng.range(0.25, 0.85));
  state.nibbles.sort((a, b) => a - b);
  state.mode = "waiting";
  if (!trueCast) say(`That landed in the ${landed.name}.`, 2.2);
}

function startBite() {
  state.mode = "bite";
  state.biteWindow = 0.78 + state.gear.rod * 0.13;
  state.biteLeft = state.biteWindow;
  splashAt(state.bobber.x, WATER_Y + 6, 26);
  audio.bite();
}

function missBite(reason) {
  state.mode = "idle";
  state.pendingSpecies = null;
  rollWind();
  say(reason, 2.8);
  checkDayEnd();
}

function strike() {
  if (state.mode === "bite") {
    const species = state.pendingSpecies;
    const caught = rollCatch(rng, species);
    const dist = clamp((state.bobber.x - ANGLER_X) / 38, 3.2, 19);
    state.fight = {
      speciesId: species.id,
      catchData: caught,
      dist,
      tension: 34,
      stamina: species.stamina * (0.75 + caught.kg / Math.max(1, species.kg[1]) * 0.7),
      staminaMax: species.stamina * (0.75 + caught.kg / Math.max(1, species.kg[1]) * 0.7),
      runDir: 0,
      runT: rng.range(1.2, 2.2),
      runLeft: 0,
      lean: 0,
      strain: 0,
      fishLen: clamp(56 + caught.cm * 0.85, 64, 168),
      fishPos: { x: state.bobber.x, y: WATER_Y + 30 },
      leapT: -1,
      reelTick: 0,
    };
    state.mode = "fight";
    splashAt(state.bobber.x, WATER_Y + 8, 34);
    audio.hookSet();
    audio.splash(true);
    say(`${species.name} on the line!`, 2.4);
  } else if (state.mode === "waiting") {
    if (state.time < state.nibbleUntil) {
      missBite("Too soon — that was only a nibble. It spooked.");
    } else {
      missBite("You reel in bare hooks. Patience, angler.");
    }
  }
}

function landFish() {
  const f = state.fight;
  const caught = f.catchData;
  state.catches += 1;
  state.dayCatches += 1;
  state.bucket.push(caught);
  state.catchLog.push(caught);
  const entry = state.log[caught.speciesId] || { count: 0, best: 0 };
  entry.count += 1;
  entry.best = Math.max(entry.best, caught.kg);
  state.log[caught.speciesId] = entry;
  state.lastCatch = caught;
  state.fight = null;
  state.mode = "caught";
  splashAt(ANGLER_X + 44, WATER_Y - 6, 30);
  sparkleAt(ANGLER_X + 60, 300, 20);
  audio.catchChime(caught.rarity);
}

function snapLine() {
  const name = speciesById(state.fight.speciesId).name;
  state.fight = null;
  state.mode = "idle";
  splashAt(state.bobber.x, WATER_Y + 8, 26);
  audio.lineSnap();
  say(`The line snaps — the ${name} is gone. Stronger line, or ease off.`, 3.4);
  rollWind();
  checkDayEnd();
}

function checkDayEnd() {
  if (state.minutes < DAY_END || state.mode !== "idle") return;
  const bucketValue = state.bucket.reduce((sum, c) => sum + c.coins, 0);
  const best = state.catchLog.slice(-Math.max(1, state.dayCatches))
    .reduce((a, b) => (!a || b.kg > a.kg ? b : a), null);
  state.daySummary = {
    catches: state.dayCatches,
    earned: state.dayEarned,
    bucketValue,
    best: state.dayCatches ? best : null,
    goalMet: state.dayCatches >= state.goal.catches || state.dayEarned >= state.goal.coins,
    found: SPECIES.filter((s) => state.log[s.id] && state.log[s.id].count > 0).length,
  };
  state.mode = "dayend";
  audio.dayBell();
}

function sellBucket() {
  const value = state.bucket.reduce((sum, c) => sum + c.coins, 0);
  if (value <= 0) { audio.denied(); return; }
  state.coins += value;
  state.dayEarned += value;
  state.bucket = [];
  audio.coin();
  say(`Bucket sold for ${value} coins.`, 2.6);
}

function buyGear(id) {
  const gear = GEAR.find((g) => g.id === id);
  const level = state.gear[id];
  if (!gear || level >= gear.levels.length - 1) return;
  const price = gear.prices[level + 1];
  if (state.coins < price) { audio.denied(); return; }
  state.coins -= price;
  state.gear[id] = level + 1;
  audio.buy();
  say(`${gear.levels[level + 1]} — yours.`, 2.8);
}

function pressButton(id) {
  audio.wake();
  if (id === "start") { startDay(1); return; }
  if (id === "keep") {
    state.mode = "idle";
    rollWind();
    checkDayEnd();
    return;
  }
  if (id === "nextday") { startDay(state.day + 1); return; }
  if (id === "close") { state.mode = "idle"; checkDayEnd(); return; }
  if (id === "sell") { sellBucket(); return; }
  if (id.startsWith("buy:")) { buyGear(id.slice(4)); return; }
  if (id.startsWith("bait:")) {
    const baitId = id.slice(5);
    const index = BAITS.findIndex((b) => b.id === baitId);
    if (index <= state.gear.lures) state.baitId = baitId;
    return;
  }
  if (id.startsWith("zone:")) { state.zoneId = id.slice(5); return; }
  if (id === "open:shop" && ["idle", "title"].includes(state.mode)) state.mode = "shop";
  if (id === "open:log" && ["idle", "title"].includes(state.mode)) state.mode = "log";
  if (id === "open:help" && ["idle", "title"].includes(state.mode)) state.mode = "help";
}

function update(dt) {
  state.time += dt;
  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.grav * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const r of state.ripples) {
    r.r += 42 * dt;
    r.alpha -= 0.55 * dt;
  }
  state.ripples = state.ripples.filter((r) => r.alpha > 0);
  for (const sh of state.shadows) {
    sh.x += sh.dir * sh.speed * dt;
    sh.y += Math.sin(state.time * 0.9 + sh.phase) * 4 * dt;
    if (sh.x > 920) sh.dir = -1;
    if (sh.x < 330) sh.dir = 1;
  }
  if (state.paused) return;

  if (state.mode === "charging") {
    state.power += state.powerDir * 92 * dt;
    if (state.power >= 100) { state.power = 100; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.mode === "casting") {
    state.castT += dt / 0.68;
    const t = clamp(state.castT, 0, 1);
    state.bobber.x = lerp(state.castFrom.x, state.castToX, t);
    state.bobber.y = lerp(state.castFrom.y, WATER_Y + 10, t) - Math.sin(t * Math.PI) * 165;
    if (state.castT >= 1) landCast();
  } else if (state.mode === "waiting") {
    state.waitT += dt;
    state.bobber.y = WATER_Y + 10 + Math.sin(state.time * 2.1) * 2.6;
    while (state.nibbles.length && state.waitT >= state.nibbles[0]) {
      state.nibbles.shift();
      state.nibbleUntil = state.time + 0.4;
      state.bobber.y = WATER_Y + 16;
      state.ripples.push({ x: state.bobber.x, y: WATER_Y + 10, r: 5, alpha: 0.65 });
      audio.nibble();
    }
    if (state.time < state.nibbleUntil) state.bobber.y = WATER_Y + 17;
    if (state.waitT >= state.biteAt) startBite();
  } else if (state.mode === "bite") {
    state.biteLeft -= dt;
    state.bobber.y = WATER_Y + 24 + Math.sin(state.time * 16) * 3;
    if (state.biteLeft <= 0) missBite("It felt the hook and spat it. Gone.");
  } else if (state.mode === "fight") {
    updateFight(dt);
  }
}

function updateFight(dt) {
  const f = state.fight;
  const species = speciesById(f.speciesId);
  const reeling = state.holding;
  // The fish decides to run: sideways, hard, and readable.
  f.runT -= dt;
  if (f.runDir === 0 && f.runT <= 0 && f.stamina > 0) {
    f.runDir = rng.chance(0.5) ? -1 : 1;
    f.runLeft = rng.range(0.85, 1.45);
    splashAt(f.fishPos.x, WATER_Y + 8, 14);
  }
  if (f.runDir !== 0) {
    f.runLeft -= dt;
    if (f.runLeft <= 0) {
      f.runDir = 0;
      f.runT = rng.range(1.5, 2.8) / (0.6 + species.fight * 0.5);
    }
  }
  f.lean = state.leanKey;
  const leaningRight = f.runDir !== 0 && f.lean === -f.runDir;
  const leaningWrong = f.runDir !== 0 && f.lean === f.runDir;
  // Tension: reeling and runs load the line; easing off and leaning shed it.
  if (reeling) f.tension += (30 + species.fight * 13) * dt;
  else f.tension -= 48 * dt;
  if (f.runDir !== 0) f.tension += (leaningRight ? 3 : leaningWrong ? 26 : 15) * dt;
  f.tension = clamp(f.tension, 0, 112);
  // Distance: the reel gains line, a running or slack fish takes it back.
  const tired = f.stamina <= 0;
  if (reeling) f.dist -= (tired ? 4.4 : 2.5) * dt * clamp(1.25 - species.fight * 0.32, 0.55, 1.2);
  if (f.runDir !== 0 && !leaningRight) f.dist += 1.7 * species.fight * dt;
  if (f.tension < 14 && !tired) f.dist += 0.75 * dt;
  f.dist = clamp(f.dist, 0, 24);
  // Stamina drains fastest while tension sits in the white bracket.
  const inBracket = f.tension >= 40 && f.tension <= 85;
  if (reeling) f.stamina -= (inBracket ? 0.24 : 0.09) * dt;
  else if (f.runDir !== 0) f.stamina -= 0.05 * dt;
  f.stamina = Math.max(0, f.stamina);
  // Strain: past the line's limit, a short grace, then the snap.
  if (f.tension >= 100) {
    f.strain += dt;
    if (f.strain > 0.5 + state.gear.line * 0.28) { snapLine(); return; }
  } else {
    f.strain = Math.max(0, f.strain - dt * 1.6);
  }
  if (reeling) {
    f.reelTick -= dt;
    if (f.reelTick <= 0) {
      f.reelTick = 0.09;
      audio.reelClick(f.tension / 100);
    }
  }
  // Fish position: out along the line, leaping when it tires.
  const fishX = clamp(ANGLER_X + 66 + f.dist * 37, 320, 902);
  if (f.leapT < 0 && f.stamina < f.staminaMax * 0.45 && rng.chance(dt * 0.55)) {
    f.leapT = 0;
    splashAt(fishX, WATER_Y + 8, 20);
    audio.splash(false);
  }
  let fishY = WATER_Y + 30 + Math.sin(state.time * 3.1) * 9;
  if (f.leapT >= 0) {
    f.leapT += dt / 0.72;
    if (f.leapT >= 1) {
      f.leapT = -1;
      splashAt(fishX, WATER_Y + 8, 24);
      audio.splash(true);
    } else {
      fishY = WATER_Y + 16 - Math.sin(f.leapT * Math.PI) * 118;
    }
  }
  f.fishPos = { x: fishX, y: fishY };
  state.bobber = { x: fishX, y: WATER_Y + 10 };
  if (f.dist <= 0.35) landFish();
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

function buttonAt(x, y) {
  return state.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
}

function pressAction() {
  audio.wake();
  if (state.mode === "idle") beginCharge();
  else if (state.mode === "waiting" || state.mode === "bite") strike();
  else if (state.mode === "fight") state.holding = true;
  else if (state.mode === "caught") pressButton("keep");
  else if (state.mode === "title") pressButton("start");
  else if (state.mode === "dayend") pressButton("nextday");
}

function releaseAction() {
  if (state.mode === "charging") releaseCast();
  state.holding = false;
}

canvas.addEventListener("pointerdown", (event) => {
  const pos = canvasPos(event);
  const hit = buttonAt(pos.x, pos.y);
  if (hit) { pressButton(hit.id); return; }
  state.holding = true;
  pressAction();
});
window.addEventListener("pointerup", () => releaseAction());
canvas.addEventListener("pointermove", (event) => {
  const pos = canvasPos(event);
  const hit = buttonAt(pos.x, pos.y);
  state.hoverId = hit ? hit.id : null;
});

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === " ") {
    event.preventDefault();
    state.holding = true;
    pressAction();
  } else if (key === "a" || key === "arrowleft") {
    state.leanKey = -1;
    if (state.mode === "idle") shiftZone(-1);
  } else if (key === "d" || key === "arrowright") {
    state.leanKey = 1;
    if (state.mode === "idle") shiftZone(1);
  } else if (["1", "2", "3"].includes(key)) {
    pressButton(`bait:${BAITS[Number(key) - 1].id}`);
  } else if (key === "b") {
    if (state.mode === "idle") state.mode = "shop";
    else if (state.mode === "shop") pressButton("close");
  } else if (key === "l") {
    if (state.mode === "idle") state.mode = "log";
    else if (state.mode === "log") pressButton("close");
  } else if (key === "h") {
    if (state.mode === "idle" || state.mode === "title") state.mode = "help";
    else if (state.mode === "help") pressButton("close");
  } else if (key === "m") {
    audio.wake();
    say(audio.toggleMute() ? "Sound off." : "Sound on.", 1.6);
  } else if (key === "p") {
    state.paused = !state.paused;
  } else if (key === "enter") {
    pressAction();
  } else if (key === "escape") {
    if (["shop", "log", "help"].includes(state.mode)) pressButton("close");
  }
});
window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  if (key === " ") releaseAction();
  if ((key === "a" || key === "arrowleft") && state.leanKey === -1) state.leanKey = 0;
  if ((key === "d" || key === "arrowright") && state.leanKey === 1) state.leanKey = 0;
});

function shiftZone(dir) {
  const index = ZONES.findIndex((z) => z.id === state.zoneId);
  const next = clamp(index + dir, 0, ZONES.length - 1);
  state.zoneId = ZONES[next].id;
}

// Screenshot states (?shot=cover|cast|catch|shop): posed, seeded frames
// that show the whole game at a glance — water, line, fish, counted catch,
// log and shop. Normal play never takes this path.
function poseShot(name) {
  const logFish = [
    { speciesId: "ember-perch", name: "Ember Perch", kg: 1.24, cm: 31, coins: 57, rarity: 2 },
    { speciesId: "copper-dace", name: "Copper Dace", kg: 0.62, cm: 22, coins: 19, rarity: 1 },
    { speciesId: "velvet-bream", name: "Velvet Bream", kg: 1.86, cm: 38, coins: 89, rarity: 2 },
    { speciesId: "reed-pike", name: "Reed Pike", kg: 2.71, cm: 63, coins: 168, rarity: 3 },
    { speciesId: "glass-minnow", name: "Glass Minnow", kg: 0.18, cm: 11, coins: 5, rarity: 1 },
  ];
  state.catchLog = logFish.slice();
  state.bucket = logFish.slice(2, 5);
  for (const c of logFish) {
    const entry = state.log[c.speciesId] || { count: 0, best: 0 };
    entry.count += 1;
    entry.best = Math.max(entry.best, c.kg);
    state.log[c.speciesId] = entry;
  }
  state.gear = { rod: 2, line: 2, lures: 2, lantern: 2 };
  state.time = 42.5;
  if (name === "cover") {
    state.mode = "fight";
    state.minutes = 18 * 60 + 42;
    state.day = 2;
    state.coins = 186;
    state.catches = 7;
    state.dayCatches = 5;
    state.dayEarned = 96;
    state.zoneId = "deep";
    state.baitId = "glow";
    state.wind = -1;
    const eel = speciesById("lantern-eel");
    state.fight = {
      speciesId: eel.id,
      catchData: { speciesId: eel.id, name: eel.name, kg: 2.34, cm: 84, coins: 238, rarity: 4, trophy: true },
      dist: 6.4, tension: 68, stamina: 0.85, staminaMax: 1.9,
      runDir: -1, runLeft: 1, runT: 2, lean: 1, strain: 0,
      fishLen: 128, fishPos: { x: 618, y: WATER_Y - 74 }, leapT: 0.5, reelTick: 0,
    };
    state.bobber = { x: 618, y: WATER_Y + 10 };
    say("Lantern Eel on the line!", 99);
    splashAt(618, WATER_Y + 8, 30);
    sparkleAt(618, WATER_Y - 70, 12);
  } else if (name === "cast") {
    state.mode = "charging";
    state.minutes = 7 * 60 + 20;
    state.coins = 64;
    state.catches = 2;
    state.dayCatches = 2;
    state.power = 74;
    state.zoneId = "lilies";
    state.baitId = "spoon";
    state.wind = 1;
    state.catchLog = logFish.slice(0, 2);
    state.bucket = logFish.slice(0, 2);
  } else if (name === "catch") {
    state.mode = "caught";
    state.minutes = 17 * 60 + 55;
    state.day = 2;
    state.coins = 172;
    state.catches = 8;
    state.dayCatches = 6;
    state.dayEarned = 132;
    state.zoneId = "lilies";
    state.baitId = "worm";
    state.lastCatch = { speciesId: "sunspot-carp", name: "Sunspot Carp", kg: 4.82, cm: 66, coins: 281, rarity: 3, trophy: true };
    state.catchLog = logFish.concat([state.lastCatch]);
    const entry = state.log["sunspot-carp"] || { count: 0, best: 0 };
    entry.count += 1;
    entry.best = 4.82;
    state.log["sunspot-carp"] = entry;
  } else if (name === "shop") {
    state.mode = "shop";
    state.minutes = 19 * 60 + 10;
    state.day = 3;
    state.coins = 214;
    state.catches = 11;
    state.dayCatches = 4;
    state.dayEarned = 148;
    state.gear = { rod: 1, line: 2, lures: 1, lantern: 1 };
    state.baitId = "spoon";
  } else if (name === "log") {
    state.mode = "log";
    state.minutes = 12 * 60 + 30;
    state.catches = 9;
    state.coins = 158;
  }
}

seedShadows();
rollWind();
window.__duskline = state; // handy for play-testing in the console
if (state.shot) poseShot(state.shot);

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!state.shot) update(dt);
  draw(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
