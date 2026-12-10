// Salud del equipo, prueba de red, conectividad con plataformas y utilidades del sistema
import os from 'node:os';
import fs from 'node:fs';
import net from 'node:net';
import { execFile } from 'node:child_process';

// ---------------------------------------------------------------- GPU (NVIDIA) y memoria
let gpu = null;
let hasNvidia = true;
function pollGpu() {
  if (!hasNvidia) return;
  execFile('nvidia-smi', ['--query-gpu=name,utilization.gpu,utilization.encoder,memory.used,memory.total,temperature.gpu', '--format=csv,noheader,nounits'], { timeout: 4000, windowsHide: true }, (err, out) => {
    if (err) { hasNvidia = false; gpu = null; return; }
    const [name, util, enc, used, total, temp] = out.trim().split('\n')[0].split(',').map((s) => s.trim());
    gpu = { name, util: +util, encoder: +enc, memUsed: +used, memTotal: +total, temp: +temp };
  });
}
setInterval(pollGpu, 4000);
pollGpu();

export function system() {
  return {
    gpu,
    memUsedPct: Math.round((1 - os.freemem() / os.totalmem()) * 100),
    memTotalGB: Math.round(os.totalmem() / 1073741824),
  };
}

export function diskFree(dir) {
  try { const s = fs.statfsSync(dir); return Math.round((s.bavail * s.bsize) / 1073741824); } catch { return null; }
}

// ---------------------------------------------------------------- conectividad
export function tcpCheck(urlStr, timeout = 5000) {
  return new Promise((resolve) => {
    let u;
    try { u = new URL(urlStr); } catch { return resolve({ ok: false, error: 'Revisa la dirección del servidor en Transmisión' }); }
    const port = Number(u.port) || (u.protocol === 'rtmps:' ? 443 : 1935);
    const t0 = Date.now();
    const sock = net.connect({ host: u.hostname, port, timeout });
    sock.once('connect', () => { sock.destroy(); resolve({ ok: true, ms: Date.now() - t0 }); });
    sock.once('timeout', () => { sock.destroy(); resolve({ ok: false, error: 'No responde: revisa el internet' }); });
    sock.once('error', (e) => resolve({ ok: false, error: e.code === 'ENOTFOUND' ? 'No se encuentra: revisa el internet o la dirección' : e.code || e.message }));
  });
}

// ---------------------------------------------------------------- prueba de red (bajo demanda)
const CF = 'https://speed.cloudflare.com';
async function latency(n = 10) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t0 = performance.now();
    try { await fetch(`${CF}/__down?bytes=0`, { cache: 'no-store', signal: AbortSignal.timeout(4000) }); out.push(performance.now() - t0); } catch { out.push(null); }
  }
  const ok = out.filter((x) => x != null);
  if (!ok.length) throw new Error('No hay internet. Revisa el cable de red o el Wi-Fi del computador.');
  ok.sort((a, b) => a - b);
  const med = ok[Math.floor(ok.length / 2)];
  const jitter = ok.slice(1).reduce((s, v, i) => s + Math.abs(v - ok[i]), 0) / Math.max(1, ok.length - 1);
  return { ping: Math.round(med), jitter: Math.round(jitter), loss: Math.round(((n - ok.length) / n) * 100) };
}

async function upload(seconds = 8, parallel = 4) {
  const chunk = Buffer.alloc(2 * 1024 * 1024, 7);
  const end = Date.now() + seconds * 1000;
  let bytes = 0;
  const samples = [];
  const t0 = Date.now();
  const worker = async () => {
    while (Date.now() < end) {
      try {
        await fetch(`${CF}/__up`, { method: 'POST', body: chunk, headers: { 'content-type': 'application/octet-stream' }, signal: AbortSignal.timeout(15000) });
        bytes += chunk.length;
        samples.push({ t: Date.now(), b: bytes });
      } catch { await new Promise((r) => setTimeout(r, 300)); }
    }
  };
  await Promise.all(Array.from({ length: parallel }, worker));
  const secs = (Date.now() - t0) / 1000;
  const mbps = (bytes * 8) / secs / 1e6;
  // estabilidad: compara la velocidad en tres tramos de la prueba
  const third = (Date.now() - t0) / 3;
  const parts = [0, 1, 2].map((k) => {
    const a = samples.filter((s) => s.t - t0 <= third * k).pop()?.b || 0;
    const b = samples.filter((s) => s.t - t0 <= third * (k + 1)).pop()?.b || 0;
    return b - a;
  });
  const mx = Math.max(...parts), mn = Math.min(...parts);
  return { mbps: Math.round(mbps * 10) / 10, stability: mx ? Math.round((mn / mx) * 100) : 0 };
}

const LADDER = [
  { label: '1080p 30fps', w: 1920, h: 1080, kbps: 6000 },
  { label: '1080p 30fps (ligero)', w: 1920, h: 1080, kbps: 4500 },
  { label: '720p 30fps', w: 1280, h: 720, kbps: 3500 },
  { label: '720p 30fps (ligero)', w: 1280, h: 720, kbps: 2500 },
  { label: '480p 30fps', w: 854, h: 480, kbps: 1200 },
];

// Cuánto se sube según el modo: en multistream cada plataforma recibe su propia copia
export function recommend(uploadMbps, stability, stream) {
  const dests = (stream.destinations || []).filter((d) => d.enabled);
  const multi = stream.mode === 'multistream';
  const horiz = multi ? dests.filter((d) => !d.vertical).length : Math.min(1, dests.length);
  const vert = multi ? dests.filter((d) => d.vertical) : [];
  const vertKbps = vert.reduce((s) => s + Number(stream.verticalBitrate || 4500), 0);
  const safety = stability < 60 ? 0.55 : stability < 80 ? 0.65 : 0.75;
  const usable = uploadMbps * 1000 * safety;
  const audio = 160 * (horiz + vert.length);
  const pick = LADDER.find((l) => horiz * l.kbps + vertKbps + audio <= usable);
  const needed = (horiz * (pick?.kbps || 6000) + vertKbps + audio) / 1000;
  const notes = [];
  if (!dests.length) notes.push('No hay plataformas activas: activa al menos una en Transmisión.');
  if (!pick) {
    notes.push(`Tu subida (${uploadMbps} Mbps) no alcanza para ${dests.length} plataformas a la vez.`);
    if (vert.length) notes.push('Desactiva las salidas verticales o bájales el bitrate (cada vertical se codifica aparte).');
    notes.push('Opciones: transmite a menos plataformas, usa modo Directo, o un servicio de multistream en la nube (Restream, Castr) que recibe una sola señal y la reparte.');
  } else {
    if (horiz > 1) notes.push(`Con ${horiz} plataformas horizontales EKKO reutiliza la misma codificación (no recodifica), pero sube ${horiz} copias. Si quieres ahorrar internet, un servicio de multistream en la nube recibe una sola copia.`);
    if (vert.length) notes.push(`${vert.length} salida(s) vertical(es) se recortan a 9:16 y se codifican con la tarjeta gráfica (${stream.verticalBitrate} kbps c/u).`);
  }
  if (stability < 70) notes.push('La conexión es inestable: usa cable de red en lugar de Wi-Fi y evita que otros equipos descarguen durante el culto.');
  return { pick, neededMbps: Math.round(needed * 10) / 10, horiz, vert: vert.length, notes };
}

export async function networkTest(stream) {
  const lat = await latency();
  const up = await upload();
  const dests = (stream.destinations || []).filter((d) => d.enabled);
  const reach = [];
  for (const d of dests) reach.push({ id: d.id, name: d.name, ...(await tcpCheck(d.url)) });
  // la latencia muy variable también resta estabilidad
  const stability = Math.max(0, Math.min(up.stability, 100 - Math.max(0, lat.jitter - 15) - lat.loss * 3));
  return { at: Date.now(), ...lat, upload: up.mbps, stability, reach, rec: recommend(up.mbps, stability, stream) };
}

// ---------------------------------------------------------------- selector de carpeta (solo en el PC de EKKO)
export function pickFolder(initial = '') {
  return new Promise((resolve, reject) => {
    if (process.platform !== 'win32') return reject(new Error('Disponible solo en Windows'));
    const ps = `Add-Type -AssemblyName System.Windows.Forms; $f = New-Object System.Windows.Forms.FolderBrowserDialog; $f.Description = 'Carpeta para las grabaciones de EKKO'; $f.SelectedPath = '${String(initial).replace(/'/g, "''")}'; $f.ShowNewFolderButton = $true; $w = New-Object System.Windows.Forms.Form; $w.TopMost = $true; if ($f.ShowDialog($w) -eq 'OK') { [Console]::OutputEncoding = [Text.Encoding]::UTF8; Write-Output $f.SelectedPath }`;
    execFile('powershell.exe', ['-NoProfile', '-STA', '-Command', ps], { timeout: 300000, windowsHide: false }, (err, out) => {
      if (err) return reject(new Error('No se pudo abrir la ventana. Escribe la ruta de la carpeta a mano.'));
      resolve(out.trim() || null);
    });
  });
}
