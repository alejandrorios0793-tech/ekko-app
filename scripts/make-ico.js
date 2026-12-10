// Genera public/icons/ekko.ico (16, 32, 48 y 256 px) a partir del logo: node scripts/make-ico.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = PNG.sync.read(fs.readFileSync(path.join(ROOT, 'public', 'icons', 'icon-512.png')));
// el logo viene sobre fondo negro: el negro se vuelve transparente (bordes suaves) para que no se vea un cuadro
for (let i = 0; i < src.data.length; i += 4) {
  const m = Math.max(src.data[i], src.data[i + 1], src.data[i + 2]);
  const a = Math.max(0, Math.min(1, (m - 14) / 46));
  if (a < 1) for (let c = 0; c < 3; c++) src.data[i + c] = a ? Math.min(255, Math.round(src.data[i + c] / a)) : 0;
  src.data[i + 3] = Math.round(a * 255);
}
// también para la pestaña y la barra de tareas
fs.writeFileSync(path.join(ROOT, 'public', 'icons', 'logo-256.png'), resize(src, 256));

// reducción por promedio de área (se ve nítido en tamaños pequeños)
function resize(img, size) {
  const out = new PNG({ width: size, height: size });
  const k = img.width / size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const acc = [0, 0, 0, 0];
    let n = 0;
    for (let yy = Math.floor(y * k); yy < Math.floor((y + 1) * k); yy++) for (let xx = Math.floor(x * k); xx < Math.floor((x + 1) * k); xx++) {
      const i = (yy * img.width + xx) * 4;
      const a = img.data[i + 3];
      for (let c = 0; c < 3; c++) acc[c] += img.data[i + c] * a; // con el alfa, para que los bordes no queden oscuros
      acc[3] += a;
      n++;
    }
    const o = (y * size + x) * 4;
    for (let c = 0; c < 3; c++) out.data[o + c] = acc[3] ? Math.round(acc[c] / acc[3]) : 0;
    out.data[o + 3] = Math.round(acc[3] / n);
  }
  return PNG.sync.write(out);
}

const sizes = [256, 48, 32, 16];
const pngs = sizes.map((s) => resize(src, s));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
sizes.forEach((s, i) => {
  const e = 6 + 16 * i;
  head.writeUInt8(s >= 256 ? 0 : s, e); head.writeUInt8(s >= 256 ? 0 : s, e + 1);
  head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(pngs[i].length, e + 8); head.writeUInt32LE(offset, e + 12);
  offset += pngs[i].length;
});
fs.writeFileSync(path.join(ROOT, 'public', 'icons', 'ekko.ico'), Buffer.concat([head, ...pngs]));
console.log('public/icons/ekko.ico listo');
