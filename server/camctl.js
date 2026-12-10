// Enfoque de cámaras USB en Windows (usa camctl.ps1, DirectShow).
// Mantiene un solo proceso abierto para que el control responda rápido al mover el deslizador.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'camctl.ps1');
let proc = null, buf = '';
const queue = [];

function ensure() {
  if (proc) return proc;
  proc = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', SCRIPT, '-Serve'], { windowsHide: true });
  proc.stdout.setEncoding('utf8');
  proc.stdout.on('data', (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line) continue;
      const job = queue.shift();
      if (!job) continue;
      clearTimeout(job.timer);
      try {
        const r = JSON.parse(line);
        r.error ? job.reject(new Error('No se pudo hablar con la cámara: ' + r.error)) : job.resolve(r);
      } catch { job.reject(new Error('Respuesta inesperada de la cámara.')); }
    }
  });
  const fail = () => { proc = null; buf = ''; while (queue.length) { const j = queue.shift(); clearTimeout(j.timer); j.reject(new Error('No se pudo hablar con la cámara. Desconéctala y vuelve a conectarla.')); } };
  proc.on('exit', fail);
  proc.on('error', fail);
  return proc;
}

// action: get | auto | manual (fijar donde está) | set (fijar en "value")
export function focus(name = '', action = 'get', value = -1) {
  return new Promise((resolve, reject) => {
    if (process.platform !== 'win32') return reject(new Error('El control de enfoque solo funciona en Windows.'));
    const p = ensure();
    const job = { resolve, reject };
    job.timer = setTimeout(() => { const k = queue.indexOf(job); if (k >= 0) queue.splice(k, 1); reject(new Error('La cámara tardó en responder.')); try { p.kill(); } catch {} }, 20000);
    queue.push(job);
    p.stdin.write(`${String(name).replace(/[|\r\n]/g, ' ')}|${action}|${Math.round(Number(value) || 0)}\n`);
  });
}
