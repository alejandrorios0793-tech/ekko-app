// Actualizaciones: EKKO busca en GitHub si hay una versión nueva y la instala con un botón.
// Solo en el EKKO público instalado (el instalador público trae server/update.json con el repositorio).
// Nunca se instala en vivo ni grabando: lo revisa quien llama a install().
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DATA_DIR } from './store.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const DIR = path.join(DATA_DIR, 'update');
const EVERY = 6 * 3600e3;

let repo = null;
try {
  const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', 'update.json'), 'utf8'));
  // solo en la copia instalada (la que trae su propio Node); en la carpeta de desarrollo no se actualiza
  if (/^[\w.-]+\/[\w.-]+$/.test(c.repo || '') && fs.existsSync(path.join(ROOT, 'runtime', 'node.exe'))) repo = c.repo;
} catch {}

const up = { enabled: !!repo, current: VERSION, latest: null, notes: '', checkedAt: 0, step: null, pct: 0, error: null };
let asset = null, onChange = () => {};
export const updateState = () => ({ ...up, available: !!up.latest && newer(up.latest, VERSION) });

function newer(a, b) {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
}

async function check() {
  if (!repo || up.step) return;
  try {
    const r = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers: { accept: 'application/vnd.github+json', 'user-agent': `EKKO/${VERSION}` }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error('GitHub respondió ' + r.status);
    const j = await r.json();
    const v = String(j.tag_name || '').replace(/^v/i, '');
    const a = (j.assets || []).find((x) => /^EKKO-Setup-[\d.]+\.exe$/i.test(x.name));
    if (!/^\d+\.\d+\.\d+$/.test(v) || !a) return;
    up.latest = v; asset = a;
    // las novedades: solo las viñetas de la lista, sin el resto del texto
    up.notes = String(j.body || '').split('\n').filter((l) => /^\s*-\s+/.test(l)).map((l) => l.replace(/^\s*-\s+/, '').trim()).slice(0, 6).join('\n');
    up.checkedAt = Date.now();
    onChange();
  } catch (e) { console.error('[EKKO] No se pudo revisar si hay una versión nueva:', e.message); }
}

export function startUpdateChecks(cb) {
  onChange = cb;
  if (!repo) return;
  // limpia instaladores viejos ya usados
  try { for (const f of fs.readdirSync(DIR)) if (f.endsWith('.exe') && !f.includes(VERSION)) fs.rmSync(path.join(DIR, f), { force: true }); } catch {}
  setTimeout(check, 30000);
  setInterval(check, EVERY).unref();
}

export async function checkNow() { await check(); return updateState(); }

// Descarga el instalador, revisa que llegó completo y lo abre en silencio. El instalador cierra EKKO,
// lo reemplaza (sin tocar data) y lo vuelve a abrir.
export async function install() {
  if (!repo) throw new Error('Esta copia de EKKO no se actualiza sola.');
  if (up.step) throw new Error('Ya se está actualizando.');
  if (!updateState().available || !asset) throw new Error('EKKO ya está al día.');
  up.step = 'download'; up.pct = 0; up.error = null; onChange();
  const file = path.join(DIR, asset.name);
  try {
    fs.mkdirSync(DIR, { recursive: true });
    const r = await fetch(asset.browser_download_url, { headers: { 'user-agent': `EKKO/${VERSION}` }, signal: AbortSignal.timeout(20 * 60000) });
    if (!r.ok || !r.body) throw new Error('La descarga falló (' + r.status + ').');
    const total = asset.size || Number(r.headers.get('content-length')) || 0;
    const hash = crypto.createHash('sha256'), out = fs.createWriteStream(file + '.part');
    let got = 0, last = 0;
    for await (const chunk of r.body) {
      hash.update(chunk); got += chunk.length;
      if (!out.write(chunk)) await new Promise((res) => out.once('drain', res));
      const pct = total ? Math.floor((got / total) * 100) : 0;
      if (pct !== last) { last = pct; up.pct = pct; onChange(); }
    }
    await new Promise((res, rej) => out.end((e) => (e ? rej(e) : res())));
    if (asset.size && got !== asset.size) throw new Error('La descarga llegó incompleta. Intenta otra vez.');
    const want = String(asset.digest || '').replace(/^sha256:/, '');
    if (want && hash.digest('hex') !== want) throw new Error('El archivo descargado no coincide. Intenta otra vez.');
    fs.renameSync(file + '.part', file);
  } catch (e) {
    try { fs.rmSync(file + '.part', { force: true }); } catch {}
    up.step = null; up.error = e.name === 'TimeoutError' ? 'La descarga tardó demasiado. Revisa el internet e intenta otra vez.' : e.message; onChange();
    throw new Error(up.error);
  }
  up.step = 'install'; up.pct = 100; onChange();
  if (process.env.EKKO_UPDATE_NO_RUN) return; // solo para pruebas: descarga y revisa, pero no instala
  const logFile = path.join(DATA_DIR, 'logs', 'actualizacion.log');
  const p = spawn(file, ['/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', '/RELANZAR=1', `/LOG=${logFile}`], { detached: true, stdio: 'ignore', windowsHide: true });
  p.on('error', (e) => { up.step = null; up.error = 'No se pudo abrir el instalador: ' + e.message; onChange(); });
  p.unref();
  // si a los 4 minutos EKKO sigue abierto, el instalador no pudo terminar
  setTimeout(() => { up.step = null; up.error = 'La actualización no terminó. Cierra EKKO e instala la versión nueva desde panca.studio/ekko.'; onChange(); }, 4 * 60000).unref();
}
