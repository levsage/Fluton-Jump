import { clamp } from './palette.js';

/** Character skins. Each is a self-contained palette used by drawFluton. */
export const SKIN_PALETTES = {
  classic: {
    body1: '#f6fdff',
    body2: '#a8e6ff',
    core: '#59c8ff',
    glow: '110,205,255',
    cheek: '#ffb3c9',
    pupil: '#122040',
  },
  aurora: {
    body1: '#e9fff8',
    body2: '#79f2c6',
    core: '#33d69a',
    glow: '110,242,196',
    cheek: '#ffd0e4',
    pupil: '#0b3a2c',
  },
  ember: {
    body1: '#fff3e2',
    body2: '#ffb066',
    core: '#ff7a3d',
    glow: '255,150,90',
    cheek: '#ff8fa3',
    pupil: '#3a1408',
  },
  cosmic: {
    body1: '#efe7ff',
    body2: '#b79dff',
    core: '#7c5cff',
    glow: '170,140,255',
    cheek: '#ffb3e6',
    pupil: '#1d1040',
  },
  soot: {
    body1: '#cfd6e8',
    body2: '#6c7897',
    core: '#3b4460',
    glow: '150,170,220',
    cheek: '#8f9bbd',
    pupil: '#0a0d1c',
  },
  sunrise: {
    body1: '#fff8e6',
    body2: '#ffcf6b',
    core: '#ff9f1c',
    glow: '255,200,110',
    cheek: '#ff9fb0',
    pupil: '#3a2606',
  },
};

/** Bottom edge (in screen px) below which sprites are skipped; set by the renderer. */
let cullBottom = 780;
export function setCullBottom(h) {
  cullBottom = h + 60;
}

const roundedRect = (ctx, x, y, w, h, r) => {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
};

/**
 * Draw the hero. `p` has {x, y, width, height, vx, vy, jetTime, facing, blink}
 * in world coordinates; camY is the camera offset.
 */
export function drawFluton(ctx, p, camY, time, skinKey = 'classic') {
  const skin = SKIN_PALETTES[skinKey] ?? SKIN_PALETTES.classic;
  const x = p.x;
  const y = p.y - camY;
  const r = (p.width ?? 44) * 0.5;

  // Squash & stretch from vertical speed.
  const stretch = clamp(p.vy / 2600, -0.22, 0.22);
  const sy = 1 + stretch;
  const sx = 1 - stretch * 0.8;
  const lean = clamp((p.vx ?? 0) / 900, -0.22, 0.22);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);

  // Grounded contact shadow (drawn first so it sits under the body)
  if (p.shadow != null) {
    ctx.save();
    ctx.globalAlpha = 0.16 * (1 - Math.min(1, Math.abs(p.shadow) / 260));
    ctx.fillStyle = '#0b1030';
    ctx.beginPath();
    ctx.ellipse(0, p.shadow - (p.y - camY) + r * 0.9, r * 0.7, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft shadow aura
  const aura = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.9);
  aura.addColorStop(0, `rgba(${skin.glow},0.35)`);
  aura.addColorStop(1, `rgba(${skin.glow},0)`);
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(sx, sy);

  // Jetpack flames
  if (p.jetTime > 0) {
    const flick = 0.7 + 0.3 * Math.sin(time * 40);
    const fl = r * (1.2 + 0.5 * flick);
    const g = ctx.createLinearGradient(0, r * 0.6, 0, r * 0.6 + fl);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.35, 'rgba(255,205,110,0.9)');
    g.addColorStop(1, 'rgba(255,110,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, r * 0.5);
    ctx.quadraticCurveTo(0, r * 0.6 + fl, r * 0.5, r * 0.5);
    ctx.quadraticCurveTo(0, r * 0.7, -r * 0.5, r * 0.5);
    ctx.fill();
  }

  // Body: layered cloud-puff blob
  const body = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.2, 0, 0, r * 1.1);
  body.addColorStop(0, skin.body1);
  body.addColorStop(0.7, skin.body2);
  body.addColorStop(1, skin.core);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
  // puff bumps — kept close to the core so the silhouette stays cloud-like
  const bumps = [
    [-0.5, -0.42, 0.42],
    [0.5, -0.44, 0.4],
    [-0.62, 0.24, 0.35],
    [0.62, 0.22, 0.36],
    [0, -0.62, 0.42],
  ];
  for (const [bx, by, br] of bumps) {
    ctx.moveTo(bx * r + br * r, by * r);
    ctx.arc(bx * r, by * r, br * r, 0, Math.PI * 2);
  }
  ctx.fill();

  // Belly sheen
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.18, -r * 0.3, r * 0.34, r * 0.22, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  const blink = p.blink ?? 0;
  const eyeOpen = clamp(1 - blink, 0, 1);
  const eyeY = -r * 0.06;
  const eyeDX = r * 0.32;
  const lookX = clamp((p.vx ?? 0) / 700, -1, 1) * r * 0.06;
  const lookY = clamp((p.vy ?? 0) / 1400, -1, 1) * r * 0.05;
  for (const sign of [-1, 1]) {
    const ex = sign * eyeDX + lookX;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, r * 0.22, r * 0.26 * (0.15 + 0.85 * eyeOpen), 0, 0, Math.PI * 2);
    ctx.fill();
    if (eyeOpen > 0.35) {
      ctx.fillStyle = skin.pupil;
      ctx.beginPath();
      ctx.ellipse(ex + lookX * 0.6, eyeY + lookY, r * 0.12, r * 0.15 * eyeOpen, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(ex + lookX * 0.6 - r * 0.05, eyeY + lookY - r * 0.06, r * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cheeks + smile
  ctx.fillStyle = skin.cheek;
  ctx.globalAlpha = 0.55;
  for (const sign of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sign * r * 0.58, r * 0.26, r * 0.13, r * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = skin.pupil;
  ctx.lineWidth = Math.max(1.2, r * 0.06);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, r * 0.2, r * 0.16, 0.25 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();

  // Feet tufts
  ctx.fillStyle = skin.core;
  for (const sign of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sign * r * 0.4, r * 0.86, r * 0.2, r * 0.11, sign * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPlatform(ctx, p, camY, time) {
  const y = p.y - camY;
  if (y < -40 || y > cullBottom) return;
  const h = p.height;
  const shake = p.breaking && !p.broken ? Math.sin(time * 60) * 2.2 : 0;
  const x = p.x - p.width / 2 + shake;

  ctx.save();
  if (p.type === 'vanish' && p.used) ctx.globalAlpha = 0.35;

  // Under-shadow
  ctx.fillStyle = 'rgba(10,20,50,0.18)';
  roundedRect(ctx, x + 2, y + 5, p.width, h, h / 2);
  ctx.fill();

  let top;
  let bottom;
  let edge;
  switch (p.type) {
    case 'moving':
      top = '#d8fff2';
      bottom = '#6ee7b7';
      edge = '#26b98a';
      break;
    case 'breaking':
      top = '#ffe9c9';
      bottom = '#f7a94b';
      edge = '#c9761c';
      break;
    case 'vanish':
      top = '#e9e2ff';
      bottom = '#b3a0ff';
      edge = '#7c62e0';
      break;
    default:
      top = '#ffffff';
      bottom = '#cfe9ff';
      edge = '#8fbfe6';
  }

  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  roundedRect(ctx, x, y, p.width, h, h / 2);
  ctx.fill();

  // Cloud puffs on top for a soft silhouette
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = top;
  const puffs = Math.max(2, Math.round(p.width / 40));
  for (let i = 0; i < puffs; i += 1) {
    const px = x + (p.width * (i + 0.5)) / puffs;
    ctx.beginPath();
    ctx.arc(px, y + h * 0.55, h * 0.52, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Rim light + edge stroke
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.4;
  roundedRect(ctx, x, y, p.width, h, h / 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  roundedRect(ctx, x + 5, y + 3, p.width - 10, Math.max(2, h * 0.22), h * 0.2);
  ctx.fill();

  // Type decorations
  if (p.type === 'moving') {
    ctx.fillStyle = edge;
    const dir = Math.sign(Math.cos(time * 2 + p.x)) || 1;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(p.x + i * 10 + dir * 3, y + h / 2 - 3);
      ctx.lineTo(p.x + i * 10 + dir * 5, y + h / 2);
      ctx.lineTo(p.x + i * 10 + dir * 3, y + h / 2 + 3);
      ctx.closePath();
      ctx.fill();
    }
  } else if (p.type === 'breaking') {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const cx = p.x;
    ctx.moveTo(cx - 14, y + 1);
    ctx.lineTo(cx - 6, y + h * 0.55);
    ctx.lineTo(cx - 12, y + h * 0.95);
    ctx.moveTo(cx + 10, y + 2);
    ctx.lineTo(cx + 4, y + h * 0.5);
    ctx.lineTo(cx + 12, y + h - 1);
    ctx.stroke();
  } else if (p.type === 'vanish') {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(x + 3, y + h * 0.42, p.width - 6, h * 0.4);
    ctx.setLineDash([]);
  }
  ctx.restore();
}

export function drawSpring(ctx, p, camY, time) {
  const y = p.y - camY;
  const w = Math.min(38, p.width * 0.5);
  const h = 16;
  const squash = p.springT ?? 0;
  const hh = h * (1 - squash * 0.55);
  const x = p.springX ?? p.x;
  const baseY = y - 2;

  ctx.save();
  // coil
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 3; i += 1) {
    const yy = baseY - (hh * i) / 3;
    ctx.moveTo(x - w / 2 + 3, yy);
    ctx.lineTo(x + w / 2 - 3, yy);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // pad
  const g = ctx.createLinearGradient(0, baseY - hh - 8, 0, baseY - hh);
  g.addColorStop(0, '#fff6cf');
  g.addColorStop(1, '#ffb703');
  ctx.fillStyle = g;
  roundedRect(ctx, x - w / 2, baseY - hh - 9, w, 9, 4.5);
  ctx.fill();
  ctx.strokeStyle = '#e08a00';
  ctx.lineWidth = 1.2;
  roundedRect(ctx, x - w / 2, baseY - hh - 9, w, 9, 4.5);
  ctx.stroke();

  // sparkle when idle
  const tw = 0.5 + 0.5 * Math.sin(time * 5);
  ctx.globalAlpha = 0.5 * tw;
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath();
  ctx.arc(x + w * 0.3, baseY - hh - 16, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawOrb(ctx, o, camY, time) {
  const y = o.y - camY;
  if (y < -40 || y > cullBottom) return;
  const bob = Math.sin(time * 3 + o.phase) * 3;
  const x = o.x;
  const r = 11;
  const g = ctx.createRadialGradient(x, y + bob, 1, x, y + bob, r * 2.2);
  g.addColorStop(0, 'rgba(255,252,220,0.95)');
  g.addColorStop(0.35, 'rgba(255,209,102,0.55)');
  g.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y + bob, r * 2.2, 0, Math.PI * 2);
  ctx.fill();

  const core = ctx.createRadialGradient(x - 3, y + bob - 3, 1, x, y + bob, r);
  core.addColorStop(0, '#fffdf2');
  core.addColorStop(0.6, '#ffd166');
  core.addColorStop(1, '#f0a202');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y + bob, r, 0, Math.PI * 2);
  ctx.fill();

  // Fluton glyph: a little four-point spark
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(time * 1.5 + o.phase);
  ctx.beginPath();
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2;
    ctx.lineTo(Math.cos(a) * 6, Math.sin(a) * 6);
    ctx.lineTo(Math.cos(a + Math.PI / 4) * 2, Math.sin(a + Math.PI / 4) * 2);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawMite(ctx, m, camY, time) {
  const y = m.y - camY;
  if (y < -60 || y > cullBottom) return;
  const x = m.x;
  const r = m.width / 2;
  const squash = m.stomped ? clamp(1 - m.deadTime / 0.35, 0, 1) : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1 + (1 - squash) * 0.6, squash);

  // legs
  ctx.strokeStyle = '#2b2140';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i += 1) {
    const wig = Math.sin(time * 9 + i * 1.4) * 4;
    ctx.beginPath();
    ctx.moveTo(i * r * 0.5, r * 0.55);
    ctx.lineTo(i * r * 0.7 + wig, r * 1.05);
    ctx.stroke();
  }

  // fuzzy body
  ctx.fillStyle = '#3a2c56';
  ctx.beginPath();
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    const rr = r * (0.86 + 0.16 * Math.sin(i * 2.3 + time * 4));
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.92);
  }
  ctx.closePath();
  ctx.fill();

  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, 2, 0, 0, r);
  g.addColorStop(0, '#6c5a91');
  g.addColorStop(1, 'rgba(58,44,86,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
  ctx.fill();

  // eyes
  ctx.fillStyle = '#ff5d8f';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * r * 0.34, -r * 0.12, r * 0.19, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * r * 0.3, -r * 0.18, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
  // antennae
  ctx.strokeStyle = '#3a2c56';
  ctx.lineWidth = 1.6;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * r * 0.25, -r * 0.8);
    ctx.quadraticCurveTo(s * r * 0.5, -r * 1.25, s * r * 0.3, -r * 1.35);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPowerup(ctx, pw, camY, time) {
  const y = pw.y - camY;
  if (y < -50 || y > cullBottom) return;
  const bob = Math.sin(time * 4 + pw.x) * 4;
  const x = pw.x;
  const r = 15;
  const conf = POWERUP_LOOK[pw.type] ?? POWERUP_LOOK.jetpack;

  ctx.save();
  ctx.translate(x, y + bob);

  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2);
  g.addColorStop(0, `rgba(${conf.glow},0.55)`);
  g.addColorStop(1, `rgba(${conf.glow},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(Math.sin(time * 2) * 0.12);
  ctx.fillStyle = conf.body;
  roundedRect(ctx, -r, -r * 0.85, r * 2, r * 1.7, r * 0.6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.6;
  roundedRect(ctx, -r, -r * 0.85, r * 2, r * 1.7, r * 0.6);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(conf.glyph, 0, 1);
  ctx.restore();
}

export const POWERUP_LOOK = {
  jetpack: { body: '#ff7a3d', glow: '255,140,80', glyph: '🚀' },
  magnet: { body: '#59c8ff', glow: '110,205,255', glyph: '🧲' },
  shield: { body: '#6ef2c4', glow: '110,242,196', glyph: '🛡' },
  slow: { body: '#b79dff', glow: '180,160,255', glyph: '✦' },
};
