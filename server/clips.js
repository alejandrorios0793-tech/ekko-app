// EKKO — recortes para redes: marcar momentos durante el culto y sacar después clips (vertical u horizontal).
// La fuente es la grabación del computador si se está grabando; si no, el búfer de repetición de OBS
// (los últimos 2 minutos en memoria: al marcar solo se guarda ese pedazo, no hace falta grabar todo el culto).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import ffmpegStatic from 'ffmpeg-static';
import { DATA_DIR, uid } from './store.js';

const FFMPEG = process.env.EKKO_FFMPEG || ffmpegStatic || 'ffmpeg';
const FILE = path.join(DATA_DIR, 'clips.json');
const PREV = path.join(DATA_DIR, 'clips-preview');
fs.mkdirSync(PREV, { recursive: true });
let db = (() => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return { marks: [] }; } })();
const persist = () => { fs.writeFileSync(FILE + '.tmp', JSON.stringify(db, null, 2)); fs.renameSync(FILE + '.tmp', FILE); };

// marca: { id, at, label, source: 'rec'|'replay', session?, file?, t (segundos dentro del archivo), dur? (duración del archivo) , made? }
export const marksState = () => db.marks.slice(-60).map(({ id, at, label, source, file, t, dur, made }) => ({ id, at, label, source, ready: !!file && fs.existsSync(file), t, dur, made: made || null }));
export function addMark(m) {
  const mark = { id: uid(), at: Date.now(), label: '', ...m };
  db.marks.push(mark);
  if (db.marks.length > 200) db.marks.splice(0, db.marks.length - 200);
  persist();
  return mark;
}
// al terminar la grabación ya se sabe el nombre del archivo
export function attachRecording(session, file) {
  let n = 0;
  for (const m of db.marks) if (m.source === 'rec' && m.session === session && !m.file) { m.file = file; n++; }
  if (n) persist();
}
export function updateMark(id, data) { const m = db.marks.find((x) => x.id === id); if (m) { Object.assign(m, data); persist(); } return m; }
export function deleteMark(id) { db.marks = db.marks.filter((x) => x.id !== id); persist(); fs.rmSync(path.join(PREV, id + '.mp4'), { force: true }); }
export const getMark = (id) => db.marks.find((x) => x.id === id);

function run(args, timeout = 10 * 60 * 1000) {
  return new Promise((ok, fail) => {
    const p = spawn(FFMPEG, args, { windowsHide: true });
    let err = '';
    p.stderr.on('data', (b) => { err = (err + b).slice(-4000); });
    const t = setTimeout(() => p.kill('SIGKILL'), timeout);
    p.on('close', (code) => { clearTimeout(t); code === 0 ? ok(err) : fail(new Error('ffmpeg: ' + err.split('\n').filter(Boolean).slice(-2).join(' '))); });
    p.on('error', fail);
  });
}
// duración de un archivo de video (segundos)
export async function duration(file) {
  const out = await run(['-hide_banner', '-i', file, '-f', 'null', '-t', '0', '-']).catch((e) => e.message);
  const m = String(out).match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : null;
}

// ventana que se muestra para ajustar el recorte: 90 s antes de la marca y 30 s después
export const windowOf = (m) => { const a = Math.max(0, m.t - 90); return { from: a, to: m.dur ? Math.min(m.dur, m.t + 30) : m.t + 30 }; };

// vista previa liviana (360p) de esa ventana, para ajustar inicio y fin en la app
export async function preview(id) {
  const m = getMark(id);
  if (!m?.file || !fs.existsSync(m.file)) throw new Error(m?.source === 'rec' ? 'El recorte estará disponible cuando termine la grabación.' : 'No encuentro el archivo de este momento.');
  const out = path.join(PREV, id + '.mp4');
  if (fs.existsSync(out)) return out;
  const w = windowOf(m);
  await run(['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(w.from), '-i', m.file, '-t', String(w.to - w.from), '-vf', 'scale=-2:360', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '30', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', out]);
  return out;
}

// título encima del recorte: se parte en líneas cortas (ffmpeg no lo hace solo)
function wrap(text, max) {
  const words = String(text || '').trim().split(/\s+/); const lines = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > max && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) lines.push(cur);
  return lines.slice(0, 3).join('\n');
}
const ffPath = (p) => p.replace(/\\/g, '/').replace(/^([A-Za-z]):/, '$1\\:');

export async function makeClip(id, { start, end, vertical = true, title = '', color = '#0b1230', encoder = 'libx264', outDir }) {
  const m = getMark(id);
  if (!m?.file || !fs.existsSync(m.file)) throw new Error('No encuentro el archivo de este momento.');
  const s = Math.max(0, Number(start) || 0), d = Math.max(3, Math.min(180, (Number(end) || 0) - s));
  fs.mkdirSync(outDir, { recursive: true });
  const stamp = new Date(m.at).toLocaleString('sv').replace(/[: ]/g, '-').slice(0, 16);
  const out = path.join(outDir, `Recorte ${stamp}${vertical ? ' vertical' : ''}.mp4`);
  const vf = [vertical ? 'crop=trunc(ih*9/32)*2:ih:(iw-ow)/2:0,scale=1080:1920:flags=lanczos' : 'scale=-2:1080:flags=lanczos', 'setsar=1'];
  let tmpTxt = null;
  const font = ['C:/Windows/Fonts/segoeuib.ttf', 'C:/Windows/Fonts/arialbd.ttf'].find((f) => fs.existsSync(f));
  if (title.trim() && font) {
    tmpTxt = path.join(os.tmpdir(), `ekko-titulo-${id}.txt`);
    fs.writeFileSync(tmpTxt, wrap(title, vertical ? 22 : 40));
    const box = '0x' + String(color).replace('#', '').slice(0, 6) + '@0.88';
    vf.push(`drawtext=fontfile='${ffPath(font)}':textfile='${ffPath(tmpTxt)}':fontcolor=white:fontsize=${vertical ? 62 : 54}:line_spacing=10:box=1:boxcolor=${box}:boxborderw=30:x=(w-text_w)/2:y=${vertical ? 'h*0.12' : 'h-text_h-90'}`);
  }
  const enc = encoder === 'libx264' ? ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20'] : encoder === 'h264_nvenc' ? ['-c:v', 'h264_nvenc', '-preset', 'p5', '-cq', '21'] : ['-c:v', encoder, '-b:v', '8M'];
  try {
    await run(['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(s), '-i', m.file, '-t', String(d), '-vf', vf.join(','), ...enc, '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out]);
  } finally { if (tmpTxt) fs.rmSync(tmpTxt, { force: true }); }
  updateMark(id, { made: out });
  return out;
}
