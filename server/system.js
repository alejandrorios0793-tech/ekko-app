// EKKO — que funcione solo: abrir OBS, arrancar con Windows, accesos directos y copia de seguridad
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DATA_DIR } from './store.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isWin = process.platform === 'win32';
const run = (file, args, opts = {}) => new Promise((res) => execFile(file, args, { windowsHide: true, timeout: 120000, maxBuffer: 1 << 24, ...opts }, (err, stdout, stderr) => res({ err, out: String(stdout || ''), errOut: String(stderr || '') })));
const ps = (script) => run('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script]);
const psq = (s) => `'${String(s).replace(/'/g, "''")}'`;

// ---------------------------------------------------------------- OBS
let obsExe;
export async function findObs() {
  if (obsExe !== undefined) return obsExe;
  obsExe = null;
  if (!isWin) return null;
  const tries = [];
  for (const key of ['HKLM\\SOFTWARE\\OBS Studio', 'HKLM\\SOFTWARE\\WOW6432Node\\OBS Studio', 'HKCU\\SOFTWARE\\OBS Studio']) {
    const { out } = await run('reg', ['query', key, '/ve']);
    const m = out.match(/REG_SZ\s+(.+)/);
    if (m) tries.push(path.join(m[1].trim(), 'bin', '64bit', 'obs64.exe'));
  }
  tries.push('C:\\Program Files\\obs-studio\\bin\\64bit\\obs64.exe');
  obsExe = tries.find((p) => fs.existsSync(p)) || null;
  return obsExe;
}

export async function obsRunning() {
  if (!isWin) return false;
  const { out } = await run('tasklist', ['/FI', 'IMAGENAME eq obs64.exe', '/NH']);
  return /obs64\.exe/i.test(out);
}

// Abre OBS (sin el aviso de "OBS no se cerró bien", para que no se quede esperando un clic)
export async function launchObs() {
  const exe = await findObs();
  if (!exe) throw new Error('No encontré OBS en este computador. Instálalo desde obsproject.com.');
  if (await obsRunning()) return false;
  const p = spawn(exe, ['--disable-shutdown-check'], { cwd: path.dirname(exe), detached: true, stdio: 'ignore', windowsHide: false });
  p.unref();
  return true;
}

// ---------------------------------------------------------------- arrancar con Windows y accesos directos
const startupDir = () => path.join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup');
const STARTUP_LNK = () => path.join(startupDir(), 'EKKO.lnk');
const VBS = path.join(ROOT, 'EKKO.vbs');
const ICO = path.join(ROOT, 'public', 'icons', 'ekko.ico');

// .ico con la imagen PNG adentro (Windows lo acepta desde Vista)
function ensureIco() {
  if (fs.existsSync(ICO)) return ICO;
  const png = fs.readFileSync(path.join(ROOT, 'public', 'icons', 'icon-192.png'));
  const h = Buffer.alloc(22);
  h.writeUInt16LE(0, 0); h.writeUInt16LE(1, 2); h.writeUInt16LE(1, 4);
  h.writeUInt8(192, 6); h.writeUInt8(192, 7); h.writeUInt8(0, 8); h.writeUInt8(0, 9);
  h.writeUInt16LE(1, 10); h.writeUInt16LE(32, 12); h.writeUInt32LE(png.length, 14); h.writeUInt32LE(22, 18);
  fs.writeFileSync(ICO, Buffer.concat([h, png]));
  return ICO;
}

// instalado: EKKO.exe (con el logo); desde la carpeta del proyecto: EKKO.vbs
const EXE = path.join(ROOT, 'EKKO.exe');
async function makeShortcut(lnk, args = '') {
  ensureIco();
  const target = fs.existsSync(EXE)
    ? `$s.TargetPath=${psq(EXE)};$s.Arguments=${psq(args)};`
    : `$s.TargetPath=${psq(path.join(process.env.WINDIR || 'C:\\Windows', 'System32', 'wscript.exe'))};$s.Arguments=${psq(`"${VBS}" ${args}`.trim())};`;
  const r = await ps(`$s=(New-Object -ComObject WScript.Shell).CreateShortcut(${psq(lnk)});${target}$s.WorkingDirectory=${psq(ROOT)};$s.IconLocation=${psq(ICO)};$s.Description='EKKO - transmisiones de la iglesia';$s.Save()`);
  if (r.err) throw new Error('No pude crear el acceso directo: ' + (r.errOut.trim() || r.err.message));
}

export const startWithWindows = () => isWin && fs.existsSync(STARTUP_LNK());
export async function setStartWithWindows(on) {
  if (!isWin) throw new Error('Solo disponible en Windows.');
  if (on) await makeShortcut(STARTUP_LNK(), '--startup');
  else fs.rmSync(STARTUP_LNK(), { force: true });
  return startWithWindows();
}

async function desktopDir() {
  const { out } = await ps('[Environment]::GetFolderPath("Desktop")');
  return out.trim() || path.join(os.homedir(), 'Desktop');
}
export async function desktopShortcut() {
  const lnk = path.join(await desktopDir(), 'EKKO.lnk');
  await makeShortcut(lnk);
  return lnk;
}
export async function hasDesktopShortcut() {
  if (!isWin) return false;
  return fs.existsSync(path.join(await desktopDir(), 'EKKO.lnk'));
}

// ---------------------------------------------------------------- copia de seguridad (todo en un .zip)
// Se guarda: configuración, proyección, perfiles, cultos guardados y los archivos subidos.
// No se guarda: la caché de la Biblia ni el perfil del navegador del proyector (se rehacen solos).
const SKIP = new Set(['bible', 'projector-browser', 'thumb-browser', 'clips-preview', 'backup-tmp', 'logs']);
export async function makeBackup() {
  const tmp = path.join(os.tmpdir(), `ekko-backup-${Date.now()}`);
  fs.mkdirSync(tmp, { recursive: true });
  const items = fs.readdirSync(DATA_DIR).filter((f) => !SKIP.has(f) && !f.endsWith('.tmp'));
  for (const f of items) fs.cpSync(path.join(DATA_DIR, f), path.join(tmp, f), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'ekko-backup.json'), JSON.stringify({ app: 'EKKO', made: new Date().toISOString(), host: os.hostname() }, null, 2));
  const zip = tmp + '.zip';
  const r = await ps(`Compress-Archive -Path (Join-Path ${psq(tmp)} '*') -DestinationPath ${psq(zip)} -Force`);
  fs.rmSync(tmp, { recursive: true, force: true });
  if (r.err || !fs.existsSync(zip)) throw new Error('No pude crear la copia de seguridad: ' + (r.errOut.trim() || r.err?.message || ''));
  return zip;
}

// Revisa el .zip y lo deja listo en data/backup-tmp; el supervisor (launcher.js) lo pone en su lugar al reiniciar
const PENDING = path.join(DATA_DIR, 'backup-tmp');
export async function stageRestore(zipFile) {
  fs.rmSync(PENDING, { recursive: true, force: true });
  const r = await ps(`Expand-Archive -Path ${psq(zipFile)} -DestinationPath ${psq(PENDING)} -Force`);
  fs.rmSync(zipFile, { force: true });
  if (r.err) { fs.rmSync(PENDING, { recursive: true, force: true }); throw new Error('Ese archivo no es una copia de EKKO (no se pudo abrir).'); }
  if (!fs.existsSync(path.join(PENDING, 'ekko-backup.json')) || !fs.existsSync(path.join(PENDING, 'config.json'))) {
    fs.rmSync(PENDING, { recursive: true, force: true });
    throw new Error('Ese archivo no es una copia de seguridad de EKKO.');
  }
  try { JSON.parse(fs.readFileSync(path.join(PENDING, 'config.json'), 'utf8')); } catch {
    fs.rmSync(PENDING, { recursive: true, force: true });
    throw new Error('La copia de seguridad está dañada.');
  }
  return JSON.parse(fs.readFileSync(path.join(PENDING, 'ekko-backup.json'), 'utf8'));
}

// ¿EKKO corre bajo el supervisor (se puede reiniciar solo)?
export const supervised = () => process.env.EKKO_SUPERVISED === '1';
export const RESTART_CODE = 75;
