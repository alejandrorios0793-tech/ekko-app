// EKKO — supervisor: arranca el servidor, lo vuelve a abrir si se cae y abre el panel.
// Uso: node server/launcher.js [--startup]   (EKKO.vbs lo abre sin la ventana negra)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const LOGS = path.join(DATA, 'logs');
const PORT = Number(process.env.EKKO_PORT || 7777);
const URL = `http://localhost:${PORT}`;
const RESTART_CODE = 75;
const atStartup = process.argv.includes('--startup');
const afterUpdate = process.argv.includes('--actualizado');
fs.mkdirSync(LOGS, { recursive: true });

// registro en data/logs/ekko.log (se reinicia al pasar de 5 MB)
const LOG = path.join(LOGS, 'ekko.log');
try { if (fs.statSync(LOG).size > 5 * 1024 * 1024) fs.renameSync(LOG, LOG + '.1'); } catch {}
const log = (msg) => { const line = `[${new Date().toLocaleString('es')}] ${msg}\n`; process.stdout.write(line); try { fs.appendFileSync(LOG, line); } catch {} };

const alive = () => new Promise((res) => {
  const r = http.get(URL + '/manifest.webmanifest', { timeout: 1500 }, (s) => { s.resume(); res(true); });
  r.on('error', () => res(false)); r.on('timeout', () => { r.destroy(); res(false); });
});

// Abre el panel como una ventana propia (Edge en modo app); si no hay Edge, el navegador normal
function openPanel() {
  const edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
  const p = edge
    ? spawn(edge, [`--app=${URL}`, '--window-size=1400,900', '--no-first-run'], { detached: true, stdio: 'ignore' })
    : spawn('cmd', ['/c', 'start', '', URL], { detached: true, stdio: 'ignore', windowsHide: true });
  p.on('error', () => {});
  p.unref();
}

let crashes = [];
let opened = false;
function start() {
  const child = spawn(process.execPath, [path.join(ROOT, 'server', 'index.js')], { cwd: ROOT, env: { ...process.env, EKKO_SUPERVISED: '1' }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  // todo lo que dice el servidor va al registro (y a la ventana, si EKKO se abrió con EKKO.bat)
  const tee = (d) => { process.stdout.write(d); try { fs.appendFileSync(LOG, d); } catch {} };
  child.stdout.on('data', tee); child.stderr.on('data', tee);
  log(`EKKO iniciado (proceso ${child.pid}).`);
  if (!opened && !process.env.EKKO_NO_PANEL) {
    opened = true;
    // se abre el panel apenas el servidor responde
    const t0 = Date.now();
    const panelOpen = () => new Promise((res) => {
      const r = http.get(URL + '/api/panel', { timeout: 1500 }, (s) => { let b = ''; s.on('data', (d) => (b += d)); s.on('end', () => { try { res(JSON.parse(b).local > 0); } catch { res(false); } }); });
      r.on('error', () => res(false)); r.on('timeout', () => { r.destroy(); res(false); });
    });
    // después de una actualización el panel que estaba abierto se reconecta solo: se espera un poco antes de abrir otro
    const show = async () => { if (afterUpdate) { await new Promise((r) => setTimeout(r, 12000)); if (await panelOpen()) return log('EKKO actualizado.'); } openPanel(); };
    const wait = async () => { if (await alive()) return show(); if (Date.now() - t0 < 30000) setTimeout(wait, 500); };
    setTimeout(wait, 500);
  }
  child.on('exit', (code, signal) => {
    if (code === RESTART_CODE) { log('Reiniciando EKKO…'); return start(); }
    if (code === 0) { log('EKKO se cerró.'); process.exit(0); }
    // se cayó: se vuelve a abrir. Si se cae muchas veces seguidas, espera más entre intentos.
    const now = Date.now();
    crashes = crashes.filter((t) => now - t < 60000).concat(now);
    const delay = crashes.length > 4 ? 30000 : 2000;
    log(`EKKO se cerró inesperadamente (código ${code ?? signal}). Se vuelve a abrir en ${delay / 1000} s.`);
    setTimeout(start, delay);
  });
}

(async () => {
  // si EKKO ya está abierto, solo se muestra el panel
  if (await alive()) {
    // abre OBS si estaba cerrado y muestra el panel
    await new Promise((res) => { const r = http.get(URL + '/api/wake', { timeout: 15000 }, (s) => { s.resume(); s.on('end', res); }); r.on('error', res); r.on('timeout', () => { r.destroy(); res(); }); });
    openPanel(); log('EKKO ya estaba abierto: se mostró el panel.'); process.exit(0);
  }
  if (atStartup) log('Inicio con Windows.');
  start();
})();
