// Prueba de recortes: crea un video de 2 minutos, marca un momento y saca un recorte vertical con título.
// Uso: node scripts/test-clips.mjs <carpeta de salida>
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import ffmpeg from 'ffmpeg-static';
import { addMark, duration, preview, makeClip, deleteMark, windowOf } from '../server/clips.js';

const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
const src = path.join(out, 'grabacion-prueba.mp4');
spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=1920x1080:r=30:d=120', '-f', 'lavfi', '-i', 'sine=f=440:d=120', '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', '-shortest', src]);
const dur = await duration(src);
console.log('duración del video de prueba:', dur, 's');
const m = addMark({ source: 'replay', file: src, dur, t: dur });
console.log('ventana para ajustar:', windowOf(m));
const t0 = Date.now();
const pv = await preview(m.id);
console.log('vista previa:', path.basename(pv), (fs.statSync(pv).size / 1e6).toFixed(1), 'MB', ((Date.now() - t0) / 1000).toFixed(1), 's');
const t1 = Date.now();
const clip = await makeClip(m.id, { start: dur - 30, end: dur, vertical: true, title: 'Fe que mueve montañas: una prueba con un título largo', color: '#1a3cff', encoder: process.argv[3] || 'libx264', outDir: out });
console.log('recorte:', path.basename(clip), (fs.statSync(clip).size / 1e6).toFixed(1), 'MB', ((Date.now() - t1) / 1000).toFixed(1), 's');
const probe = spawnSync(ffmpeg, ['-hide_banner', '-i', clip], { encoding: 'utf8' }).stderr;
console.log((probe.match(/Duration: [^,]+/) || [''])[0], '|', (probe.match(/Video: [^\n]+/) || [''])[0].slice(0, 90));
spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', '2', '-i', clip, '-frames:v', '1', '-vf', 'scale=360:-2', path.join(out, 'cuadro.png')]);
deleteMark(m.id);
