// EKKO — entrar desde internet con un túnel de Cloudflare (gratis).
// En Cloudflare se crea el túnel y se copia su código; aquí se pega y EKKO baja "cloudflared" y lo mantiene corriendo.
// No hay que instalar nada más en el computador. El código se guarda aparte (data/tunnel.json) y nunca va a los celulares.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';

let DIR = '', FILE = '', BIN = '';
const DOWNLOAD = 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe';

export const tunnel = { on: false, status: 'off', error: null, url: '', hasToken: false, connections: 0 };
let saved = { token: '', url: '', on: false };
let child = null, retry = null, onChange = () => {};

const set = (o) => { Object.assign(tunnel, o); onChange(); };
function persist() { try { fs.writeFileSync(FILE, JSON.stringify(saved, null, 2)); } catch {} }

// el código que da Cloudflare puede venir solo, o dentro del comando completo que muestra la página
export function cleanToken(t) {
  const s = String(t || '').trim();
  const m = s.match(/eyJ[A-Za-z0-9_\-=+/.]{40,}/);
  return m ? m[0] : s.replace(/\s+/g, '');
}

export function initTunnel(dataDir, changed) {
  DIR = dataDir; FILE = path.join(DIR, 'tunnel.json'); BIN = path.join(DIR, 'cloudflared.exe');
  onChange = changed || onChange;
  try { saved = { ...saved, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch {}
  Object.assign(tunnel, { on: !!saved.on, url: saved.url || '', hasToken: !!saved.token });
  // si EKKO se reinició, el cloudflared anterior pudo quedar vivo: se cierra antes de abrir otro
  killOld().then(() => { if (saved.on && saved.token) start(); });
}

function killOld() {
  return new Promise((ok) => execFile('powershell.exe', ['-NoProfile', '-Command',
    `Get-Process cloudflared -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq '${BIN.replace(/'/g, "''")}' } | Stop-Process -Force`],
    { windowsHide: true, timeout: 15000 }, () => ok()));
}

async function download() {
  set({ status: 'downloading', error: null });
  const r = await fetch(DOWNLOAD, { redirect: 'follow' });
  if (!r.ok) throw new Error('No se pudo bajar el programa del túnel (¿hay internet?).');
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 5e6 || buf[0] !== 0x4d || buf[1] !== 0x5a) throw new Error('El programa del túnel llegó incompleto. Vuelve a intentarlo.');
  fs.writeFileSync(BIN + '.part', buf);
  fs.renameSync(BIN + '.part', BIN);
}

async function start() {
  clearTimeout(retry);
  if (child || !saved.on || !saved.token) return;
  try {
    if (!fs.existsSync(BIN)) await download();
  } catch (e) { set({ status: 'error', error: e.message }); retry = setTimeout(start, 60000); return; }
  set({ status: 'starting', error: null, connections: 0 });
  // el código va por variable de entorno, no en la línea de comando (así no se ve en el Administrador de tareas)
  child = spawn(BIN, ['tunnel', '--no-autoupdate', '--protocol', 'http2', 'run'], { windowsHide: true, env: { ...process.env, TUNNEL_TOKEN: saved.token } });
  let lastErr = '';
  const read = (d) => {
    for (const line of String(d).split('\n')) {
      if (/Registered tunnel connection/i.test(line)) set({ status: 'connected', error: null, connections: Math.min(4, tunnel.connections + 1) });
      else if (/Unregistered tunnel connection|Connection terminated/i.test(line)) set({ connections: Math.max(0, tunnel.connections - 1) });
      else if (/ERR/.test(line)) lastErr = line;
    }
  };
  child.stdout.on('data', read);
  child.stderr.on('data', read);
  child.on('exit', () => {
    child = null;
    if (!saved.on) return set({ status: 'off', connections: 0 });
    const bad = /token|Unauthorized|invalid/i.test(lastErr);
    set({ status: 'error', connections: 0, error: bad ? 'Cloudflare no aceptó el código del túnel. Cópialo otra vez desde Cloudflare.' : 'El túnel se cayó (¿se fue el internet?). Se vuelve a conectar solo.' });
    retry = setTimeout(start, bad ? 120000 : 10000);
  });
}

function stop() {
  clearTimeout(retry);
  if (child) { try { child.kill(); } catch {} child = null; }
  set({ status: 'off', connections: 0, error: null });
}

// guardar lo que se escribió en Ajustes: dirección, código (si se pegó uno nuevo) y encendido/apagado
export async function tunnelSave({ token, url, on }) {
  if (token !== undefined && String(token).trim()) saved.token = cleanToken(token);
  if (url !== undefined) {
    let u = String(url || '').trim().replace(/\/+$/, '');
    if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u;
    saved.url = u;
  }
  if (on !== undefined) saved.on = !!on;
  if (saved.on && !saved.token) { saved.on = false; persist(); throw new Error('Pega primero el código del túnel que da Cloudflare.'); }
  persist();
  Object.assign(tunnel, { on: saved.on, url: saved.url, hasToken: !!saved.token });
  if (child) stop();
  if (saved.on) start(); else set({ status: 'off' });
  return tunnel;
}
export function tunnelForget() { saved = { token: '', url: saved.url, on: false }; persist(); stop(); Object.assign(tunnel, { on: false, hasToken: false }); return tunnel; }
process.on('exit', () => { try { child?.kill(); } catch {} });
