import { BANDS } from '../config/constants.js';

/** Parse #rrggbb → [r,g,b]. */
export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function rgbToCss([r, g, b], a = 1) {
  return a >= 1 ? `rgb(${r | 0},${g | 0},${b | 0})` : `rgba(${r | 0},${g | 0},${b | 0},${a})`;
}

export function mix(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToCss([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
}

export function mixHex(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const c = (i) => Math.round(A[i] + (B[i] - A[i]) * t);
  return `#${[c(0), c(1), c(2)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (t) => t * t * (3 - 2 * t);

/** Deterministic 0..1 hash for procedural decoration. */
export function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Sky palette for an altitude in metres, blending between bands. */
export function skyColors(altMetres) {
  let i = 0;
  while (i < BANDS.length - 1 && altMetres >= BANDS[i + 1].at) i += 1;
  const cur = BANDS[i];
  const next = BANDS[Math.min(i + 1, BANDS.length - 1)];
  const span = Math.max(1, next.at - cur.at);
  const t = cur === next ? 0 : smoothstep(clamp((altMetres - cur.at) / span, 0, 1));
  return {
    name: t > 0.5 ? next.name : cur.name,
    top: mixHex(cur.top, next.top, t),
    bottom: mixHex(cur.bottom, next.bottom, t),
    bandIndex: i,
    /** 0 (day) → 1 (deep night), used to fade stars in. */
    night: clamp((altMetres - 900) / 1400, 0, 1),
  };
}

/** UI accent per band, used by HUD chrome. */
export const UI = Object.freeze({
  ink: '#0b1030',
  paper: '#f4f8ff',
  mint: '#6ef2c4',
  sky: '#59c8ff',
  sun: '#ffd166',
  rose: '#ff7ba8',
  violet: '#9d8bff',
});
