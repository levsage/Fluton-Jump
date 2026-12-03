import { VIEW } from '../config/constants.js';
import { clamp, hash, lerp, skyColors, smoothstep } from './palette.js';
import {
  drawFluton,
  drawOrb,
  drawMite,
  drawPowerup,
  drawPlatform,
  drawSpring,
  setCullBottom,
} from './sprites.js';

/**
 * Canvas renderer. Draws the whole scene in logical coordinates
 * (VIEW.width × VIEW.height) and letterboxes that space into any viewport.
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    // Visible height in logical units — grows/shrinks with the viewport so the
    // sky fills the screen instead of being letterboxed.
    this.viewWidth = VIEW.width;
    this.viewHeight = VIEW.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.time = 0;
    this.shake = 0;
    this.flash = 0;
    this.flashColor = '255,255,255';
  }

  resize(cssWidth, cssHeight) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(cssWidth));
    const h = Math.max(1, Math.floor(cssHeight));
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    // Fit the fixed logical width; let the visible height follow the viewport.
    const MIN_VISIBLE_HEIGHT = 560;
    this.scale = Math.min(w / VIEW.width, h / MIN_VISIBLE_HEIGHT);
    this.viewWidth = VIEW.width;
    this.viewHeight = Math.round(h / this.scale);
    this.offsetX = (w - VIEW.width * this.scale) / 2;
    this.offsetY = 0;
  }

  /** Convert a client-space point to logical game coordinates. */
  toLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.offsetX) / this.scale,
      y: (clientY - rect.top - this.offsetY) / this.scale,
    };
  }

  kick(amount = 6, color = '255,255,255') {
    this.shake = Math.max(this.shake, amount);
    this.flash = Math.max(this.flash, amount > 10 ? 0.18 : 0.08);
    this.flashColor = color;
  }

  render(world, alpha, dt) {
    const ctx = this.ctx;
    const width = this.viewWidth;
    const height = this.viewHeight;
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 38);
    this.flash = Math.max(0, this.flash - dt * 1.6);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#070a1a';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.save();
    ctx.translate(this.offsetX * this.dpr, this.offsetY * this.dpr);
    ctx.scale(this.scale * this.dpr, this.scale * this.dpr);
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();

    setCullBottom(height);
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    ctx.translate(sx, sy);

    const camY = world.camera.y;
    const sky = skyColors(world.altitudeMetres);

    this.drawSky(ctx, sky, camY, world.altitudeMetres);
    this.drawParallax(ctx, sky, camY, world.altitudeMetres);
    this.drawWalls(ctx, sky);

    // --- World layer -------------------------------------------------------
    for (const p of world.platforms) {
      if (p.dead) continue;
      drawPlatform(ctx, p, camY, this.time);
      if (p.spring) drawSpring(ctx, p, camY, this.time);
    }
    for (const pw of world.powerups) drawPowerup(ctx, pw, camY, this.time);
    for (const o of world.orbs) drawOrb(ctx, o, camY, this.time);
    for (const m of world.mites) drawMite(ctx, m, camY, this.time);
    for (const pr of world.projectiles) this.drawProjectile(ctx, pr, camY);

    if (world.player && !world.player.hidden) {
      drawFluton(ctx, world.player, camY, this.time, world.skin);
      if (world.player.shieldTime > 0) this.drawShield(ctx, world.player, camY);
    }

    for (const part of world.particles) this.drawParticle(ctx, part, camY);

    // Floating score popups
    for (const f of world.floaters ?? []) this.drawFloater(ctx, f, camY);

    // Wall glow overlays sit above the world for depth.
    this.drawWallGlow(ctx);

    if (this.flash > 0.001) {
      ctx.fillStyle = `rgba(${this.flashColor},${this.flash})`;
      ctx.fillRect(-20, -20, width + 40, height + 40);
    }

    ctx.restore();
  }

  drawSky(ctx, sky, camY) {
    const width = this.viewWidth;
    const height = this.viewHeight;
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, sky.top);
    g.addColorStop(1, sky.bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);

    // Sun / moon glow that rises with altitude.
    const celestialX = width * 0.72;
    const celestialY = 190 + ((camY * 0.05) % 320);
    const isNight = sky.night > 0.55;
    const glow = ctx.createRadialGradient(celestialX, celestialY, 4, celestialX, celestialY, 150);
    glow.addColorStop(0, isNight ? 'rgba(220,232,255,0.95)' : 'rgba(255,240,200,0.95)');
    glow.addColorStop(0.25, isNight ? 'rgba(180,200,255,0.22)' : 'rgba(255,214,140,0.35)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(celestialX, celestialY, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isNight ? '#e8eeff' : '#fff6d8';
    ctx.beginPath();
    ctx.arc(celestialX, celestialY, isNight ? 26 : 34, 0, Math.PI * 2);
    ctx.fill();
    if (isNight) {
      ctx.fillStyle = sky.top;
      ctx.beginPath();
      ctx.arc(celestialX - 12, celestialY - 8, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stars fade in with altitude.
    if (sky.night > 0.02) {
      ctx.save();
      ctx.globalAlpha = sky.night * 0.9;
      for (let i = 0; i < 70; i += 1) {
        const x = hash(i * 3.1) * width;
        const y = (hash(i * 7.7) * height + camY * 0.08 * (0.4 + hash(i) * 0.6)) % height;
        const r = 0.6 + hash(i * 1.7) * 1.5;
        const tw = 0.55 + 0.45 * Math.sin(this.time * 2 + i);
        ctx.fillStyle = `rgba(255,255,255,${tw})`;
        ctx.beginPath();
        ctx.arc(x, (y + height) % height, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawParallax(ctx, sky, camY, altMetres) {
    const width = this.viewWidth;
    const height = this.viewHeight;
    // Distant cloud bands — slower than the world for depth.
    const layers = [
      { speed: 0.12, count: 5, alpha: 0.35, size: 150, tint: 'rgba(255,255,255,' },
      { speed: 0.26, count: 4, alpha: 0.55, size: 110, tint: 'rgba(255,255,255,' },
    ];
    const drift = this.time * 6;
    for (const layer of layers) {
      for (let i = 0; i < layer.count; i += 1) {
        const seed = i + layer.speed * 100;
        const baseY = hash(seed) * (height + 400);
        const y = ((baseY + camY * layer.speed) % (height + 400)) - 200;
        const x = ((hash(seed * 2.3) * width + drift * layer.speed * 3) % (width + 240)) - 120;
        const s = 0.7 + hash(seed * 5.1) * 0.8;
        ctx.save();
        ctx.globalAlpha = layer.alpha * (1 - sky.night * 0.55);
        this.puff(ctx, x, y, layer.size * s, layer.tint);
        ctx.restore();
      }
    }

    // Ground haze early on so the start feels anchored.
    if (altMetres < 90) {
      const fade = 1 - clamp(altMetres / 90, 0, 1);
      const g = ctx.createLinearGradient(0, height - 180, 0, height);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, `rgba(255,255,255,${0.5 * fade})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, height - 180, width, 180);
    }
  }

  puff(ctx, x, y, size, tint) {
    ctx.fillStyle = `${tint}0.9)`;
    ctx.beginPath();
    ctx.arc(x, y, size * 0.36, 0, Math.PI * 2);
    ctx.arc(x + size * 0.34, y + size * 0.06, size * 0.28, 0, Math.PI * 2);
    ctx.arc(x - size * 0.34, y + size * 0.08, size * 0.24, 0, Math.PI * 2);
    ctx.arc(x + size * 0.04, y - size * 0.2, size * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }

  drawWalls(ctx, sky) {
    const width = this.viewWidth;
    const height = this.viewHeight;
    const wallW = 12;
    const g = ctx.createLinearGradient(0, 0, wallW, 0);
    g.addColorStop(0, 'rgba(12,18,48,0.55)');
    g.addColorStop(1, 'rgba(12,18,48,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, wallW * 2, height);
    const g2 = ctx.createLinearGradient(width, 0, width - wallW, 0);
    g2.addColorStop(0, 'rgba(12,18,48,0.55)');
    g2.addColorStop(1, 'rgba(12,18,48,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(width - wallW * 2, 0, wallW * 2, height);
    this.wallTint = sky.night > 0.5 ? '110,242,196' : '89,200,255';
  }

  drawWallGlow(ctx) {
    const width = this.viewWidth;
    const height = this.viewHeight;
    const pulse = 0.55 + 0.45 * Math.sin(this.time * 1.6);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(${this.wallTint},${0.35 + pulse * 0.3})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(2, height);
    ctx.moveTo(width - 2, 0);
    ctx.lineTo(width - 2, height);
    ctx.stroke();
    ctx.restore();
  }

  drawProjectile(ctx, pr, camY) {
    const y = pr.y - camY;
    const g = ctx.createRadialGradient(pr.x, y, 0, pr.x, y, 14);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.4, 'rgba(110,242,196,0.8)');
    g.addColorStop(1, 'rgba(110,242,196,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(pr.x, y, 6, 12, Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawParticle(ctx, part, camY) {
    const t = clamp(part.life / part.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = t;
    ctx.fillStyle = part.color;
    if (part.kind === 'star') {
      const r = part.size * (0.6 + t * 0.6);
      ctx.translate(part.x, part.y - camY);
      ctx.rotate((1 - t) * 2.4);
      ctx.beginPath();
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const a2 = a + Math.PI / 5;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(Math.cos(a2) * r * 0.45, Math.sin(a2) * r * 0.45);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(part.x, part.y - camY, part.size * (0.4 + t * 0.8), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawFloater(ctx, f, camY) {
    const t = clamp(f.life / f.maxLife, 0, 1);
    const rise = (1 - t) * 34;
    ctx.save();
    ctx.globalAlpha = smoothstep(t);
    ctx.textAlign = 'center';
    ctx.font = `800 ${f.size ?? 16}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(11,16,48,0.65)';
    ctx.strokeText(f.text, f.x, f.y - camY - rise);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - camY - rise);
    ctx.restore();
  }

  drawShield(ctx, player, camY) {
    const t = clamp(player.shieldTime / 10, 0, 1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = 26 + (1 - t) * 2 + Math.sin(this.time * 6) * 1.5;
    const g = ctx.createRadialGradient(
      player.x,
      player.y - camY,
      r * 0.6,
      player.x,
      player.y - camY,
      r * 1.4,
    );
    g.addColorStop(0, 'rgba(110,242,196,0)');
    g.addColorStop(0.7, `rgba(110,242,196,${0.18 + 0.12 * t})`);
    g.addColorStop(1, 'rgba(110,242,196,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(player.x, player.y - camY, r * 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(180,255,231,${0.25 + 0.25 * t})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(player.x, player.y - camY, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export { VIEW, lerp };
