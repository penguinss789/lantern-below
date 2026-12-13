// Drawing the fish. Every species is a body built from its own length,
// height, colours and pattern, with a wagging tail and a lit eye, so a
// Sunperch, a Glass Eel and the Pale Leviathan read as different animals
// even shrunk into a contact sheet.
export function drawFish(ctx, species, x, y, scale, dir, t, opts = {}) {
  const len = species.len * scale;
  const tall = len * species.tall;
  const wag = Math.sin(t * (opts.wagSpeed ?? 6) + (opts.phase ?? 0)) * (opts.wag ?? 0.16);
  const [body, dark, light] = opts.silhouette
    ? ['#1d2b3a', '#16222e', '#2a3d4f'] : species.colors;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.tilt) ctx.rotate(opts.tilt);
  ctx.globalAlpha = opts.alpha ?? 1;

  if (species.pattern === 'glow' && !opts.silhouette) {
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.85);
    halo.addColorStop(0, hexA(light, 0.2));
    halo.addColorStop(1, hexA(light, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(0, 0, len * 0.62, tall * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tail fin, wagging against the body.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.62, -tall * (0.55 + wag), -len * 0.68, -tall * (0.78 + wag));
  ctx.quadraticCurveTo(-len * 0.58, 0, -len * 0.68, tall * (0.78 - wag));
  ctx.quadraticCurveTo(-len * 0.62, tall * (0.55 - wag), -len * 0.42, 0);
  ctx.fill();

  // Body: a tapered lens, nose to the right.
  const grad = ctx.createLinearGradient(0, -tall / 2, 0, tall / 2);
  grad.addColorStop(0, dark);
  grad.addColorStop(0.45, body);
  grad.addColorStop(1, light);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.28, -tall * 0.58, -len * 0.18, -tall * 0.52, -len * 0.46, -tall * 0.1);
  ctx.quadraticCurveTo(-len * 0.5, 0, -len * 0.46, tall * 0.1);
  ctx.bezierCurveTo(-len * 0.18, tall * 0.52, len * 0.28, tall * 0.58, len * 0.5, 0);
  ctx.fill();

  // Dorsal fin along the back.
  ctx.fillStyle = hexA(dark, 0.85);
  ctx.beginPath();
  ctx.moveTo(len * 0.14, -tall * 0.44);
  ctx.quadraticCurveTo(-len * 0.04, -tall * 0.74, -len * 0.26, -tall * 0.4);
  ctx.quadraticCurveTo(-len * 0.04, -tall * 0.5, len * 0.14, -tall * 0.44);
  ctx.fill();

  drawPattern(ctx, species, len, tall, dark, light, opts.silhouette);

  // Pectoral fin, gill curve, eye, mouth.
  ctx.fillStyle = hexA(dark, 0.8);
  ctx.beginPath();
  ctx.ellipse(len * 0.14, tall * 0.22, len * 0.075, tall * 0.14, 0.7 + wag * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = hexA(dark, 0.55);
  ctx.lineWidth = Math.max(1, tall * 0.045);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, tall * 0.4, -1.1, 1.1);
  ctx.stroke();
  if (species.id === 'velvetcat') drawWhiskers(ctx, len, tall, light);
  if (!opts.silhouette) {
    ctx.fillStyle = '#10151c';
    ctx.beginPath();
    ctx.arc(len * 0.36, -tall * 0.13, Math.max(1.5, tall * 0.068), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(len * 0.385, -tall * 0.17, Math.max(0.7, tall * 0.032), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPattern(ctx, species, len, tall, dark, light, silhouette) {
  if (silhouette || species.pattern === 'plain') return;
  ctx.save();
  // Clip to the body so markings never spill into the water.
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.28, -tall * 0.58, -len * 0.18, -tall * 0.52, -len * 0.46, -tall * 0.1);
  ctx.quadraticCurveTo(-len * 0.5, 0, -len * 0.46, tall * 0.1);
  ctx.bezierCurveTo(-len * 0.18, tall * 0.52, len * 0.28, tall * 0.58, len * 0.5, 0);
  ctx.clip();
  if (species.pattern === 'stripes') {
    ctx.fillStyle = hexA(dark, 0.38);
    for (let i = 0; i < 5; i++) {
      const x = len * (0.26 - i * 0.16);
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.035, tall * 0.55, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'bands') {
    ctx.fillStyle = hexA(dark, 0.3);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(len * (0.2 - i * 0.24), 0, len * 0.045, tall * 0.56, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = hexA(dark, 0.55);
    const spots = [[0.24, -0.2], [0.08, 0.12], [-0.06, -0.26], [-0.2, 0.05], [-0.34, -0.14], [0.16, 0.3], [-0.14, 0.3]];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.arc(len * sx, tall * sy, tall * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'glow') {
    ctx.fillStyle = hexA(light, 0.95);
    for (let i = 0; i < 6; i++) {
      const x = len * (0.34 - i * 0.15);
      ctx.beginPath();
      ctx.arc(x, Math.sin(i * 1.7) * tall * 0.16, Math.max(1.4, tall * 0.055), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = hexA(light, 0.7);
    ctx.lineWidth = Math.max(1, tall * 0.04);
    ctx.beginPath();
    ctx.moveTo(len * 0.42, 0);
    ctx.quadraticCurveTo(0, tall * 0.1, -len * 0.44, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWhiskers(ctx, len, tall, light) {
  ctx.strokeStyle = hexA(light, 0.8);
  ctx.lineWidth = Math.max(1, tall * 0.035);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(len * 0.47, tall * 0.08 * s);
    ctx.quadraticCurveTo(len * 0.66, tall * 0.3 * s, len * 0.78, tall * 0.18 * s);
    ctx.stroke();
  }
}

// #rrggbb + alpha -> rgba() string.
export function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
export function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (shift) => Math.round(((pa >> shift) & 255) + (((pb >> shift) & 255) - ((pa >> shift) & 255)) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
