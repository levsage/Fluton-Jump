/**
 * Generates the PWA icons (192, 512, maskable) as PNGs — pure Node, no deps.
 * Draws Fluton as a soft cloud puff on a night-sky gradient.
 *
 *   npm run icons
 */
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, '../public/icons');

const crcTable = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i += 1) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const mix = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Signed distance to a circle (negative inside). */
const sdCircle = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;

function drawIcon(size, { maskable = false } = {}) {
  const buf = Buffer.alloc(size * size * 4);
  const S = size;
  const unit = S / 100;
  // For maskable icons keep the art inside the safe 80% circle.
  const scale = maskable ? 0.76 : 1;

  // Cloud puff composed of overlapping circles (in 0..100 space).
  const puffs = [
    [50, 58, 26],
    [33, 52, 15],
    [67, 51, 14],
    [30, 66, 12],
    [70, 66, 13],
    [50, 40, 14],
  ];

  for (let py = 0; py < S; py += 1) {
    for (let px = 0; px < S; px += 1) {
      const u = (px / S) * 100;
      const v = (py / S) * 100;
      const cu = 50 + (u - 50) / scale;
      const cv = 54 + (v - 54) / scale;

      // Background: night sky gradient with a soft mint glow top-left.
      const t = clamp01(v / 100);
      let r = mix(11, 22, t);
      let g = mix(16, 32, t);
      let b = mix(48, 74, t);
      const glow = Math.max(0, 1 - Math.hypot(cu - 30, cv - 24) / 78);
      r += 40 * glow;
      g += 70 * glow;
      b += 90 * glow;

      // Stars
      const star = (a, c, s) => {
        const d = Math.hypot(cu - a, cv - c);
        return d < s ? (1 - d / s) * 0.9 : 0;
      };
      const sAmt = star(78, 26, 1.4) + star(24, 82, 1.1) + star(86, 70, 0.9) + star(16, 30, 0.8);
      r += 220 * sAmt;
      g += 230 * sAmt;
      b += 255 * sAmt;

      // Halo behind the puff
      const halo = Math.max(0, 1 - Math.hypot(cu - 50, cv - 58) / 56);
      r += 20 * halo ** 2;
      g += 70 * halo ** 2;
      b += 100 * halo ** 2;

      // Puff body (union of circles → smooth min via min of distances)
      let d = Infinity;
      for (const [cx, cy, cr] of puffs) d = Math.min(d, sdCircle(cu, cv, cx, cy, cr));
      if (d < 0) {
        // Vertical gradient #ffffff → #a8e6ff → #59c8ff
        const local = clamp01((cv - 34) / 46);
        let pr = mix(255, 89, local);
        let pg = mix(255, 200, local);
        let pb = mix(255, 255, local);
        // Inner shadow at the bottom for roundness
        const shade = clamp01((cv - 62) / 22) * 0.35;
        pr = mix(pr, 40, shade);
        pg = mix(pg, 120, shade);
        pb = mix(pb, 190, shade);
        const edge = clamp01(-d / (4 * unit));
        r = mix(r, pr, clamp01(edge + 0.15) * 1.2);
        g = mix(g, pg, clamp01(edge + 0.15) * 1.2);
        b = mix(b, pb, clamp01(edge + 0.15) * 1.2);
      } else if (d < 2.2 * unit) {
        const k = 1 - d / (2.2 * unit);
        r += 90 * k;
        g += 130 * k;
        b += 150 * k;
      }

      // Eyes
      for (const ex of [44, 57]) {
        const ed = sdCircle(cu, cv, ex, 57, 4.1);
        if (ed < 0) {
          r = 255;
          g = 255;
          b = 255;
        }
        const pd = sdCircle(cu, cv, ex + 0.4, 58.2, 2.2);
        if (pd < 0) {
          r = 18;
          g = 32;
          b = 64;
        }
      }
      // Smile
      const smileD = Math.abs(Math.hypot(cu - 50, cv - 60) - 5.4);
      if (smileD < 0.9 && cv > 62 && cv < 68) {
        r = 18;
        g = 32;
        b = 64;
      }
      // Cheeks
      for (const cx of [37, 63]) {
        const cd = sdCircle(cu, cv, cx, 65, 2.6);
        if (cd < 1.4) {
          const k = 1 - clamp01(cd / 1.4);
          r = mix(r, 255, k * 0.45);
          g = mix(g, 179, k * 0.4);
          b = mix(b, 201, k * 0.4);
        }
      }

      const i = (py * S + px) * 4;
      buf[i] = Math.round(clamp01(r / 255) * 255);
      buf[i + 1] = Math.round(clamp01(g / 255) * 255);
      buf[i + 2] = Math.round(clamp01(b / 255) * 255);
      buf[i + 3] = 255;
    }
  }
  return encodePng(S, S, buf);
}

mkdirSync(outDir, { recursive: true });
const outputs = [
  ['icon-192.png', 192, {}],
  ['icon-512.png', 512, {}],
  ['maskable-512.png', 512, { maskable: true }],
  ['apple-touch-icon.png', 180, {}],
];

for (const [name, size, opts] of outputs) {
  const png = drawIcon(size, opts);
  writeFileSync(resolve(outDir, name), png);
  console.log(`wrote public/icons/${name} (${(png.length / 1024).toFixed(1)} kB)`);
}
