// Genera los íconos PNG de EKKO (sin dependencias): node scripts/make-icons.js
import fs from 'node:fs';
import zlib from 'node:zlib';

function png(size, file, maskable) {
  const px = Buffer.alloc(size * size * 4);
  const c = size / 2;
  const a = [139, 123, 255], b = [79, 209, 255], bg = [10, 13, 22];
  const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const s = maskable ? 0.78 : 1; // zona segura para íconos adaptables
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (x + 0.5 - c) / (c * s), dy = (y + 0.5 - c) / (c * s);
    const r = Math.hypot(dx, dy);
    const g = Math.min(1, Math.max(0, (dx + dy + 1.4) / 2.8));
    const grad = a.map((v, i) => v + (b[i] - v) * g);
    let col = [...bg], alpha = 1;
    // anillos de eco
    for (const [rr, w, o] of [[0.84, 0.035, 0.35], [0.68, 0.04, 0.6]]) {
      const k = 1 - smooth(w * 0.5, w, Math.abs(r - rr));
      col = col.map((v, i) => v + (grad[i] - v) * k * o);
    }
    const disc = 1 - smooth(0.46, 0.48, r);
    col = col.map((v, i) => v + (grad[i] - v) * disc);
    // letra E
    const ex = dx, ey = dy;
    const inE = (ex > -0.17 && ex < 0.17 && ey > -0.22 && ey < 0.22) && !(ex > -0.08 && (Math.abs(ey + 0.105) < 0.045 || Math.abs(ey - 0.105) < 0.045));
    if (inE) col = [...bg];
    if (!maskable) { // esquinas redondeadas
      const q = 0.22, m = 1 - q;
      const qx = Math.max(Math.abs((x + 0.5 - c) / c) - m, 0), qy = Math.max(Math.abs((y + 0.5 - c) / c) - m, 0);
      alpha = 1 - smooth(q - 0.01, q + 0.01, Math.hypot(qx, qy));
    }
    const o = (y * size + x) * 4;
    px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = Math.round(alpha * 255);
  }
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) { raw[y * (size * 4 + 1)] = 0; px.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4); }
  const crcT = Array.from({ length: 256 }, (_, n) => { let k = n; for (let i = 0; i < 8; i++) k = k & 1 ? 0xedb88320 ^ (k >>> 1) : k >>> 1; return k >>> 0; });
  const crc = (buf) => { let k = 0xffffffff; for (const v of buf) k = crcT[(k ^ v) & 255] ^ (k >>> 8); return (k ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([l, td, cr]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}

const dir = new URL('../public/icons/', import.meta.url);
fs.mkdirSync(dir, { recursive: true });
png(192, new URL('icon-192.png', dir), false);
png(512, new URL('icon-512.png', dir), false);
png(512, new URL('maskable-512.png', dir), true);
console.log('Íconos generados');
