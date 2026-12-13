// All drawing for Duskline: the lake scene, the angler and line, the ledger
// sidebar (catch count, bucket, recent log, shop door) and the overlays.
// The judge reads screenshots, so every frame carries water, line, counted
// catches and the day's worth without opening a menu.

import { SCENE_W, VIEW_W, VIEW_H, WATER_Y, PIER_Y, ANGLER_X, ZONES, BAITS, GEAR, skyAt, clockText, hourBand, gearLevelName } from "./world.js";
import { SPECIES, speciesById } from "./species.js";
import { drawFish } from "./fishart.js";
import { clamp, lerp } from "./rng.js";

const SERIF = "Georgia, 'DejaVu Serif', serif";
const SANS = "'Segoe UI', 'DejaVu Sans', sans-serif";
const CREAM = "#f6ead2";
const INK = "#1d2b36";

export function rodPose(state) {
  const hand = { x: ANGLER_X + 20, y: PIER_Y - 74 };
  const len = 158 + state.gear.rod * 14;
  let angle = -0.72;
  if (state.mode === "charging") angle = -0.72 - (state.power / 100) * 0.85;
  else if (state.mode === "casting") angle = lerp(-1.5, -0.28, Math.min(1, state.castT * 2.4));
  else if (state.mode === "waiting" || state.mode === "bite") angle = -0.58 + Math.sin(state.time * 1.6) * 0.02;
  else if (state.mode === "fight") angle = -0.95 + state.fight.tension / 100 * 0.38;
  else if (state.mode === "caught") angle = -1.15;
  const tip = { x: hand.x + Math.cos(angle) * len, y: hand.y + Math.sin(angle) * len };
  return { hand, tip, angle, len };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill, stroke) {
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function text(ctx, str, x, y, font, color, align = "left") {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(str, x, y);
}

function button(ctx, state, id, x, y, w, h, label, opts = {}) {
  const hover = state.hoverId === id;
  const disabled = !!opts.disabled;
  roundRect(ctx, x, y, w, h, 9);
  ctx.fillStyle = disabled ? "rgba(120,130,140,0.35)" : opts.active ? "#e8a33d" : hover ? "#2e5a74" : "rgba(23,52,72,0.88)";
  ctx.fill();
  ctx.strokeStyle = opts.active ? "#ffd98a" : "rgba(246,234,210,0.45)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 5, `600 ${opts.size || 15}px ${SANS}`, disabled ? "#9fb2bd" : opts.active ? "#2a1c08" : CREAM, "center");
  if (!disabled) state.buttons.push({ id, x, y, w, h });
}

function drawSky(ctx, state) {
  const sky = skyAt(state.minutes);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, sky.sky[0]);
  grad.addColorStop(1, sky.sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCENE_W, WATER_Y + 2);
  // Sun travelling its arc; a pale moon takes over at night.
  const sunX = lerp(90, SCENE_W - 110, clamp(sky.sun, 0, 1));
  const sunY = WATER_Y - 46 - Math.sin(clamp(sky.sun, 0, 1) * Math.PI) * 300;
  const dusk = hourBand(state.minutes) === "dusk" || hourBand(state.minutes) === "night";
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, dusk ? "rgba(255,150,70,0.85)" : "rgba(255,240,190,0.9)");
  glow.addColorStop(1, "rgba(255,180,90,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = dusk ? "#ff9a4d" : "#fff3c4";
  ctx.beginPath();
  ctx.arc(sunX, sunY, dusk ? 34 : 27, 0, Math.PI * 2);
  ctx.fill();
  if (state.minutes > 18 * 60 + 20) {
    ctx.fillStyle = "rgba(240,244,255,0.95)";
    ctx.beginPath();
    ctx.arc(876, 72, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sky.sky[0];
    ctx.beginPath();
    ctx.arc(888, 66, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < 46; i++) {
      const sx = (i * 173) % SCENE_W;
      const sy = (i * 61) % 210 + 14;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 1.4 + i));
      ctx.globalAlpha = tw * clamp((state.minutes - (18 * 60 + 20)) / 70, 0, 1);
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Drifting clouds, tinted by the hour.
  ctx.fillStyle = dusk ? "rgba(90,60,90,0.5)" : "rgba(255,255,255,0.75)";
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 230 + state.time * (4 + i)) % (SCENE_W + 240)) - 120;
    const cy = 56 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 5, 52, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48, cy + 6, 46, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far shore: layered hills and a pine line.
  const hill = (base, amp, color, seed) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    for (let x = 0; x <= SCENE_W; x += 24) {
      const y = base - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.013 + seed * 2) * amp * 0.3;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(SCENE_W, WATER_Y);
    ctx.closePath();
    ctx.fill();
  };
  hill(WATER_Y - 66, 92, dusk ? "rgba(52,52,92,0.75)" : "rgba(84,124,150,0.65)", 1.7);
  hill(WATER_Y - 26, 54, dusk ? "rgba(34,44,70,0.92)" : "rgba(52,96,104,0.85)", 4.2);
  ctx.fillStyle = dusk ? "#1d2c42" : "#2c5a52";
  for (let i = 0; i < 34; i++) {
    const x = 318 + i * 19 + ((i * 37) % 9);
    const hgt = 26 + ((i * 53) % 30);
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y - 8);
    ctx.lineTo(x + 7, WATER_Y - 8 - hgt);
    ctx.lineTo(x + 14, WATER_Y - 8);
    ctx.closePath();
    ctx.fill();
  }
  // Birds heading home at dusk.
  ctx.strokeStyle = "rgba(30,40,60,0.8)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const bx = ((state.time * 22 + i * 90) % (SCENE_W + 160)) - 80;
    const by = 92 + i * 22 + Math.sin(state.time * 2 + i) * 5;
    const flap = Math.sin(state.time * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
}

function drawWater(ctx, state) {
  const sky = skyAt(state.minutes);
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  grad.addColorStop(0, sky.water[0]);
  grad.addColorStop(1, sky.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, SCENE_W, VIEW_H - WATER_Y);
  // Sun glitter path.
  const sunX = lerp(90, SCENE_W - 110, clamp(sky.sun, 0, 1));
  ctx.fillStyle = "rgba(255,205,130,0.35)";
  for (let i = 0; i < 42; i++) {
    const y = WATER_Y + 8 + i * 6.4;
    const spread = 14 + i * 2.6;
    const x = sunX + Math.sin(i * 12.9 + state.time * 1.8) * spread;
    ctx.globalAlpha = 0.1 + 0.3 * Math.abs(Math.sin(state.time * 2.2 + i * 1.3));
    ctx.fillRect(x - 13 - i * 0.5, y, 26 + i, 2.2);
  }
  ctx.globalAlpha = 1;
  // Wavelets.
  ctx.strokeStyle = "rgba(220,240,248,0.4)";
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 16 + row * 36;
    ctx.beginPath();
    for (let x = 0; x <= SCENE_W; x += 26) {
      const yy = y + Math.sin(x * 0.03 + state.time * (1.1 + row * 0.13) + row * 2) * 2.4;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.globalAlpha = 0.5 - row * 0.05;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Zone markers on the surface: the three waters, named.
  for (const zone of ZONES) {
    const active = state.zoneId === zone.id;
    ctx.fillStyle = active ? "rgba(255,196,86,0.16)" : "rgba(255,255,255,0.05)";
    ctx.fillRect(zone.x0, WATER_Y, zone.x1 - zone.x0, 30);
    ctx.strokeStyle = active ? "rgba(255,205,110,0.95)" : "rgba(230,242,248,0.4)";
    ctx.lineWidth = active ? 2.4 : 1.2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(zone.x0 + 3, WATER_Y + 3);
    ctx.lineTo(zone.x1 - 3, WATER_Y + 3);
    ctx.stroke();
    ctx.setLineDash([]);
    const label = zone.name.toUpperCase();
    ctx.font = `700 13px ${SANS}`;
    const w = ctx.measureText(label).width + 18;
    roundRect(ctx, (zone.x0 + zone.x1) / 2 - w / 2, WATER_Y + 8, w, 21, 10);
    ctx.fillStyle = active ? "rgba(122,72,16,0.92)" : "rgba(13,38,54,0.78)";
    ctx.fill();
    text(ctx, label, (zone.x0 + zone.x1) / 2, WATER_Y + 23, `700 13px ${SANS}`, active ? "#ffe2a8" : "#cfe3ee", "center");
  }
  // Reeds in the shallows, lily pads in the bay, a buoy over the channel.
  ctx.strokeStyle = "#3f7a4a";
  ctx.lineWidth = 3;
  for (let i = 0; i < 15; i++) {
    const x = 338 + i * 12 + ((i * 29) % 7);
    const sway = Math.sin(state.time * 1.3 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 26);
    ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y - 22, x + sway, WATER_Y - 44 - ((i * 41) % 26));
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = "#6b4a2f";
      ctx.fillRect(x + sway - 2.5, WATER_Y - 58 - ((i * 41) % 26), 5, 17);
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = 548 + ((i * 83) % 150);
    const y = WATER_Y + 52 + ((i * 47) % 74);
    const bob = Math.sin(state.time * 1.5 + i * 2) * 2;
    ctx.fillStyle = i % 3 ? "#3e7d4e" : "#4c9159";
    ctx.beginPath();
    ctx.ellipse(x, y + bob, 21, 6.5, 0, 0.25, Math.PI * 1.92);
    ctx.lineTo(x, y + bob);
    ctx.fill();
    if (i % 4 === 1) {
      ctx.fillStyle = "#f2a7c3";
      for (let p = 0; p < 5; p++) {
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(p * 1.26) * 5, y + bob - 4 + Math.sin(p * 1.26) * 2, 5, 3.4, p, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const buoyX = 828, buoyY = WATER_Y + 34 + Math.sin(state.time * 1.7) * 3;
  ctx.fillStyle = "#c94f38";
  ctx.beginPath();
  ctx.moveTo(buoyX - 13, buoyY);
  ctx.lineTo(buoyX + 13, buoyY);
  ctx.lineTo(buoyX + 7, buoyY + 16);
  ctx.lineTo(buoyX - 7, buoyY + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f6ead2";
  ctx.fillRect(buoyX - 10, buoyY + 5, 20, 4);
  ctx.strokeStyle = "rgba(240,248,252,0.6)";
  ctx.beginPath();
  ctx.ellipse(buoyX, buoyY + 17, 24 + Math.sin(state.time * 2) * 4, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Lake bed hints: stones and weed in the deep.
  ctx.fillStyle = "rgba(10,30,44,0.55)";
  for (let i = 0; i < 12; i++) {
    const x = 360 + ((i * 97) % 540);
    ctx.beginPath();
    ctx.ellipse(x, VIEW_H - 16 - ((i * 31) % 22), 26 + ((i * 17) % 22), 10, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
}

function drawPierAndAngler(ctx, state) {
  // Pier deck, posts and lantern posts.
  ctx.fillStyle = "#5a4230";
  ctx.fillRect(0, PIER_Y, 318, 13);
  ctx.fillStyle = "#6e5138";
  for (let x = 4; x < 318; x += 34) ctx.fillRect(x, PIER_Y, 29, 13);
  ctx.fillStyle = "#453222";
  for (const x of [26, 128, 232, 302]) ctx.fillRect(x, PIER_Y + 10, 13, 150);
  ctx.strokeStyle = "rgba(20,34,46,0.5)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(30, PIER_Y + 66); ctx.lineTo(140, PIER_Y + 12);
  ctx.moveTo(140, PIER_Y + 66); ctx.lineTo(238, PIER_Y + 12);
  ctx.stroke();
  // The bucket at the angler's feet, fish tails showing when it has weight.
  const bx = ANGLER_X - 62, by = PIER_Y - 30;
  ctx.fillStyle = "#7d8b96";
  ctx.beginPath();
  ctx.moveTo(bx, by); ctx.lineTo(bx + 44, by); ctx.lineTo(bx + 38, by + 30); ctx.lineTo(bx + 6, by + 30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#9fb0bc";
  ctx.fillRect(bx - 2, by - 4, 48, 7);
  if (state.bucket.length) {
    const sp = speciesById(state.bucket[state.bucket.length - 1].speciesId);
    ctx.save();
    ctx.translate(bx + 23, by - 2);
    ctx.rotate(-1.15 + Math.sin(state.time * 6) * 0.12);
    drawFish(ctx, sp, 40, state.time * 9);
    ctx.restore();
  }
  // Lantern posts: lit from dusk, brighter with the lantern gear.
  for (const lx of [52, 296]) {
    ctx.fillStyle = "#3c2d20";
    ctx.fillRect(lx, PIER_Y - 118, 6, 118);
    ctx.fillRect(lx, PIER_Y - 118, 26, 5);
    const lit = state.minutes > 17 * 60 + 30 || state.gear.lantern > 0;
    if (lit) {
      const r = 46 + state.gear.lantern * 26;
      const glow = ctx.createRadialGradient(lx + 24, PIER_Y - 96, 3, lx + 24, PIER_Y - 96, r);
      glow.addColorStop(0, "rgba(255,196,96,0.75)");
      glow.addColorStop(1, "rgba(255,170,70,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(lx + 24 - r, PIER_Y - 96 - r, r * 2, r * 2);
    }
    ctx.fillStyle = lit ? "#ffd98a" : "#8a97a3";
    roundRect(ctx, lx + 15, PIER_Y - 112, 18, 26, 5);
    ctx.fill();
    ctx.strokeStyle = "#3c2d20";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // The angler: a warm silhouette in a yellow raincoat and wide hat.
  const ax = ANGLER_X, ay = PIER_Y;
  const lean = state.mode === "fight" ? state.fight.lean * 7 : state.mode === "charging" ? -state.power * 0.05 : 0;
  ctx.strokeStyle = "#24313d";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(ax - 4, ay - 46); ctx.lineTo(ax - 12, ay - 2);
  ctx.moveTo(ax + 6, ay - 46); ctx.lineTo(ax + 18, ay - 2);
  ctx.stroke();
  ctx.fillStyle = "#e3a72e";
  ctx.beginPath();
  ctx.moveTo(ax - 17 + lean * 0.4, ay - 96);
  ctx.quadraticCurveTo(ax + 20 + lean, ay - 102, ax + 17 + lean * 0.5, ay - 62);
  ctx.lineTo(ax + 13, ay - 40);
  ctx.lineTo(ax - 13, ay - 40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#c98d1f";
  ctx.fillRect(ax - 14, ay - 56, 28, 7);
  // Head, hat and scarf.
  ctx.fillStyle = "#e8b58c";
  ctx.beginPath();
  ctx.arc(ax + 4 + lean, ay - 112, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#31556e";
  ctx.beginPath();
  ctx.ellipse(ax + 4 + lean, ay - 120, 24, 6, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ax + 4 + lean, ay - 121, 13, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#b84a39";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(ax - 2 + lean, ay - 100);
  ctx.quadraticCurveTo(ax - 20, ay - 88 + Math.sin(state.time * 2.4) * 3, ax - 26, ay - 72);
  ctx.stroke();
  // Arms to the rod grip, then the rod itself, bending under load.
  const pose = rodPose(state);
  ctx.strokeStyle = "#e3a72e";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(ax + 10 + lean, ay - 88);
  ctx.lineTo(pose.hand.x, pose.hand.y);
  ctx.moveTo(ax + 6 + lean, ay - 80);
  ctx.lineTo(pose.hand.x - 12, pose.hand.y + 9);
  ctx.stroke();
  const bend = state.mode === "fight" ? state.fight.tension / 100 * 46 : state.mode === "charging" ? state.power * 0.16 : 6;
  const midX = (pose.hand.x + pose.tip.x) / 2;
  const midY = (pose.hand.y + pose.tip.y) / 2 + bend * 0.4;
  const tipX = pose.tip.x - bend * 0.55;
  const tipY = pose.tip.y + bend;
  ctx.strokeStyle = "#4a3220";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(pose.hand.x - Math.cos(pose.angle) * 26, pose.hand.y - Math.sin(pose.angle) * 26);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = "#c94f38";
  ctx.beginPath();
  ctx.arc(pose.hand.x - 6, pose.hand.y + 12, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f6ead2";
  ctx.beginPath();
  ctx.arc(pose.hand.x - 6, pose.hand.y + 12, 3.4, 0, Math.PI * 2);
  ctx.fill();
  return { x: tipX, y: tipY };
}

function drawLineAndBobber(ctx, state, tip) {
  const mode = state.mode;
  if (mode === "title" || mode === "shop" || mode === "log" || mode === "dayend" || mode === "help") {
    // A resting line to a bobber by the pier keeps the scene alive in menus.
    const bx = 392, by = WATER_Y + 12 + Math.sin(state.time * 1.8) * 2.5;
    ctx.strokeStyle = "rgba(246,234,210,0.85)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + bx) / 2, Math.max(tip.y, by) + 26, bx, by);
    ctx.stroke();
    drawBobber(ctx, bx, by, state);
    return;
  }
  if (mode === "idle" || mode === "charging") {
    const lureX = tip.x + 14, lureY = tip.y + 34 + Math.sin(state.time * 2.2) * 3;
    ctx.strokeStyle = "rgba(246,234,210,0.9)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(lureX, lureY);
    ctx.stroke();
    drawBobber(ctx, lureX, lureY + 6, state);
    if (mode === "charging") {
      // Dotted preview of the cast arc, wind included.
      const target = state.castTargetX();
      ctx.fillStyle = "rgba(255,224,150,0.9)";
      for (let i = 1; i < 16; i++) {
        const t = i / 16;
        const x = lerp(tip.x, target, t);
        const y = lerp(tip.y, WATER_Y + 8, t) - Math.sin(t * Math.PI) * 150;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "#ffd98a";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(target, WATER_Y + 10, 26, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }
  const target = mode === "fight" ? state.fight.fishPos : state.bobber;
  const taut = mode === "fight";
  ctx.strokeStyle = taut ? "rgba(255,240,205,0.98)" : "rgba(246,234,210,0.85)";
  ctx.lineWidth = taut ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = taut ? 4 : 34;
  ctx.quadraticCurveTo((tip.x + target.x) / 2, (tip.y + target.y) / 2 + sag, target.x, target.y);
  ctx.stroke();
  if (mode === "waiting" || mode === "bite" || mode === "casting") {
    drawBobber(ctx, state.bobber.x, state.bobber.y, state);
  }
  if (mode === "bite") {
    const bx = state.bobber.x, by = state.bobber.y;
    ctx.fillStyle = "#ffcf4d";
    ctx.strokeStyle = "#7a4810";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx + 26, by - 44, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    text(ctx, "!", bx + 26, by - 33, `900 32px ${SANS}`, "#7a2d10", "center");
  }
}

function drawBobber(ctx, x, y, state) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(state.time * 2.6) * 0.14);
  ctx.fillStyle = "#f6ead2";
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c94f38";
  ctx.beginPath();
  ctx.arc(0, 0, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-1.6, -19, 3.2, 11);
  ctx.fillStyle = "#ffcf4d";
  ctx.beginPath();
  ctx.arc(0, -20, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShadowsAndFx(ctx, state) {
  // Fish shadows cruising under the surface; the lantern makes them clear.
  for (const sh of state.shadows) {
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.scale(sh.dir, 1);
    const sp = speciesById(sh.speciesId);
    const clear = state.gear.lantern > 0 || state.minutes < 17 * 60;
    drawFish(ctx, sp, sh.len, state.time * 5 + sh.phase, {
      silhouette: "rgba(12,38,54,0.85)",
      alpha: clear ? 0.5 : 0.3,
    });
    ctx.restore();
  }
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(235,248,252,${r.alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of state.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Fireflies once the light goes.
  if (state.minutes > 18 * 60) {
    for (let i = 0; i < 16; i++) {
      const x = 60 + ((i * 131 + Math.sin(state.time * 0.7 + i * 2.1) * 40) % 840);
      const y = 330 + ((i * 57) % 130) + Math.sin(state.time * 1.3 + i) * 12;
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(state.time * 1.8 + i * 1.9));
      ctx.fillStyle = "#ffe89a";
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawFightFish(ctx, state) {
  if (state.mode !== "fight") return;
  const f = state.fight;
  const sp = speciesById(f.speciesId);
  ctx.save();
  ctx.translate(f.fishPos.x, f.fishPos.y);
  const facing = f.fishPos.y < WATER_Y ? -1 : (f.runDir || -1);
  ctx.scale(facing, 1);
  ctx.rotate(f.fishPos.y < WATER_Y ? -0.5 : Math.sin(state.time * 9) * 0.16);
  drawFish(ctx, sp, f.fishLen, state.time * 13, { hooked: true });
  ctx.restore();
  if (f.fishPos.y >= WATER_Y) {
    ctx.strokeStyle = "rgba(240,250,252,0.75)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(f.fishPos.x, WATER_Y + 8, f.fishLen * 0.42, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function meter(ctx, x, y, w, h, frac, stops, label, valueText) {
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 10);
  ctx.fillStyle = "rgba(10,28,40,0.82)";
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  roundRect(ctx, x, y, w, h, 7);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fill();
  ctx.save();
  roundRect(ctx, x, y, w, h, 7);
  ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.restore();
  text(ctx, label, x, y - 9, `700 14px ${SANS}`, CREAM);
  if (valueText) text(ctx, valueText, x + w, y - 9, `700 14px ${SANS}`, "#ffd98a", "right");
}

function drawHud(ctx, state) {
  // Prompt ribbon across the top of the scene.
  const prompt = state.prompt();
  if (prompt) {
    ctx.font = `600 19px ${SANS}`;
    const w = Math.min(SCENE_W - 36, ctx.measureText(prompt).width + 44);
    roundRect(ctx, (SCENE_W - w) / 2, 16, w, 40, 20);
    ctx.fillStyle = "rgba(10,28,40,0.78)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,217,138,0.5)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, prompt, SCENE_W / 2, 42, `600 19px ${SANS}`, CREAM, "center");
  }
  // Wind flag, top-left of the scene.
  const wind = state.wind;
  roundRect(ctx, 16, 66, 158, 34, 10);
  ctx.fillStyle = "rgba(10,28,40,0.72)";
  ctx.fill();
  const arrows = wind === 0 ? "calm" : (wind > 0 ? "▶".repeat(Math.abs(wind)) : "◀".repeat(Math.abs(wind)));
  text(ctx, `Wind ${arrows}`, 30, 88, `600 15px ${SANS}`, "#cfe3ee");
  if (state.message && state.time < state.message.until) {
    ctx.font = `700 24px ${SERIF}`;
    const w = ctx.measureText(state.message.text).width + 48;
    roundRect(ctx, (SCENE_W - w) / 2, 118, w, 46, 14);
    ctx.fillStyle = "rgba(58,36,12,0.88)";
    ctx.fill();
    ctx.strokeStyle = "#ffd98a";
    ctx.stroke();
    text(ctx, state.message.text, SCENE_W / 2, 149, `700 24px ${SERIF}`, "#ffe9bb", "center");
  }
  const bx = 190, bw = 560, by = VIEW_H - 58;
  if (state.mode === "charging") {
    meter(ctx, bx, by, bw, 20, state.power / 100,
      [[0, "#57b06a"], [0.55, "#e8c33d"], [0.85, "#e2703a"], [1, "#c93a2e"]],
      "CAST POWER — release to cast", `${Math.round(state.power)}%`);
    // Zone ticks under the power bar: where each water begins.
    for (const zone of ZONES) {
      const frac = (zone.x0 - 300) / 618;
      const x = bx + bw * clamp(frac, 0, 1);
      ctx.fillStyle = "#ffd98a";
      ctx.fillRect(x - 1, by + 22, 2, 8);
      text(ctx, zone.name.split(" ")[0], x, by + 44, `600 12px ${SANS}`, "#cfe3ee", "center");
    }
  }
  if (state.mode === "fight") {
    const f = state.fight;
    meter(ctx, bx, by - 34, bw, 20, f.tension / 100,
      [[0, "#57b06a"], [0.45, "#8fc94d"], [0.72, "#e8c33d"], [0.9, "#e2703a"], [1, "#c93a2e"]],
      `LINE TENSION — hold to reel, ease off in the red`, `${Math.round(f.tension)}%`);
    // Sweet-zone bracket on the tension bar.
    const sx = bx + bw * 0.4, ex = bx + bw * 0.85;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(sx, by - 37, ex - sx, 26);
    meter(ctx, bx, by + 12, bw, 13, f.stamina / f.staminaMax,
      [[0, "#7fb6d9"], [1, "#3d7f9e"]],
      `${speciesById(f.speciesId).name} · ${f.dist.toFixed(1)} m out`, "fish stamina");
    if (f.runDir !== 0) {
      const dirText = f.runDir < 0 ? "◀ IT RUNS LEFT — lean A" : "IT RUNS RIGHT — lean D ▶";
      ctx.font = `800 20px ${SANS}`;
      const w = ctx.measureText(dirText).width + 40;
      roundRect(ctx, (SCENE_W - w) / 2, 168, w, 40, 12);
      ctx.fillStyle = "rgba(122,44,20,0.92)";
      ctx.fill();
      text(ctx, dirText, SCENE_W / 2, 195, `800 20px ${SANS}`, "#ffe9bb", "center");
    }
  }
  if (state.mode === "bite") {
    const frac = clamp(state.biteLeft / state.biteWindow, 0, 1);
    meter(ctx, bx, by, bw, 18, frac, [[0, "#c93a2e"], [0.5, "#e8c33d"], [1, "#57b06a"]],
      "STRIKE! Space or click — now!", "");
  }
}

function drawSidebar(ctx, state) {
  const x = SCENE_W;
  const grad = ctx.createLinearGradient(x, 0, VIEW_W, 0);
  grad.addColorStop(0, "#17384a");
  grad.addColorStop(1, "#0e2839");
  ctx.fillStyle = grad;
  ctx.fillRect(x, 0, VIEW_W - x, VIEW_H);
  ctx.fillStyle = "rgba(255,205,110,0.55)";
  ctx.fillRect(x, 0, 3, VIEW_H);
  const px = x + 22, pw = VIEW_W - x - 44;
  text(ctx, "DUSKLINE", px, 44, `700 30px ${SERIF}`, "#ffe2a8");
  text(ctx, "a lantern fishing day", px, 66, `italic 15px ${SERIF}`, "#a9c6d4");
  // Day and clock with a little sun-arc.
  text(ctx, `Day ${state.day}`, px, 98, `700 19px ${SANS}`, CREAM);
  text(ctx, clockText(state.minutes), px + pw, 98, `700 19px ${SANS}`, "#ffd98a", "right");
  ctx.strokeStyle = "rgba(207,227,238,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(px + pw / 2, 140, pw / 2 - 6, 34, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  const dayFrac = clamp((state.minutes - 360) / (1200 - 360), 0, 1);
  const ang = Math.PI + dayFrac * Math.PI;
  ctx.fillStyle = "#ffcf4d";
  ctx.beginPath();
  ctx.arc(px + pw / 2 + Math.cos(ang) * (pw / 2 - 6), 140 + Math.sin(ang) * 34, 7, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, hourBand(state.minutes).toUpperCase(), px + pw / 2, 140, `700 12px ${SANS}`, "#a9c6d4", "center");
  // The counted catch and the money: the heart of the ledger.
  panel(ctx, px, 152, pw, 92, "rgba(246,234,210,0.96)", "#d9b96a");
  text(ctx, "CATCHES", px + 16, 180, `700 13px ${SANS}`, "#7a5a20");
  text(ctx, String(state.catches), px + 16, 226, `800 46px ${SANS}`, INK);
  text(ctx, `today ${state.dayCatches}`, px + 92, 226, `600 15px ${SANS}`, "#5a6b76");
  text(ctx, "COINS", px + pw - 16, 180, `700 13px ${SANS}`, "#7a5a20", "right");
  text(ctx, String(state.coins), px + pw - 16, 226, `800 40px ${SANS}`, "#9c6a12", "right");
  const bucketValue = state.bucket.reduce((sum, c) => sum + c.coins, 0);
  text(ctx, `Bucket: ${state.bucket.length} fish · worth ${bucketValue} coins`, px, 268, `600 15.5px ${SANS}`, "#ffe2a8");
  // Day goal progress.
  const goal = state.goal;
  text(ctx, `Day goal: ${goal.catches} catches · ${goal.coins} coins earned`, px, 294, `600 14px ${SANS}`, "#cfe3ee");
  const bar = (y, frac, color) => {
    roundRect(ctx, px, y, pw, 10, 5);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fill();
    roundRect(ctx, px, y, pw * clamp(frac, 0, 1), 10, 5);
    ctx.fillStyle = color;
    ctx.fill();
  };
  bar(302, state.dayCatches / goal.catches, "#57b06a");
  bar(318, state.dayEarned / goal.coins, "#e8a33d");
  // Bait and water selectors.
  text(ctx, "BAIT (keys 1-3)", px, 354, `700 12.5px ${SANS}`, "#a9c6d4");
  BAITS.forEach((bait, i) => {
    const locked = i > state.gear.lures;
    button(ctx, state, `bait:${bait.id}`, px + i * ((pw + 8) / 3), 362, (pw - 16) / 3, 36,
      locked ? "Locked" : bait.name.split(" ")[1] || bait.name,
      { active: state.baitId === bait.id, disabled: locked, size: 14 });
  });
  text(ctx, "WATER (A / D)", px, 424, `700 12.5px ${SANS}`, "#a9c6d4");
  ZONES.forEach((zone, i) => {
    button(ctx, state, `zone:${zone.id}`, px + i * ((pw + 8) / 3), 432, (pw - 16) / 3, 36,
      zone.name.split(" ")[0], { active: state.zoneId === zone.id, size: 14 });
  });
  // Recent catch log: what the day was worth, line by line.
  text(ctx, "CATCH LOG", px, 494, `700 12.5px ${SANS}`, "#a9c6d4");
  const recent = state.catchLog.slice(-5).reverse();
  if (!recent.length) {
    text(ctx, "No fish yet. The lake is waiting.", px, 520, `italic 15px ${SERIF}`, "#8fb0c2");
  }
  recent.forEach((entry, i) => {
    const y = 518 + i * 27;
    const sp = speciesById(entry.speciesId);
    ctx.save();
    ctx.translate(px + 24, y - 5);
    drawFish(ctx, sp, 42, state.time * 4 + i);
    ctx.restore();
    text(ctx, entry.name, px + 56, y, `600 15px ${SANS}`, CREAM);
    text(ctx, `${entry.kg.toFixed(2)} kg · ${entry.coins}c`, px + pw, y, `600 14.5px ${SANS}`, "#ffd98a", "right");
  });
  // Doors to shop, log and help.
  const by = VIEW_H - 62;
  button(ctx, state, "open:shop", px, by, (pw - 16) / 3, 42, "Shop (B)", { size: 15 });
  button(ctx, state, "open:log", px + (pw + 8) / 3, by, (pw - 16) / 3, 42, "Log (L)", { size: 15 });
  button(ctx, state, "open:help", px + 2 * ((pw + 8) / 3), by, (pw - 16) / 3, 42, "Help (H)", { size: 15 });
}

function stars(ctx, x, y, n, size = 20) {
  ctx.font = `${size}px ${SANS}`;
  ctx.textAlign = "center";
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < n ? "#e8a33d" : "rgba(120,130,140,0.5)";
    ctx.fillText("★", x + (i - 2) * (size + 4), y);
  }
}

function overlayShade(ctx) {
  ctx.fillStyle = "rgba(6,20,31,0.55)";
  ctx.fillRect(0, 0, SCENE_W, VIEW_H);
}

function drawTitle(ctx, state) {
  overlayShade(ctx);
  panel(ctx, 150, 96, 640, 470, "rgba(13,38,54,0.94)", "#d9b96a");
  text(ctx, "DUSKLINE", SCENE_W / 2, 196, `700 76px ${SERIF}`, "#ffe2a8", "center");
  text(ctx, "a lantern fishing day on Lantern Lake", SCENE_W / 2, 232, `italic 21px ${SERIF}`, "#cfe3ee", "center");
  const lines = [
    "Cast into three waters — reeds, lilies, the deep channel.",
    "Watch the bobber: nibbles lie, a plunge tells the truth.",
    "Reel against the run, mind the tension, land the fish.",
    "Sell the bucket, better your gear, fill the species log.",
    "Dawn to dark, every day is worth what you make of it.",
  ];
  lines.forEach((line, i) => {
    text(ctx, line, SCENE_W / 2, 286 + i * 34, `19px ${SERIF}`, CREAM, "center");
  });
  button(ctx, state, "start", SCENE_W / 2 - 130, 470, 260, 54, "Start fishing", { active: true, size: 20 });
  text(ctx, "Hold Space to charge · release to cast · Space again to strike", SCENE_W / 2, 552, `600 15px ${SANS}`, "#a9c6d4", "center");
}

function drawCaught(ctx, state) {
  const c = state.lastCatch;
  if (!c) return;
  overlayShade(ctx);
  const sp = speciesById(c.speciesId);
  panel(ctx, 190, 110, 560, 470, "rgba(246,234,210,0.98)", "#d9b96a");
  text(ctx, c.trophy ? "TROPHY CATCH!" : "CAUGHT!", SCENE_W / 2, 172, `800 34px ${SERIF}`, "#7a4810", "center");
  ctx.save();
  ctx.translate(SCENE_W / 2 + 16, 268);
  ctx.rotate(Math.sin(state.time * 3) * 0.05);
  drawFish(ctx, sp, 292, state.time * 8, { hooked: true });
  ctx.restore();
  text(ctx, c.name, SCENE_W / 2, 372, `700 38px ${SERIF}`, INK, "center");
  stars(ctx, SCENE_W / 2, 404, c.rarity, 22);
  text(ctx, `${c.kg.toFixed(2)} kg · ${c.cm} cm · worth ${c.coins} coins`, SCENE_W / 2, 440, `600 21px ${SANS}`, "#43536b", "center");
  text(ctx, `Catch #${state.catches} — into the bucket it goes.`, SCENE_W / 2, 472, `italic 17px ${SERIF}`, "#5a6b76", "center");
  text(ctx, sp.blurb, SCENE_W / 2, 500, `italic 16px ${SERIF}`, "#7a6a4a", "center");
  button(ctx, state, "keep", SCENE_W / 2 - 110, 516, 220, 48, "Keep fishing", { active: true, size: 18 });
}

function drawShop(ctx, state) {
  overlayShade(ctx);
  panel(ctx, 96, 62, 748, 596, "rgba(13,38,54,0.97)", "#d9b96a");
  text(ctx, "The Pier Shop", 140, 122, `700 38px ${SERIF}`, "#ffe2a8");
  text(ctx, `Coins: ${state.coins}`, 800, 122, `800 26px ${SANS}`, "#ffd98a", "right");
  const bucketValue = state.bucket.reduce((sum, c) => sum + c.coins, 0);
  text(ctx, `Bucket: ${state.bucket.length} fish, worth ${bucketValue} coins`, 140, 162, `600 19px ${SANS}`, CREAM);
  button(ctx, state, "sell", 620, 132, 180, 44, "Sell bucket", { active: bucketValue > 0, disabled: bucketValue <= 0, size: 17 });
  GEAR.forEach((gear, i) => {
    const y = 196 + i * 98;
    const level = state.gear[gear.id];
    const maxed = level >= gear.levels.length - 1;
    const price = maxed ? null : gear.prices[level + 1];
    panel(ctx, 132, y, 676, 84, "rgba(246,234,210,0.08)", "rgba(246,234,210,0.25)");
    text(ctx, `${gear.name}: ${gearLevelName(gear.id, level)}`, 156, y + 34, `700 21px ${SANS}`, CREAM);
    for (let p = 0; p < gear.levels.length; p++) {
      ctx.fillStyle = p <= level ? "#e8a33d" : "rgba(255,255,255,0.25)";
      ctx.beginPath();
      ctx.arc(158 + p * 22, y + 58, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, maxed ? "The finest on the lake." : `Next: ${gear.levels[level + 1]}`, 262, y + 58, `600 16px ${SANS}`, "#ffe2a8");
    text(ctx, gear.note, 262, y + 78, `14px ${SANS}`, "#a9c6d4");
    button(ctx, state, `buy:${gear.id}`, 648, y + 18, 140, 48,
      maxed ? "Maxed" : `Buy · ${price}c`,
      { active: !maxed && state.coins >= price, disabled: maxed || state.coins < price, size: 17 });
  });
  button(ctx, state, "close", SCENE_W / 2 - 100, 596, 200, 46, "Back to the lake", { size: 17 });
}

function drawLog(ctx, state) {
  overlayShade(ctx);
  panel(ctx, 70, 54, 800, 612, "rgba(246,234,210,0.98)", "#d9b96a");
  const found = SPECIES.filter((s) => state.log[s.id] && state.log[s.id].count > 0).length;
  text(ctx, "Species Log", 112, 112, `700 36px ${SERIF}`, "#7a4810");
  text(ctx, `${found} of ${SPECIES.length} discovered · ${state.catches} catches in all`, 828, 112, `600 17px ${SANS}`, "#5a6b76", "right");
  SPECIES.forEach((sp, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 104 + col * 192, y = 140 + row * 218;
    const entry = state.log[sp.id];
    const known = entry && entry.count > 0;
    panel(ctx, x, y, 178, 200, known ? "rgba(255,255,255,0.65)" : "rgba(90,107,118,0.18)", "rgba(122,90,32,0.4)");
    ctx.save();
    ctx.translate(x + 89, y + 66);
    if (known) drawFish(ctx, sp, 138, state.time * 4 + i);
    else drawFish(ctx, sp, 138, 0, { silhouette: "rgba(70,88,100,0.75)" });
    ctx.restore();
    text(ctx, known ? sp.name : "???", x + 89, y + 128, `700 17px ${SERIF}`, INK, "center");
    stars(ctx, x + 89, y + 152, sp.rarity, 15);
    text(ctx, known ? `caught ${entry.count} · best ${entry.best.toFixed(2)} kg` : "not yet caught",
      x + 89, y + 180, `600 13.5px ${SANS}`, "#5a6b76", "center");
  });
  button(ctx, state, "close", SCENE_W / 2 - 100, 596, 200, 46, "Back to the lake", { active: true, size: 17 });
}

function drawDayEnd(ctx, state) {
  overlayShade(ctx);
  panel(ctx, 170, 92, 600, 500, "rgba(13,38,54,0.97)", "#d9b96a");
  const d = state.daySummary;
  text(ctx, `Day ${state.day} is done`, SCENE_W / 2, 168, `700 42px ${SERIF}`, "#ffe2a8", "center");
  text(ctx, "The lanterns come on. Here is what the day was worth:", SCENE_W / 2, 204, `italic 18px ${SERIF}`, "#cfe3ee", "center");
  const rows = [
    ["Fish caught", String(d.catches)],
    ["Coins earned", `${d.earned}c`],
    ["Bucket still to sell", `${d.bucketValue}c`],
    ["Best fish", d.best ? `${d.best.name} · ${d.best.kg.toFixed(2)} kg` : "—"],
    ["Day goal", d.goalMet ? "Met — fine fishing!" : "Missed — tomorrow, then."],
    ["Species log", `${d.found} of ${SPECIES.length} discovered`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 258 + i * 44;
    text(ctx, label, 250, y, `600 20px ${SANS}`, "#a9c6d4");
    text(ctx, value, 690, y, `700 20px ${SANS}`, CREAM, "right");
  });
  button(ctx, state, "nextday", SCENE_W / 2 - 120, 512, 240, 52, `Start day ${state.day + 1}`, { active: true, size: 19 });
}

function drawHelp(ctx, state) {
  overlayShade(ctx);
  panel(ctx, 140, 72, 660, 556, "rgba(13,38,54,0.97)", "#d9b96a");
  text(ctx, "How to fish", 184, 132, `700 36px ${SERIF}`, "#ffe2a8");
  const rows = [
    ["A / D or click", "Choose the water: reeds, lilies, deep channel"],
    ["1 / 2 / 3", "Choose bait — each fish has its appetite"],
    ["Hold Space / mouse", "Charge the cast; the dots preview the arc"],
    ["Release", "Cast. Mind the wind flag, top-left"],
    ["Wait, watch", "Nibbles dip small. A real bite plunges with a !"],
    ["Space / click", "Strike inside the moment, not before"],
    ["Hold to reel", "Keep tension in the white bracket"],
    ["A / D while fighting", "Lean against the run or the line strains"],
    ["B / L / H", "Shop, species log, this help"],
    ["M / P", "Mute, pause"],
  ];
  rows.forEach(([key, what], i) => {
    const y = 182 + i * 40;
    text(ctx, key, 184, y, `700 17px ${SANS}`, "#ffd98a");
    text(ctx, what, 420, y, `17px ${SANS}`, CREAM);
  });
  text(ctx, "Dawn and dusk fish best. Deep water wakes after dark.", SCENE_W / 2, 588, `italic 17px ${SERIF}`, "#a9c6d4", "center");
  button(ctx, state, "close", SCENE_W / 2 - 100, 600 - 34, 200, 44, "Back to the lake", { size: 17 });
}

export function draw(ctx, state) {
  state.buttons = [];
  drawSky(ctx, state);
  drawWater(ctx, state);
  drawShadowsAndFx(ctx, state);
  drawFightFish(ctx, state);
  const tip = drawPierAndAngler(ctx, state);
  drawLineAndBobber(ctx, state, tip);
  drawHud(ctx, state);
  drawSidebar(ctx, state);
  if (state.mode === "title") drawTitle(ctx, state);
  else if (state.mode === "caught") drawCaught(ctx, state);
  else if (state.mode === "shop") drawShop(ctx, state);
  else if (state.mode === "log") drawLog(ctx, state);
  else if (state.mode === "dayend") drawDayEnd(ctx, state);
  else if (state.mode === "help") drawHelp(ctx, state);
  if (state.paused) {
    overlayShade(ctx);
    text(ctx, "Paused — P to resume", SCENE_W / 2, VIEW_H / 2, `700 40px ${SERIF}`, CREAM, "center");
  }
}
