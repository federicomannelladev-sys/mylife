// Genera le icone PNG della PWA senza dipendenze esterne.
// Uso: npm run icons
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// ---------- PNG encoder ----------
const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * stride] = 0; // filtro "None"
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- Disegno icona ----------
const TOP = [20, 184, 166]; // #14B8A6
const BOTTOM = [13, 118, 110]; // #0D766E
const GLYPH_HALF_WIDTH = 0.0425;
const GLYPH_SEGMENTS = [
  [0.27, 0.71, 0.27, 0.33],
  [0.27, 0.33, 0.5, 0.56],
  [0.5, 0.56, 0.73, 0.33],
  [0.73, 0.33, 0.73, 0.71],
];

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function sampleIcon(u, v, rounded) {
  if (rounded) {
    const r = 0.225;
    const qx = Math.abs(u - 0.5) - (0.5 - r);
    const qy = Math.abs(v - 0.5) - (0.5 - r);
    const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
    if (outside > 0) return [0, 0, 0, 0];
  }
  const t = Math.min(1, Math.max(0, v));
  const color = TOP.map((top, i) => top + (BOTTOM[i] - top) * t);
  let distance = Infinity;
  for (const [ax, ay, bx, by] of GLYPH_SEGMENTS) {
    distance = Math.min(distance, distToSegment(u, v, ax, ay, bx, by));
  }
  if (distance <= GLYPH_HALF_WIDTH) return [255, 255, 255, 255];
  return [color[0], color[1], color[2], 255];
}

function renderIcon(size, rounded) {
  const SS = 5;
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let alphaSum = 0;
      for (let sy = 0; sy < SS; sy += 1) {
        for (let sx = 0; sx < SS; sx += 1) {
          const u = (x + (sx + 0.5) / SS) / size;
          const v = (y + (sy + 0.5) / SS) / size;
          const [sr, sg, sb, sa] = sampleIcon(u, v, rounded);
          if (sa === 0) continue;
          const w = sa / 255;
          r += sr * w;
          g += sg * w;
          b += sb * w;
          alphaSum += sa;
        }
      }
      const index = (y * size + x) * 4;
      if (alphaSum > 0) {
        const weight = alphaSum / 255;
        out[index] = Math.round(r / weight);
        out[index + 1] = Math.round(g / weight);
        out[index + 2] = Math.round(b / weight);
        out[index + 3] = Math.round(alphaSum / (SS * SS));
      }
    }
  }
  return encodePng(size, size, out);
}

// ---------- Output ----------
const targets = [
  { file: 'public/icons/icon-192.png', size: 192, rounded: true },
  { file: 'public/icons/icon-512.png', size: 512, rounded: true },
  { file: 'public/icons/icon-maskable-512.png', size: 512, rounded: false },
  { file: 'public/apple-touch-icon.png', size: 180, rounded: false },
];

for (const { file, size, rounded } of targets) {
  const target = resolve(root, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, renderIcon(size, rounded));
  console.log(`Icona generata: ${file} (${size}x${size})`);
}
