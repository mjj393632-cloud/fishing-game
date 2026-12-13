// Drawing the fish themselves, species by species, on canvas paths.
// A fish is drawn facing right, centred on (0,0), `len` pixels long;
// callers translate, rotate and flip. Patterns and silhouettes differ so
// a perch never reads as a pike, even small on the contact sheet.

function bodyPath(ctx, len, shape) {
  const h = len * (shape === "eel" ? 0.11 : shape === "deep" ? 0.34 : shape === "pike" ? 0.17 : 0.26);
  const nose = shape === "pike" ? len * 0.62 : len * 0.5;
  ctx.beginPath();
  ctx.moveTo(nose, 0);
  ctx.bezierCurveTo(len * 0.28, -h, -len * 0.22, -h * 0.92, -len * 0.44, -h * 0.34);
  ctx.lineTo(-len * 0.44, h * 0.34);
  ctx.bezierCurveTo(-len * 0.22, h * 0.92, len * 0.28, h, nose, 0);
  ctx.closePath();
  return h;
}

function tailFin(ctx, len, h, species, wag) {
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  const sway = Math.sin(wag) * len * 0.05;
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.62, -h * 1.05 + sway, -len * 0.7, -h * 1.25 + sway);
  ctx.quadraticCurveTo(-len * 0.58, sway * 0.5, -len * 0.7, h * 1.25 + sway);
  ctx.quadraticCurveTo(-len * 0.62, h * 1.05 + sway, -len * 0.42, 0);
  ctx.closePath();
  ctx.fill();
}

function fins(ctx, len, h, species, wag) {
  ctx.fillStyle = species.fin;
  // Dorsal fin along the back.
  ctx.beginPath();
  ctx.moveTo(len * 0.16, -h * 0.82);
  ctx.quadraticCurveTo(-len * 0.05, -h * 1.5, -len * 0.3, -h * 0.8);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.62, len * 0.16, -h * 0.82);
  ctx.fill();
  // Pectoral fin, paddling.
  const flap = Math.sin(wag * 1.7) * 0.35;
  ctx.save();
  ctx.translate(len * 0.14, h * 0.34);
  ctx.rotate(0.7 + flap);
  ctx.beginPath();
  ctx.ellipse(len * 0.1, 0, len * 0.13, h * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function pattern(ctx, len, h, species) {
  ctx.save();
  bodyPath(ctx, len, species.shape);
  ctx.clip();
  if (species.pattern === "stripes") {
    ctx.fillStyle = species.fin;
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < 5; i++) {
      const x = len * (0.3 - i * 0.17);
      ctx.beginPath();
      ctx.moveTo(x, -h);
      ctx.quadraticCurveTo(x - len * 0.05, 0, x, h);
      ctx.lineTo(x - len * 0.07, h);
      ctx.quadraticCurveTo(x - len * 0.12, 0, x - len * 0.07, -h);
      ctx.fill();
    }
  } else if (species.pattern === "spots") {
    ctx.fillStyle = species.fin;
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 14; i++) {
      const x = len * (0.36 - (i % 7) * 0.13);
      const y = (i < 7 ? -0.42 : 0.3) * h + ((i * 37) % 10 - 5) * h * 0.05;
      ctx.beginPath();
      ctx.arc(x, y, len * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "scales") {
    ctx.strokeStyle = species.fin;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = Math.max(1, len * 0.012);
    for (let row = -2; row <= 2; row++) {
      for (let i = 0; i < 7; i++) {
        const x = len * (0.34 - i * 0.12) + (row % 2) * len * 0.05;
        ctx.beginPath();
        ctx.arc(x, row * h * 0.36, len * 0.07, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
    }
  } else if (species.pattern === "plates") {
    ctx.fillStyle = species.fin;
    for (let i = 0; i < 6; i++) {
      const x = len * (0.32 - i * 0.14);
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.55);
      ctx.lineTo(x - len * 0.045, -h * 0.1);
      ctx.lineTo(x + len * 0.045, -h * 0.1);
      ctx.closePath();
      ctx.fill();
    }
  } else if (species.pattern === "glow") {
    ctx.fillStyle = "#aef2cf";
    for (let i = 0; i < 7; i++) {
      const x = len * (0.36 - i * 0.13);
      ctx.beginPath();
      ctx.arc(x, Math.sin(i * 1.4) * h * 0.3, len * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawFish(ctx, species, len, wag = 0, opts = {}) {
  const alpha = opts.alpha ?? 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (species.pattern === "glow" && !opts.silhouette) {
    ctx.shadowColor = "rgba(140,255,200,0.85)";
    ctx.shadowBlur = len * 0.16;
  }
  const h = len * (species.shape === "eel" ? 0.11 : species.shape === "deep" ? 0.34 : species.shape === "pike" ? 0.17 : 0.26);
  tailFin(ctx, len, h, opts.silhouette ? { fin: opts.silhouette } : species, wag);
  fins(ctx, len, h, opts.silhouette ? { fin: opts.silhouette } : species, wag);
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  if (opts.silhouette) {
    grad.addColorStop(0, opts.silhouette);
    grad.addColorStop(1, opts.silhouette);
  } else {
    grad.addColorStop(0, species.body);
    grad.addColorStop(0.62, species.body);
    grad.addColorStop(1, species.belly);
  }
  bodyPath(ctx, len, species.shape);
  ctx.fillStyle = grad;
  ctx.fill();
  if (!opts.silhouette) pattern(ctx, len, h, species);
  // Gill curve and eye.
  ctx.strokeStyle = opts.silhouette || species.fin;
  ctx.globalAlpha = alpha * 0.7;
  ctx.lineWidth = Math.max(1, len * 0.016);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.72, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.stroke();
  ctx.globalAlpha = alpha;
  if (!opts.silhouette) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(len * 0.36, -h * 0.24, len * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#14202b";
    ctx.beginPath();
    ctx.arc(len * 0.375, -h * 0.24, len * 0.026, 0, Math.PI * 2);
    ctx.fill();
    // Mouth, slightly open when hooked.
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = Math.max(1, len * 0.014);
    ctx.beginPath();
    const open = opts.hooked ? h * 0.22 : h * 0.06;
    ctx.moveTo(len * 0.5, -open * 0.4);
    ctx.quadraticCurveTo(len * 0.44, open, len * 0.38, open * 0.7);
    ctx.stroke();
    if (species.id === "sunspot-carp" || species.id === "dusk-sturgeon") {
      ctx.strokeStyle = species.fin;
      ctx.beginPath();
      ctx.moveTo(len * 0.46, h * 0.14);
      ctx.quadraticCurveTo(len * 0.56, h * 0.4, len * 0.5, h * 0.62);
      ctx.moveTo(len * 0.46, h * 0.14);
      ctx.quadraticCurveTo(len * 0.4, h * 0.44, len * 0.32, h * 0.58);
      ctx.stroke();
    }
  }
  ctx.restore();
}
