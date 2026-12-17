/**
 * Gera build/icon.png (512x512) sem dependências: fundo grafite arredondado,
 * arco verde (o dia) e uma seta clara (o primeiro passo). Rode: node build/make-icon.cjs
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const N = 512, SS = 4; // 4x4 supersampling para bordas suaves
const BG = [16, 22, 28], ACC = [111, 207, 151], FG = [229, 233, 238];

function inRoundRect(x, y) {
  const r = 112, m = 0;
  const cx = Math.min(Math.max(x, m + r), N - m - r), cy = Math.min(Math.max(y, m + r), N - m - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r && x >= m && x <= N - m && y >= m && y <= N - m;
}
// Distância até um segmento.
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
const S = N / 32; // mesma geometria do SVG (viewBox 32)
function inArc(x, y) {
  const cx = 16 * S, cy = 16 * S, R = 12 * S, w = 1.6 * S;
  const d = Math.hypot(x - cx, y - cy);
  // ângulo: arco aberto entre ~ -10° (direita) e ~ -55° (canto superior direito)
  let a = Math.atan2(y - cy, x - cx) * 180 / Math.PI; // -180..180, y para baixo
  const open = a < -2 && a > -58;
  if (Math.abs(d - R) <= w && !open) return true;
  // pontas arredondadas
  const ends = [[-2, R], [-58, R]].map(([deg]) => [cx + R * Math.cos(deg * Math.PI / 180), cy + R * Math.sin(deg * Math.PI / 180)]);
  return ends.some(([ex, ey]) => Math.hypot(x - ex, y - ey) <= w);
}
function inChevron(x, y) {
  const w = 1.6 * S;
  return segDist(x, y, 13 * S, 11 * S, 19 * S, 16 * S) <= w || segDist(x, y, 19 * S, 16 * S, 13 * S, 21 * S) <= w;
}

const raw = Buffer.alloc((N * 4 + 1) * N);
for (let y = 0; y < N; y++) {
  raw[y * (N * 4 + 1)] = 0;
  for (let x = 0; x < N; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const px = x + (sx + 0.5) / SS, py = y + (sy + 0.5) / SS;
      if (!inRoundRect(px, py)) continue;
      const c = inChevron(px, py) ? FG : inArc(px, py) ? ACC : BG;
      r += c[0]; g += c[1]; b += c[2]; a += 255;
    }
    const n = SS * SS, i = y * (N * 4 + 1) + 1 + x * 4;
    const cov = a / 255;
    raw[i] = cov ? r / cov : 0; raw[i + 1] = cov ? g / cov : 0; raw[i + 2] = cov ? b / cov : 0; raw[i + 3] = a / n;
  }
}

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(N, 0); ihdr.writeUInt32BE(N, 4); ihdr[8] = 8; ihdr[9] = 6;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
]);
fs.writeFileSync(path.join(__dirname, 'icon.png'), png);
console.log('icon.png gerado');
