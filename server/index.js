// EKKO — servidor principal
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import express from 'express';
import multer from 'multer';
import QRCode from 'qrcode';
import { WebSocketServer } from 'ws';
import { getConfig, setSection, MEDIA_DIR, PUBLIC_DIR, uid, listSessions, saveSession, saveSessionData, loadSession, deleteSession } from './store.js';
import { system, diskFree, tcpCheck, networkTest, pickFolder } from './health.js';
import { focus } from './camctl.js';
import { profileCommands, profilesState } from './profiles.js';
import { proj, projectionCommands, projectionData, renderPayload, onProjectionChange, watchScreens, listScreens, openWindow, slidesSummary, buildSlides, setProjectorCounter, projectorOpen, pruneProjectorMedia } from './projection.js';
import { ObsController, SCENE_SCREEN, OVERLAY_INPUT, camScene } from './obs.js';
import { Multistream, LOCAL_SERVER, LOCAL_KEY, PLATFORMS } from './multistream.js';
import { layoutRects, LAYOUT_KINDS } from './layouts.js';
import { hotspot, hotspotStatus, hotspotOn, hotspotOff, HOTSPOT_IP } from './hotspot.js';
import { tunnel, initTunnel, tunnelSave, tunnelForget } from './tunnel.js';
import { snapshot } from './snapshot.js';
import { marksState, addMark, attachRecording, updateMark, deleteMark, getMark, duration as videoDuration, preview as clipPreview, makeClip, windowOf } from './clips.js';
import { lookup, versions as bibleVersions, versionNames as bibleNames, defaultVersion as bibleDefault, ownBibles, addBible, removeBible, books, chapter, offline as bibleOffline, offlineVersions, downloadVersion } from './bible.js';
import { chatWait as ytChatWait, isQuotaError, yt, ytState, connect as ytConnect, disconnect as ytDisconnect, setTitle as ytSetTitle, ensureStream as ytEnsureStream, ensureBroadcast as ytEnsureBroadcast, transition as ytTransition, finishBroadcast as ytFinishBroadcast, setThumbnail as ytSetThumbnail, currentBroadcastId as ytCurrentId, chat as ytChat, chatPoll as ytChatPoll, chatReset as ytChatReset } from './youtube.js';
import { updateState, startUpdateChecks, checkNow as updateCheck, install as updateInstall } from './update.js';
import { findObs, obsRunning, launchObs, startWithWindows, setStartWithWindows, desktopShortcut, hasDesktopShortcut, makeBackup, stageRestore, supervised, RESTART_CODE } from './system.js';

const PORT = Number(process.env.EKKO_PORT || 7777);
// Identifica esta versión: si cambia, los gráficos de OBS y la app se recargan solos
const BUILD = String(Date.now());
const OVERLAY_URL = `http://127.0.0.1:${PORT}/overlay.html`;
const cfg = getConfig;
const APP_VERSION = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;

// ---------------------------------------------------------------- estado en vivo
const live = {
  mode: 'none', // none | intro | outro
  modeKey: 0,
  lower: null, // { kind, title, subtitle, text, icon, key, until }
  socials: null, // { key, until }
  ending: false, // true = al terminar el cierre se detiene la transmisión
  testSignal: false, // enviando señal para ver la vista previa en YouTube/Facebook, antes de salir en vivo
};
let endFallback = null;

async function finishService() {
  clearTimeout(endFallback);
  live.testSignal = false;
  live.ending = false;
  try { await obs.stopStream(); } catch {}
  try { await obs.stopRecord(); } catch {}
  obs.stopReplayBuffer();
  clearTimeout(ytTransTimer); ytFinishBroadcast(); // YouTube la termina sola; si solo fue prueba, se borra
  setTimeout(() => ytChatReset(), 60 * 60 * 1000); // las peticiones se pueden copiar un rato después de terminar
  setTimeout(() => setMode('none'), 4000);
  broadcastState();
}

function onOutroDone(modeKey) {
  if (live.mode !== 'outro' || modeKey !== live.modeKey || !live.ending) return;
  console.log('[EKKO] Cierre terminado → finalizando transmisión');
  setTimeout(finishService, 2500);
  live.ending = false;
}
const hideTimers = {};

// segundos que le quedan a un gráfico que se quita solo; null si no tiene tiempo
const remaining = (z) => (z?.until ? Math.max(1, Math.round((z.until - Date.now()) / 1000)) : null);
function setZone(zone, value, seconds) {
  clearTimeout(hideTimers[zone]);
  hideTimers[zone] = null;
  live[zone] = value ? { ...value, key: uid(), until: seconds ? Date.now() + seconds * 1000 : null } : null;
  if (value && seconds) hideTimers[zone] = setTimeout(() => { if (zone === 'lower') endSongTogether(); live[zone] = null; broadcastRender(); broadcastState(); }, seconds * 1000);
  broadcastRender();
  broadcastState();
}

// si las redes salen de a una o de a dos, la tarjeta dura lo necesario para que pasen todas
function socialsSeconds(secs) {
  const d = cfg().design, n = cfg().socials.filter((s) => s.enabled && s.handle).length;
  const per = d.socialsMode === 'one' ? 1 : d.socialsMode === 'two' ? 2 : 0;
  if (!per || !secs) return secs;
  return Math.max(secs, Math.ceil(n / per) * (Number(d.socialsEach) || 5) + 1);
}

function setMode(mode) {
  live.mode = mode;
  live.modeKey++;
  broadcastRender();
  broadcastState();
}

function lowerFor(kind, data = {}) {
  const c = cfg();
  switch (kind) {
    case 'sermon': return { kind, title: c.service.title, subtitle: c.service.series || 'Prédica de hoy' };
    case 'preacher': return { kind, title: c.service.preacher, subtitle: c.service.preacherRole };
    case 'person': {
      const p = (c.people || []).find((x) => x.id === data.id) || data;
      return { kind: 'person', title: p.name || '', subtitle: p.role || '', personId: p.id || null };
    }
    case 'verse': {
      const v = c.verses.find((x) => x.id === data.id) || data;
      const parts = v.parts?.length > 1 ? v.parts : null;
      if (!parts) return { kind, title: v.ref, subtitle: v.version, text: v.text, verseId: v.id || null, verse: v, part: 0, parts: 1 };
      const i = Math.max(0, Math.min(parts.length - 1, Number(data.part) || 0));
      return { kind, title: `${v.base} : ${parts[i].n}`.replace(' : ', ':'), subtitle: v.version, text: parts[i].text, verseId: v.id || null, verse: v, part: i, parts: parts.length };
    }
    case 'lyric': {
      const song = projectionData().songs.find((x) => x.id === data.songId);
      if (!song) return { kind, title: 'Canción no encontrada', text: '' };
      const slides = buildSlides({ kind: 'song', ref: song.id }, projCtx());
      const i = Math.max(0, Math.min(slides.length - 1, Number(data.part) || 0));
      return { kind, title: song.title, subtitle: slides[i]?.label || '', text: slides[i]?.text || '', songId: song.id, part: i, parts: slides.length, verse: { songId: song.id } };
    }
    case 'announcement': {
      const a = c.announcements.find((x) => x.id === data.id) || data;
      return { kind, title: a.title, text: a.text, icon: a.icon || 'megaphone' };
    }
    default: return { kind: 'custom', title: data.title || '', subtitle: data.subtitle || '' };
  }
}

// ---------------------------------------------------------------- OBS + multistream
const obs = new ObsController();
const ms = new Multistream();
obs.configure(cfg().obs);
ms.configure(cfg().stream);
obs.on('status', () => broadcastState('obs'));
ms.on('status', () => broadcastState('ms'));
obs.on('connected', async () => {
  try { await obs.ensureOverlay(OVERLAY_URL); } catch {}
  // escenas de cámaras al día apenas conecta
  if (cfg().cameras.length) setTimeout(() => scheduleAutoSync(), 500);
  setTimeout(() => lockFocusAll().catch(() => {}), 4000);
  // los gráficos de OBS siempre con la versión actual de EKKO
  try { await obs.call('PressInputPropertiesButton', { inputName: OVERLAY_INPUT, propertyName: 'refreshnocache' }); } catch {}
  const dir = cfg().recording.dir;
  if (dir && fs.existsSync(dir)) obs.setRecordDir(dir).catch(() => {});
});
if (cfg().obs.autoConnect) obs.connect().catch(() => {});

const isLive = () => (obs.status.streaming || ms.publishing) && !live.testSignal;

// ---------------------------------------------------------------- voz e imagen al mismo tiempo
// Las cámaras llegan con unos milisegundos de atraso; se retrasa la voz lo mismo para que la boca y el sonido coincidan.
// Se aplica a los micrófonos; si no hay ninguno marcado como micrófono, a todas las entradas de sonido menos la música y el audio del computador.
let avTimer = null;
const scheduleAvSync = () => { clearTimeout(avTimer); avTimer = setTimeout(() => applyAvSync().catch(() => {}), 600); };
async function applyAvSync() {
  if (!obs.status.connected) return;
  const a = cfg().audio;
  if (a.syncMs == null || a.syncMs === '') return; // nunca tocado en EKKO: se respeta lo que tenga OBS
  const ms = Math.max(0, Math.min(2000, Math.round(Number(a.syncMs) || 0)));
  const role = (n) => a.inputs?.[n]?.role;
  const mics = obs.audio.filter((x) => role(x.name) === 'mic');
  const targets = mics.length ? mics : obs.audio.filter((x) => !['music', 'hidden'].includes(role(x.name)) && !/output_capture|ffmpeg_source|vlc|browser/.test(x.kind || ''));
  for (const x of targets) await obs.call('SetInputAudioSyncOffset', { inputName: x.name, inputAudioSyncOffset: ms }).catch(() => {});
}
obs.on('connected', () => setTimeout(scheduleAvSync, 2500));

// ---------------------------------------------------------------- título de la transmisión (el mismo formato que ve la app)
function fillBroadcast(tpl) {
  const c = cfg(), ps = profilesState();
  const act = (ps.list || ps.profiles || []).find((p) => p.id === ps.active);
  const fecha = new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const map = { iglesia: c.church.name, 'prédica': c.service.title, predica: c.service.title, predicador: c.service.preacher, serie: c.service.series, fecha: fecha.charAt(0).toUpperCase() + fecha.slice(1), evento: act?.name || '' };
  return String(tpl || '').replace(/\{([^}]+)\}/g, (m, k) => map[k.trim().toLowerCase()] ?? m).replace(/\s*[·|]\s*(?=[·|]|$)/g, '').trim();
}
const broadcastText = () => ({ title: fillBroadcast(cfg().broadcast.title), description: fillBroadcast(cfg().broadcast.description) });

async function connectYoutube() {
  return ytConnect((ok, msg) => {
    yt.last = { ok, text: ok ? 'YouTube conectado.' : String(msg || '').replace(/<[^>]+>/g, ''), at: Date.now() };
    broadcastState();
  });
}
// Pone el título en YouTube apenas YouTube tiene la transmisión (la busca hasta 3 minutos después de empezar)
let ytTimer = null;
function ytAuto() {
  clearTimeout(ytTimer);
  if (!ytState().connected || cfg().broadcast.autoYoutube === false || ytManagedDest()) return;
  const until = Date.now() + 3 * 60 * 1000;
  const attempt = async () => {
    try {
      const r = await ytSetTitle(broadcastText());
      if (r) {
        yt.last = { ok: true, text: `Título puesto en YouTube: “${broadcastText().title}”`, at: Date.now() };
        broadcastState();
        ytThumbnail();
        if (r.status === 'active' || Date.now() > until) return;
      }
      if (Date.now() < until) ytTimer = setTimeout(attempt, 15000);
      else if (!r) { yt.last = { ok: false, text: 'YouTube no mostró ninguna transmisión para ponerle el título. Revisa en YouTube Studio que el canal esté transmitiendo.', at: Date.now() }; broadcastState(); }
    } catch (e) {
      yt.last = { ok: false, text: e.message, at: Date.now() };
      sysNote('No pude poner el título en YouTube: ' + e.message, 'warn', 90);
    }
  };
  attempt();
}

// ---------------------------------------------------------------- que funcione solo: abrir OBS y recuperarlo si se cae en vivo
const sysState = { obsPath: null, obsRunning: false, startup: false, desktop: false, supervised: supervised() };
let sysNotice = null; // aviso en la app: { level, text, until }
const sysNote = (text, level = 'error', secs = 60) => { sysNotice = { level, text, until: Date.now() + secs * 1000 }; broadcastState(); };
async function refreshSys() {
  sysState.obsPath = await findObs();
  sysState.obsRunning = await obsRunning();
  sysState.startup = startWithWindows();
  sysState.desktop = await hasDesktopShortcut().catch(() => false);
}
const connectSoon = () => setTimeout(() => obs.connect().catch(() => {}), 5000);
(async () => {
  await refreshSys();
  if (cfg().system.openObs && sysState.obsPath && !sysState.obsRunning) {
    try { if (await launchObs()) { console.log('[EKKO] OBS abierto.'); connectSoon(); } } catch (e) { console.error('[EKKO]', e.message); }
  }
  broadcastState();
})();
// Lo último que estaba al aire. Si OBS se cierra en pleno culto se vuelve a abrir y la transmisión sigue.
let lastLive = { live: false, scene: null };
let recovering = false;
setInterval(async () => {
  if (obs.status.connected) {
    if (isLive()) lastLive = { live: true, scene: obs.status.currentScene };
    else if (!recovering) lastLive.live = false;
    return;
  }
  if (!lastLive.live || recovering || !cfg().system.recover) return;
  if (await obsRunning()) return; // OBS sigue abierto: solo se perdió la conexión y se reconecta solo
  recovering = true;
  try { await launchObs(); connectSoon(); sysNote('OBS se cerró en pleno culto. Lo volví a abrir; la transmisión sigue en unos segundos.', 'error', 120); console.log('[EKKO] OBS se cerró en vivo: lo volví a abrir.'); }
  catch (e) { recovering = false; sysNote(e.message); }
}, 3000);
obs.on('connected', async () => {
  if (!recovering) return;
  await new Promise((r) => setTimeout(r, 3000));
  try {
    if (lastLive.scene) await obs.setScene(lastLive.scene).catch(() => {});
    if (!obs.status.streaming) await commands['stream.start']();
    sysNote('OBS volvió y la transmisión siguió.', 'ok', 30);
  } catch (e) { sysNote('OBS volvió, pero no pude retomar la transmisión. Toca Iniciar transmisión. (' + friendlyError(e) + ')'); }
  recovering = false;
});
obs.on('audio', () => broadcastState());

// marca de la gráfica del computador (para elegir el codificador por hardware)
let gpuVendorCache;
async function gpuVendor() {
  if (gpuVendorCache !== undefined) return gpuVendorCache;
  const { execFile } = await import('node:child_process');
  const names = await new Promise((ok) => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', '(Get-CimInstance Win32_VideoController).Name -join \'|\''], { windowsHide: true, timeout: 15000 }, (e, out) => ok(String(out || ''))));
  gpuVendorCache = /nvidia|geforce|rtx|gtx/i.test(names) ? 'nvidia' : /amd|radeon/i.test(names) ? 'amd' : /intel/i.test(names) ? 'intel' : null;
  return gpuVendorCache;
}

// ---------------------------------------------------------------- alertas (solo en la app, nunca en la transmisión)
let cpuHigh = 0;
let alerts = [];
const prev = {};
setInterval(() => {
  const out = [];
  const add = (id, level, text) => out.push({ id, level, text });
  const o = obs.status, now = Date.now(), liveNow = isLive();
  if (o.connected) {
    const labels = cfg().audio.inputs || {};
    for (const [name, meta] of Object.entries(labels)) {
      if (meta.role !== 'mic') continue;
      const label = meta.label || name;
      const a = obs.audio.find((x) => x.name === name);
      if (!a) { add('mic-missing-' + name, 'warn', `No encuentro "${label}" en OBS`); continue; }
      const L = obs.levels[name] || { lastSignal: 0, clips: [] };
      if (a.muted && liveNow) add('mic-muted-' + name, 'error', `"${label}" está silenciado`);
      else if (liveNow && now - L.lastSignal > 45000) add('mic-silent-' + name, 'warn', `"${label}" no se escucha. Revisa que esté encendido y con batería.`);
      if (L.clips.filter((t) => now - t < 3000).length >= 3) add('mic-clip-' + name, 'error', `"${label}" está saturando (se escucha distorsionado). Baja la ganancia en la consola o en el mezclador.`);
    }
    const s = o.stats;
    if (s) {
      const d = (k) => { const v = (s[k] ?? 0) - (prev[k] ?? s[k] ?? 0); prev[k] = s[k]; return v; };
      const render = d('renderSkipped'), encode = d('encodeSkipped'), netDrop = d('netDropped');
      if (s.fps && s.fps < s.fpsTarget * 0.9) add('fps', 'warn', `OBS va a ${s.fps} fps de ${s.fpsTarget}: el equipo no da abasto. Toca “Equipo sin tarjeta de video” en Transmisión (fuera del aire).`);
      cpuHigh = s.cpu >= 85 ? cpuHigh + 1 : 0;
      if (cpuHigh >= 5) add('cpu', 'warn', `El procesador va al ${s.cpu}%: el equipo no da abasto. Toca “Equipo sin tarjeta de video” en Transmisión (fuera del aire) y cierra otros programas.`);
      if (render > 10) add('render', 'warn', 'La parte gráfica del equipo no da abasto (se pierden cuadros). Cierra otros programas o toca “Equipo sin tarjeta de video” en Transmisión.');
      if (encode > 10) add('encode', 'warn', 'El codificador está sobrecargado. Toca “Equipo sin tarjeta de video” en Transmisión (fuera del aire): baja a 720p y usa el codificador por hardware.');
      if (o.streaming && netDrop > 10) add('net', 'error', 'Se están perdiendo fotogramas por la red. Baja el bitrate o revisa el internet.');
      if (s.reconnecting) add('reconnect', 'error', 'OBS perdió la conexión y está reconectando…');
      if (o.recording && s.diskFreeMB && s.diskFreeMB < 5000) add('disk', 'error', `Queda poco espacio para grabar (${(s.diskFreeMB / 1024).toFixed(1)} GB)`);
    }
  } else if (liveNow) add('obs', 'error', 'Se perdió la conexión con OBS');
  if (cfg().stream.mode === 'multistream' && ms.publishing) {
    for (const r of ms.status().relays) if (r.state === 'error') add('relay-' + r.id, 'error', `${cfg().stream.destinations.find((x) => x.id === r.id)?.name}: reconectando (${r.message || 'error'})`);
  }
  if (sysNotice && sysNotice.until > now) add('sys', sysNotice.level, sysNotice.text);
  if (JSON.stringify(out) !== JSON.stringify(alerts)) { alerts = out; broadcastState(); }
}, 2000);

// Niveles de audio en tiempo real para el mezclador (~8 por segundo, mensaje liviano)
setInterval(() => {
  if (!controls.size || !obs.status.connected) return;
  const lv = {};
  for (const a of obs.audio) { const L = obs.levels[a.name]; if (L) lv[a.name] = Math.round(Math.max(-60, L.peak) * 10) / 10; }
  const msg = JSON.stringify({ t: 'levels', lv });
  for (const ws of controls) ws.readyState === 1 && ws.bufferedAmount < 64000 && ws.send(msg);
}, 125);

// ---------------------------------------------------------------- secuencia del culto
let seqTimers = [];
const clearSeq = () => { seqTimers.forEach(clearTimeout); seqTimers = []; };
live.step = -1;
async function runStep(index) {
  const steps = cfg().sequence.steps;
  const st = steps[index];
  if (!st) throw new Error('Ya terminó el orden del culto. Toca Terminar cuando quieras finalizar.');
  clearSeq();
  live.step = index;
  if (st.type === 'intro') { setZone('lower', null); setMode('intro'); await obs.setScene(SCENE_SCREEN).catch(() => {}); }
  else if (st.type === 'moment') await playMoment(st.moment);
  else if (st.type === 'outro') {
    if (isLive()) await commands['service.end']({ withOutro: true });
    else await commands['service.outro']();
  } else {
    const cam = cfg().cameras.find((c) => c.id === st.camera) || cfg().cameras[0];
    if (cam) await obs.setScene(camScene(cam)).catch(() => {});
    setZone('lower', null);
    setMode('none');
    // gráficos del paso, uno tras otro
    let t = 4000;
    const dur = 10;
    for (const g of st.show || []) {
      seqTimers.push(setTimeout(() => {
        if (g === 'socials') setZone('socials', {}, socialsSeconds(cfg().automations.socials.duration));
        else if (g === 'custom') setZone('lower', lowerFor('custom', { title: st.text || st.name, subtitle: cfg().church.name }), dur);
        else if (g === 'announcements') { const a = cfg().announcements[0]; if (a) setZone('lower', lowerFor('announcement', a), dur + 4); }
        else setZone('lower', lowerFor(g), dur);
      }, t));
      t += g === 'socials' ? 1500 : (dur + 2) * 1000;
    }
  }
  if (st.minutes > 0 && index < steps.length - 1) seqTimers.push(setTimeout(() => runStep(index + 1).catch(() => {}), st.minutes * 60000));
  broadcastState();
}

// ---------------------------------------------------------------- momentos
let momentReturn = null;
// Videos y fotos: en la transmisión, en el proyector o en los dos (por defecto los dos)
let projMoment = null; // { id, itemId } lo que se está mostrando en el proyector
async function playMoment(id, where) {
  const m = cfg().moments.find((x) => x.id === id);
  if (!m) throw new Error('Ese video ya no existe. Revisa la lista de momentos.');
  if (!m.src) throw new Error(`Falta elegir el archivo de “${m.name}”.`);
  where = where || cfg().design.momentsWhere || 'both';
  const type = m.type || (/\.(mp4|webm|mov|m4v|mkv)$/i.test(m.src) ? 'video' : 'image');
  if (where !== 'stream') {
    // en los dos, el sonido sale una sola vez (por la transmisión, que OBS también reproduce en el computador)
    const itemId = await commands['proj.openItem']({ kind: type, ref: m.src, title: m.name, extra: type === 'video' ? { sound: where === 'proj', loop: false, temp: true } : { temp: true } });
    await commands['proj.show']({ itemId, slide: 0 });
    projMoment = { id: m.id, itemId };
  } else if (projMoment) { endProjMoment(); }
  if (where === 'proj') { if (live.mode === 'moment') await endStreamMoment(); return broadcastState(); }
  const cur = obs.status.currentScene;
  if (live.mode !== 'moment') momentReturn = cur && cur !== SCENE_SCREEN ? cur : (cfg().cameras[0] ? camScene(cfg().cameras[0]) : null);
  setZone('lower', null); setZone('socials', null);
  live.moment = { ...m, type };
  setMode('moment');
  await obs.setScene(SCENE_SCREEN).catch(() => {});
}
function endProjMoment() {
  if (projMoment && proj.live?.itemId === projMoment.itemId) { proj.live = null; proj.hidden = false; projChanged(); }
  projMoment = null;
  pruneProjectorMedia({ temp: true }); // ya no queda anotado en la lista del proyector
}
async function endMoment() {
  endProjMoment();
  await endStreamMoment();
  broadcastState();
}
async function endStreamMoment() {
  if (live.mode !== 'moment') return;
  live.moment = null;
  if (momentReturn) await obs.setScene(momentReturn).catch(() => {});
  setMode('none');
}

// ---------------------------------------------------------------- verificador de gráficos (medición en el overlay)
const measures = new Map();
function measureGraphics() {
  return new Promise((resolve, reject) => {
    const targets = [...overlays].filter((o) => o.readyState === 1);
    const pref = targets.filter((o) => o.isObs);
    const list = pref.length ? pref : targets;
    if (!list.length) return reject(new Error('Ve a Cámaras y toca “Aplicar en OBS”, luego intenta de nuevo.'));
    const id = uid();
    const timer = setTimeout(() => { measures.delete(id); reject(new Error('Los gráficos no respondieron. Ve a Cámaras, toca “Aplicar en OBS” e intenta de nuevo.')); }, 4000);
    measures.set(id, (data) => { clearTimeout(timer); measures.delete(id); resolve(data); });
    for (const o of list) o.send(JSON.stringify({ t: 'measure', id }));
  });
}

let netResult = null;
const recordPrefDir = () => cfg().recording.dir;

// ---------------------------------------------------------------- automatizaciones
const autoState = { socials: 0, preacher: 0, sermon: 0, announcements: 0, annIndex: 0, wasActive: false };
setInterval(() => {
  const a = cfg().automations;
  const active = (!a.onlyWhenLive || isLive()) && live.mode === 'none';
  const now = Date.now();
  if (active && !autoState.wasActive) {
    // primera aparición unos 2 minutos después de entrar en vivo
    for (const k of ['socials', 'preacher', 'sermon', 'announcements']) autoState[k] = now - Math.max(0, a[k].every * 60000 - 120000 - Math.random() * 30000);
  }
  autoState.wasActive = active;
  if (!active) return;
  for (const k of ['preacher', 'sermon', 'announcements', 'socials']) {
    const r = a[k];
    if (!r?.enabled || !r.every) continue;
    if (now - autoState[k] < r.every * 60000) continue;
    if (k === 'socials') {
      if (live.socials || !cfg().socials.some((s) => s.enabled)) continue;
      autoState[k] = now;
      setZone('socials', { auto: true }, socialsSeconds(r.duration));
    } else {
      if (live.lower) continue; // espera a que se libere la zona inferior
      let value;
      if (k === 'announcements') {
        const list = cfg().announcements;
        if (!list.length) continue;
        value = lowerFor('announcement', list[autoState.annIndex++ % list.length]);
      } else {
        value = lowerFor(k);
        if (!value.title) continue;
      }
      autoState[k] = now;
      setZone('lower', { ...value, auto: true }, r.duration);
    }
  }
}, 5000);

// ---------------------------------------------------------------- servidor HTTP
const app = express();
app.use(express.json({ limit: '2mb' }));
app.use('/media', express.static(MEDIA_DIR, { maxAge: '1h' }));
app.use(express.static(PUBLIC_DIR, { extensions: ['html'] }));

const tokenFor = (pin) => crypto.createHash('sha256').update('ekko:' + pin).digest('hex').slice(0, 32);
const isLocal = (addr = '') => /^(::1|127\.|::ffff:127\.)/.test(addr);
// Lo que llega por un túnel (Cloudflare u otro proxy) entra por el mismo computador, pero viene de afuera:
// se reconoce por sus encabezados y siempre pide el PIN.
const viaProxy = (req) => !!(req.headers['cf-connecting-ip'] || req.headers['cf-ray'] || req.headers['x-forwarded-for'] || req.headers['forwarded']);
const isLocalReq = (req) => isLocal(req.socket.remoteAddress) && !viaProxy(req);
const authorized = (req) => isLocalReq(req) || req.get('x-ekko-token') === tokenFor(cfg().security.pin);

const upload = multer({
  storage: multer.diskStorage({
    destination: MEDIA_DIR,
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
      const base = path.basename(file.originalname, path.extname(file.originalname)).normalize('NFD').replace(/[^\w-]+/g, '-').slice(0, 40);
      cb(null, `${base || 'archivo'}-${uid().slice(0, 4)}${ext}`);
    },
  }),
  limits: { fileSize: 2 * 1024 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, /^(image|video|audio)\//.test(file.mimetype)),
});
app.post('/api/upload', (req, res, next) => (authorized(req) ? next() : res.status(401).json({ error: 'Vuelve a entrar con el PIN de la iglesia.' })), upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Ese archivo no sirve. Elige una imagen, un video o un audio.' });
  // el nombre llega en latin1 desde el navegador: se pasa a UTF-8 para que las tildes salgan bien
  const original = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
  mediaMeta[req.file.filename] = { title: path.basename(original, path.extname(original)).slice(0, 80), at: Date.now() };
  saveMediaMeta();
  res.json({ url: '/media/' + req.file.filename, name: req.file.filename, title: mediaMeta[req.file.filename].title });
  broadcastState();
});

// Al abrir EKKO otra vez (acceso directo) con EKKO ya abierto: que OBS también esté abierto
app.get('/api/wake', async (req, res) => {
  if (!isLocalReq(req)) return res.status(403).end();
  let obsOpened = false;
  try { if (cfg().system.openObs && !(await obsRunning())) { obsOpened = await launchObs(); if (obsOpened) connectSoon(); } } catch (e) { console.error('[EKKO]', e.message); }
  res.json({ ok: true, obsOpened });
});

// Después de actualizar: el supervisor pregunta si ya hay un panel abierto en este computador antes de abrir otro
app.get('/api/panel', (req, res) => {
  if (!isLocalReq(req)) return res.status(403).end();
  res.json({ local: [...controls].filter((w) => w.local && w.readyState === 1).length });
});

// ---------------------------------------------------------------- miniatura automática para YouTube
function thumbData() {
  const c = cfg();
  const t = c.service.title && c.service.title !== 'Título de la prédica' ? c.service.title : (c.church.name || 'En vivo');
  const fecha = new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
  return {
    title: t, preacher: c.service.preacher && c.service.preacher !== 'Nombre del Pastor' ? c.service.preacher : '', date: fecha.charAt(0).toUpperCase() + fecha.slice(1),
    church: c.church.name || '', logo: c.church.logo || '', photo: c.service.preacherPhoto || '', image: c.screen?.type === 'image' && c.screen.image ? c.screen.image : '',
    link: storyLink(), primary: c.design.primary, accent: c.design.accent, text: c.design.text || '#ffffff', titleFont: c.design.titleFont || 'Montserrat', font: c.design.font || 'Montserrat',
  };
}
// enlace del en vivo para la historia de WhatsApp: el de YouTube de hoy, o el canal
function storyLink() {
  const w = ytState().watchUrl;
  if (w) return w;
  const h = (cfg().socials || []).find((x) => x.network === 'youtube' && x.handle)?.handle?.trim();
  return !h ? '' : /^https?:/.test(h) ? h : `https://www.youtube.com/${h.startsWith('@') ? h : '@' + h}/live`;
}
app.get('/api/thumb.json', (req, res) => res.json(thumbData()));
// fondo de una composición multicámara (lo dibuja la fuente de navegador de OBS)
app.get('/api/layout/:id', (req, res) => {
  const l = (cfg().layouts || []).find((x) => x.id === req.params.id);
  if (!l) return res.status(404).json({});
  const n = Math.min(layoutRects(l.kind).length, new Set((l.slots || []).filter((id) => cfg().cameras.some((c) => c.id === id))).size);
  res.json({ bg: l.bg || { type: 'design' }, frame: l.frame !== false && l.kind !== 'pip', rects: layoutRects(l.kind).slice(0, n), design: { primary: cfg().design.primary, accent: cfg().design.accent }, logo: cfg().church.logo || '' });
});
const SHOTS = { thumb: { file: path.join(path.dirname(MEDIA_DIR), 'thumb.png'), page: 'thumbnail.html', size: '1280,720' }, story: { file: path.join(path.dirname(MEDIA_DIR), 'story.png'), page: 'story.html', size: '1080,1920' } };
const shotBusy = {}, shotKey = {};
// La foto la saca el mismo navegador (Edge) sin abrir ninguna ventana
async function makeThumbnail(kind = 'thumb') {
  const { file: THUMB_FILE, page, size } = SHOTS[kind];
  const key = JSON.stringify(thumbData());
  if (key === shotKey[kind] && fs.existsSync(THUMB_FILE)) return fs.readFileSync(THUMB_FILE);
  if (shotBusy[kind]) return shotBusy[kind];
  shotBusy[kind] = (async () => {
    const [w, h] = size.split(',').map(Number);
    let png;
    try { png = await snapshot(`http://127.0.0.1:${PORT}/${page}`, w, h, path.join(path.dirname(MEDIA_DIR), kind === 'thumb' ? 'thumb-browser' : 'story-browser')); }
    catch (e) { console.log('[EKKO] Miniatura:', e.message); throw new Error('No se pudo crear la imagen: ' + e.message + '.'); }
    fs.writeFileSync(THUMB_FILE, png);
    shotKey[kind] = key;
    return fs.readFileSync(THUMB_FILE);
  })();
  try { return await shotBusy[kind]; } finally { shotBusy[kind] = null; }
}
app.get('/api/thumbnail.png', async (req, res) => {
  if (!(authorized(req) || req.query.token === tokenFor(cfg().security.pin))) return res.status(401).end();
  try { const png = await makeThumbnail(); res.set('cache-control', 'no-store').type('png').send(png); } catch (e) { res.status(500).json({ error: e.message }); }
});
// foto del momento: la imagen que sale al aire, del tamaño completo de OBS (sin la compresión de YouTube).
// Queda guardada en el computador (Imágenes\EKKO) y se devuelve para guardarla también en el celular.
const PHOTO_DIR = path.join(os.homedir(), 'Pictures', 'EKKO');
app.post('/api/foto.png', async (req, res) => {
  if (!(authorized(req) || req.query.token === tokenFor(cfg().security.pin))) return res.status(401).end();
  if (!obs.status.connected) return res.status(409).json({ error: 'OBS no está conectado.' });
  try {
    const { imageData } = await obs.call('GetSourceScreenshot', { sourceName: obs.status.currentScene, imageFormat: 'png' });
    const png = Buffer.from(String(imageData).split(',')[1] || '', 'base64');
    if (png.length < 1000) throw new Error('OBS no devolvió la imagen.');
    const d = new Date(), p2 = (n) => String(n).padStart(2, '0');
    const name = `EKKO ${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}.${p2(d.getMinutes())}.${p2(d.getSeconds())}.png`;
    try { fs.mkdirSync(PHOTO_DIR, { recursive: true }); fs.writeFileSync(path.join(PHOTO_DIR, name), png); } catch (e) { console.error('[EKKO] No se pudo guardar la foto en el computador:', e.message); }
    res.set({ 'cache-control': 'no-store', 'x-ekko-name': encodeURIComponent(name) }).type('png').send(png);
  } catch (e) { res.status(500).json({ error: 'No se pudo tomar la foto: ' + e.message }); }
});
// imagen vertical para el estado de WhatsApp
app.get('/api/story.png', async (req, res) => {
  if (!(authorized(req) || req.query.token === tokenFor(cfg().security.pin))) return res.status(401).end();
  try { const png = await makeThumbnail('story'); res.set('cache-control', 'no-store').type('png').send(png); } catch (e) { res.status(500).json({ error: e.message }); }
});
let thumbSentFor = null;
async function ytThumbnail(force = false) {
  const id = ytCurrentId();
  if (!id || !ytState().connected || cfg().broadcast.ytThumb === false || (!force && thumbSentFor === id)) return;
  try {
    const png = await makeThumbnail();
    if (png.length > 2 * 1024 * 1024) throw new Error('La miniatura pesa más de 2 MB. Usa un fondo más sencillo.');
    await ytSetThumbnail(id, png);
    thumbSentFor = id;
  } catch (e) { sysNote('YouTube (miniatura): ' + e.message, 'warn', 90); }
}

// ---------------------------------------------------------------- comentarios y peticiones de oración (YouTube)
let chatError = null, chatNext = 0;
setInterval(async () => {
  if (!obs.status.streaming || !ytState().connected || cfg().broadcast.ytChat === false) return;
  if (!controls.size || Date.now() < chatNext) return; // sin nadie mirando EKKO no se gasta cupo
  chatNext = Date.now() + 90000;
  try { const fresh = await ytChatPoll(); chatNext = Date.now() + ytChatWait(); chatError = null; if (fresh.length) broadcastState(); }
  catch (e) {
    if (isQuotaError(e)) { chatNext = Date.now() + 30 * 60000; e = new Error('YouTube llegó al límite de comentarios por hoy. La transmisión sigue normal.'); }
    else chatNext = Date.now() + 90000;
    if (chatError !== e.message) { chatError = e.message; broadcastState(); }
  }
}, 5000);
const chatState = () => ({ on: ytState().connected && cfg().broadcast.ytChat !== false, error: chatError, messages: ytChat.messages.slice(-80) });

// ---------------------------------------------------------------- recortes para redes
// Grabar no es obligatorio: si no se graba, el búfer de repetición de OBS guarda solo el momento marcado.
let recSession = null;
obs.on('record', ({ active, state, path: file }) => {
  if (active && state === 'OBS_WEBSOCKET_OUTPUT_STARTED') recSession = Date.now();
  if (!active && file && recSession) { attachRecording(recSession, file); broadcastState(); }
});
async function startReplayIfNeeded() {
  if (!obs.status.connected || obs.status.recording) return;
  const ok = await obs.ensureReplayBuffer(120);
  if (!ok) console.log('[EKKO] Búfer de repetición no disponible; para recortes hay que grabar.');
}
app.get('/api/clip/:id/preview.mp4', async (req, res) => {
  if (!tokenOk(req)) return res.status(401).end();
  try { res.sendFile(await clipPreview(req.params.id)); } catch (e) { res.status(404).json({ error: e.message }); }
});

// QR para unirse al Wi-Fi del computador y para abrir EKKO desde ahí
async function hotspotQr() {
  if (!hotspot.on || !hotspot.ssid) { hotspot.wifiQr = null; hotspot.urlQr = null; return; }
  const opt = { margin: 1, width: 240, color: { dark: '#0b1020', light: '#ffffff' } };
  const esc = (t) => String(t).replace(/([\\;,:"])/g, '\\$1');
  hotspot.wifiQr = await QRCode.toDataURL(`WIFI:T:WPA;S:${esc(hotspot.ssid)};P:${esc(hotspot.pass)};;`, opt);
  hotspot.url = `http://${HOTSPOT_IP}:${PORT}`;
  hotspot.urlQr = await QRCode.toDataURL(hotspot.url, opt);
}

// ---------------------------------------------------------------- copia de seguridad
const tokenOk = (req) => authorized(req) || req.query.token === tokenFor(cfg().security.pin);
app.get('/api/backup', async (req, res) => {
  if (!tokenOk(req)) return res.status(401).json({ error: 'Vuelve a entrar con el PIN de la iglesia.' });
  try {
    const zip = await makeBackup();
    const name = `EKKO-copia-${(cfg().church.name || 'iglesia').normalize('NFD').replace(/[^\w]+/g, '-').slice(0, 30)}-${new Date().toLocaleDateString('sv')}.zip`;
    res.download(zip, name, () => fs.rm(zip, { force: true }, () => {}));
  } catch (e) { res.status(500).json({ error: e.message }); }
});
// Biblia propia de la iglesia: se lee, se guarda en data/biblias y queda elegida
const bibleUpload = multer({ dest: os.tmpdir(), limits: { fileSize: 300 * 1024 * 1024 } });
app.post('/api/bible', (req, res, next) => (authorized(req) ? next() : res.status(401).json({ error: 'Vuelve a entrar con el PIN de la iglesia.' })), bibleUpload.single('file'), async (req, res) => {
  try {
    if (!req.file) throw new Error('No llegó el archivo.');
    const r = await addBible(req.file.path, Buffer.from(req.file.originalname, 'latin1').toString('utf8'), req.body || {});
    if (r.part === 'completa') { cfg().system.bibleVersion = r.abbr; setSection('system', cfg().system); }
    broadcastState(); res.json(r);
  } catch (e) { res.status(400).json({ error: e.message }); } finally { if (req.file) fs.rm(req.file.path, { force: true }, () => {}); }
});
const restoreUpload = multer({ dest: os.tmpdir(), limits: { fileSize: 8 * 1024 * 1024 * 1024 } });
app.post('/api/restore', (req, res, next) => (authorized(req) ? next() : res.status(401).json({ error: 'Vuelve a entrar con el PIN de la iglesia.' })), restoreUpload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Elige el archivo .zip de la copia de seguridad.' });
  try {
    const zip = req.file.path + '.zip';
    fs.renameSync(req.file.path, zip);
    const info = await stageRestore(zip);
    res.json({ ok: true, info, restart: supervised() });
    if (supervised()) setTimeout(() => process.exit(RESTART_CODE), 800);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

// ---------------------------------------------------------------- galería: archivos subidos a EKKO
// Los archivos son copias dentro de EKKO (data/media); borrar aquí nunca toca el original del computador.
// El nombre que se ve se guarda aparte (data/media-meta.json), así cambiarlo no rompe nada de lo que ya los usa.
const MEDIA_META = path.join(path.dirname(MEDIA_DIR), 'media-meta.json');
let mediaMeta = (() => { try { return JSON.parse(fs.readFileSync(MEDIA_META, 'utf8')); } catch { return {}; } })();
const saveMediaMeta = () => { fs.writeFileSync(MEDIA_META + '.tmp', JSON.stringify(mediaMeta, null, 2)); fs.renameSync(MEDIA_META + '.tmp', MEDIA_META); };
// nombre legible a partir del archivo (sin el código que EKKO le agrega al subir)
const prettyName = (f) => path.basename(f, path.extname(f)).replace(/-[a-z0-9]{4}$/i, '').replace(/[-_]+/g, ' ').trim() || f;
function listMedia() {
  return fs.readdirSync(MEDIA_DIR).filter((f) => !f.startsWith('.')).map((f) => {
    const ext = path.extname(f).toLowerCase();
    const type = ['.mp4', '.webm', '.mov', '.m4v', '.mkv'].includes(ext) ? 'video' : ['.mp3', '.wav', '.ogg', '.m4a', '.aac'].includes(ext) ? 'audio' : 'image';
    const st = fs.statSync(path.join(MEDIA_DIR, f));
    return { name: f, title: mediaMeta[f]?.title || prettyName(f), url: '/media/' + f, type, size: st.size, at: mediaMeta[f]?.at || st.mtimeMs };
  }).sort((a, b) => b.at - a.at);
}
// dónde se está usando un archivo (para avisar antes de borrarlo)
function mediaUsage(url) {
  const c = cfg(), used = [];
  const has = (obj) => JSON.stringify(obj ?? '').includes(url);
  if (has(c.church)) used.push('Logo de la iglesia');
  if (has(c.intro)) used.push('Intro');
  if (has(c.outro)) used.push('Cierre');
  if (has(c.moments)) used.push('Videos y fotos del culto');
  if (has(c.screen)) used.push('Fondo de las pantallas');
  if (has(c.layouts)) used.push('Composiciones de cámaras');
  const pd = projectionData();
  if (has(pd.settings)) used.push('Fondo base del proyector');
  if (has(pd.templates)) used.push('Plantillas del proyector');
  if (has(pd.songs)) used.push('Fondo de una canción');
  if (has(pd.lists)) used.push('Lista del proyector');
  try { if (fs.readFileSync(path.join(path.dirname(MEDIA_DIR), 'event-profiles.json'), 'utf8').includes(url)) used.push('Perfiles de evento'); } catch {}
  return used;
}

function lanAddresses() {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal && !/vEthernet|VirtualBox|VMware|WSL/i.test(name)) out.push(a.address);
  }
  return out;
}

// ---------------------------------------------------------------- WebSocket
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
const controls = new Set();
const overlays = new Set();

const publicDesign = () => {
  const c = cfg();
  return { church: c.church, design: c.design, socials: c.socials, service: c.service, intro: c.intro, outro: c.outro, verses: c.verses, screen: c.screen };
};
function broadcastRender() {
  const msg = JSON.stringify({ t: 'render', ...publicDesign(), live });
  for (const ws of overlays) ws.readyState === 1 && ws.send(msg);
}

let qr = null;
async function serverInfo() {
  const ips = lanAddresses().sort((a, b) => (a.startsWith('192.168.137.') ? 1 : 0) - (b.startsWith('192.168.137.') ? 1 : 0));
  const url = ips[0] ? `http://${ips[0]}:${PORT}` : null;
  if (url && (!qr || qr.url !== url)) qr = { url, data: await QRCode.toDataURL(url, { margin: 1, width: 280, color: { dark: '#0b1020', light: '#ffffff' } }) };
  return { port: PORT, urls: ips.map((ip) => `http://${ip}:${PORT}`), overlayUrl: OVERLAY_URL, qr: qr?.data || null };
}

let stateTimer = null;
function broadcastState() {
  if (stateTimer) return;
  stateTimer = setTimeout(async () => {
    stateTimer = null;
    const msg = JSON.stringify({
      t: 'state',
      config: cfg(),
      live,
      obs: obs.status,
      ms: ms.status(),
      media: listMedia(),
      server: await serverInfo(),
      alerts,
      audio: obs.audio,
      net: netResult,
      sys: system(),
      overlayInObs: [...overlays].some((x) => x.isObs),
      profiles: profilesState(),
      sys: sysState,
      hotspot,
      tunnel,
      momentProj: projMoment && proj.live?.itemId === projMoment.itemId ? projMoment.id : null,
      marks: marksState(),
      chat: chatState(),
      bibleOffline: { versions: offlineVersions(), busy: bibleOffline.busy, pct: bibleOffline.pct, error: bibleOffline.error },
      yt: ytState(),
      update: updateState(),
      verseLinked: verseOnProj(),
      lyricSlides: live.lower?.kind === 'lyric' ? buildSlides({ kind: 'song', ref: live.lower.songId }, projCtx()).map((sl) => ({ text: sl.text, label: sl.label })) : [],
      proj: { data: projectionData(), preview: proj.preview, live: proj.live, hidden: proj.hidden, window: { ...proj.window, open: projectorOpen(), clients: [...projectors].filter((p) => !p.isPreview).length }, screens: proj.screens, mediaError: proj.mediaError, livePayload: renderPayload(projCtx(), 'live'), previewPayload: renderPayload(projCtx(), 'preview'), previewSlides: proj.preview ? slidesSummary(proj.preview.itemId, projCtx()) : [], liveSlides: proj.live ? slidesSummary(proj.live.itemId, projCtx()) : [] },
      meta: { platforms: PLATFORMS, versions: bibleVersions(), versionNames: bibleNames(), bibleVersion: bibleDefault(), ownBibles: ownBibles(), books: books(), screenScene: SCENE_SCREEN, isLive: isLive(), appVersion: APP_VERSION, layoutKinds: LAYOUT_KINDS },
    });
    for (const ws of controls) ws.readyState === 1 && ws.send(msg);
  }, 60);
}

// YouTube con la cuenta conectada: la dirección y la clave las pone EKKO, y cada culto es una transmisión nueva
const ytManagedDest = () => (ytState().connected ? cfg().stream.destinations.find((d) => d.enabled && d.platform === 'youtube' && d.managed && !d.vertical) : null);
async function prepareYoutube({ test = false } = {}) {
  const d = ytManagedDest();
  if (!d) return;
  try {
    const s = await ytEnsureStream();
    if (s.url && (d.url !== s.url || d.key !== s.key)) { d.url = s.url; d.key = s.key; setSection('stream', cfg().stream); ms.configure(cfg().stream); }
    const b = cfg().broadcast;
    await ytEnsureBroadcast({ ...broadcastText(), privacy: b.ytPrivacy || 'public', latency: b.ytLatency || 'normal', autoStart: !test });
    ytThumbnail();
    yt.last = { ok: true, text: test ? 'YouTube: transmisión de prueba creada. La vista previa aparece en YouTube Studio en unos segundos.' : `YouTube: transmisión creada con el título “${broadcastText().title}”.`, at: Date.now() };
  } catch (e) {
    yt.last = { ok: false, text: e.message, at: Date.now() };
    sysNote('YouTube: ' + e.message, 'warn', 120);
  }
  broadcastState();
}
// Espera a que llegue la señal y pasa la transmisión a prueba (vista previa) o a en vivo
let ytTransTimer = null;
function ytTransitionSoon(to) {
  clearTimeout(ytTransTimer);
  if (!ytManagedDest()) return;
  let tries = 0;
  const go = async () => {
    try {
      await ytTransition(to);
      yt.last = { ok: true, text: to === 'live' ? 'YouTube: en vivo.' : 'YouTube: la vista previa está lista en YouTube Studio (todavía no es pública).', at: Date.now() };
      broadcastState();
    } catch (e) {
      if (!isQuotaError(e) && ++tries < 24) ytTransTimer = setTimeout(go, 5000); // YouTube tarda unos segundos en recibir la señal
      else { yt.last = { ok: false, text: e.message, at: Date.now() }; sysNote('YouTube: ' + e.message, 'warn', 120); }
    }
  };
  ytTransTimer = setTimeout(go, 6000);
}

const ACCOUNT_FIX = 'En OBS ve a Archivo → Ajustes → Emisión, toca “Desconectar cuenta”, en Servicio elige “Personalizado” y Aceptar. Después vuelve a iniciar desde EKKO (EKKO pone la dirección y la clave solo).';
async function streamTarget({ test = false } = {}) {
  const acc = await obs.connectedAccount();
  if (acc) throw new Error(`OBS tiene conectada una cuenta (${acc}) y por eso pide su propia ventana de emisión. ${ACCOUNT_FIX}`);
  await prepareYoutube({ test });
  const s = cfg().stream;
  if (s.mode === 'direct') {
    const d = s.destinations.find((x) => x.enabled);
    if (!d) throw new Error('Falta decir a dónde transmitir: ve a Transmisión y agrega YouTube, Facebook u otra.');
    await obs.setStreamTarget(d.url || PLATFORMS[d.platform]?.url, d.key);
  } else {
    if (!s.destinations.some((x) => x.enabled)) throw new Error('Falta decir a dónde transmitir: ve a Transmisión y agrega YouTube, Facebook u otra.');
    await obs.setStreamTarget(LOCAL_SERVER, LOCAL_KEY);
  }
}

const firstCamScene = () => {
  const cam = cfg().cameras[0];
  return cam ? camScene(cam) : null;
};

// Autofoco apagado automáticamente: al conectar, cada cámara USB enfoca una vez y queda fija
async function lockFocusAll() {
  const done = new Set();
  for (const cam of cfg().cameras) {
    if (cam.focus === 'auto') continue;
    const name = await obs.deviceName(cam.source);
    if (!name || done.has(name)) continue;
    done.add(name);
    try { const r = cam.focusValue != null ? await focus(name, 'set', cam.focusValue) : await focus(name, 'manual'); if (r[0]?.supported) console.log('[EKKO] Enfoque fijo:', name, r[0].value); } catch {}
  }
}

// ---------------------------------------------------------------- proyección (salida independiente de la transmisión)
const projectors = new Set();
const projCtx = () => ({ verses: cfg().verses, announcements: cfg().announcements, church: cfg().church });
let lastProjKeys = {};
// Solo se envía a la ventana de proyección cuando su diapositiva cambia de verdad (nada de recargas)
// canción que está en el proyector (o null)
function projSongRef() {
  if (!proj.live) return null;
  const item = projectionData().lists.flatMap((l) => l.items).find((x) => x.id === proj.live.itemId);
  return item?.kind === 'song' ? item.ref : null;
}
// al quitar la letra de la transmisión, si el proyector tiene esa misma canción también se quita (y al revés)
function endSongTogether() {
  if ((live.lower?.kind === 'lyric' && projSongRef() === live.lower.songId) || verseOnProj()) { proj.live = null; proj.hidden = false; linkedVerse = null; projChanged(); }
}
// versículo que salió a la vez en la transmisión y en el proyector
var linkedVerse = null; // var: se usa desde funciones que pueden correr antes de esta línea
const verseOnProj = () => live.lower?.kind === 'verse' && !!linkedVerse && proj.live?.itemId === linkedVerse.itemId;
const sameSongOnProj = (songId) => !!proj.live && projSongRef() === songId;
const projIndex = () => renderPayload(projCtx(), 'live').index || 0;
let lastProjSong = null;
function projChanged() {
  // la letra de la transmisión va siempre en la misma estrofa que el proyector cuando es la misma canción
  if (live.lower?.kind === 'lyric' && sameSongOnProj(live.lower.songId) && !proj.hidden) {
    const i = projIndex();
    if (live.lower.part !== i) setZone('lower', lowerFor('lyric', { songId: live.lower.songId, part: i }), null);
  }
  // versículo junto: misma parte del pasaje en las dos; si se quita del proyector, se quita también del video
  if (linkedVerse && live.lower?.kind === 'verse') {
    if (!proj.live) { linkedVerse = null; setZone('lower', null); }
    else if (proj.live.itemId !== linkedVerse.itemId) linkedVerse = null;
    else if (!proj.hidden && live.lower.parts > 1) {
      const i = projIndex();
      if (i < live.lower.parts && live.lower.part !== i) setZone('lower', lowerFor('verse', { ...live.lower.verse, part: i }), remaining(live.lower));
    }
  }
  const nowSong = projSongRef();
  if (lastProjSong && !nowSong && !proj.live && live.lower?.kind === 'lyric' && live.lower.songId === lastProjSong) setZone('lower', null);
  lastProjSong = nowSong;
  if (cfg().design.lyricsFollow && proj.live && !proj.hidden) {
    const pl = renderPayload(projCtx(), 'live');
    const item = projectionData().lists.flatMap((l) => l.items).find((x) => x.id === pl.itemId);
    if (item?.kind === 'song' && (live.lower?.kind === 'lyric' || !live.lower)) {
      const cur = live.lower;
      if (!cur || cur.songId !== item.ref || cur.part !== pl.index) setZone('lower', lowerFor('lyric', { songId: item.ref, part: pl.index }), null);
    } else if (item?.kind !== 'song' && live.lower?.kind === 'lyric') setZone('lower', null); // terminó la alabanza en el proyector
  }
  proj.mediaError = null;
  for (const ws of projectors) {
    if (ws.readyState !== 1) continue;
    const payload = renderPayload(projCtx(), ws.which || 'live');
    const k = JSON.stringify(payload);
    if (ws.lastSent === k) continue;
    ws.lastSent = k;
    ws.send(JSON.stringify({ t: 'proj', ...payload }));
  }
  broadcastState();
}
onProjectionChange(() => broadcastState());

// Las escenas de OBS se crean y actualizan solas cuando cambian las cámaras (sin tocar "Aplicar en OBS")
let syncChain = Promise.resolve();
let autoSyncTimer = null;
function runSync(auto) {
  const p = syncChain.then(() => obs.sync(cfg(), OVERLAY_URL, auto));
  syncChain = p.catch(() => {});
  return p;
}
function scheduleAutoSync() {
  clearTimeout(autoSyncTimer);
  if (!obs.status.connected) return;
  autoSyncTimer = setTimeout(() => runSync(true).then(() => broadcastState()).catch((e) => console.log('[EKKO] Sincronización automática:', e.message)), 1200);
}

// Los errores de OBS llegan en inglés: se traducen a algo que diga qué hacer
function friendlyError(e) {
  const m = e?.message || String(e);
  if (/No source was found by the name of `?EKKO · ([^`]+)`?/i.test(m)) return 'Esa cámara todavía no estaba lista. Inténtalo otra vez en un segundo.';
  if (/No source was found|not found/i.test(m)) return 'OBS no encuentra esa fuente. Revisa en Cámaras que la fuente elegida exista en OBS.';
  if (/already active|output is (already )?running/i.test(m)) return 'Eso ya está en marcha.';
  if (/not active|output is not running/i.test(m)) return 'Eso ya estaba detenido.';
  if (/Socket not identified|not connected|ECONNREFUSED/i.test(m)) return 'Abre el programa OBS en el computador y espera unos segundos.';
  if (/timed? ?out/i.test(m)) return 'OBS tardó en responder. Intenta de nuevo; si sigue, reinicia OBS.';
  if (/^[\x00-\x7F]*$/.test(m) && /[a-z]{4,}/i.test(m)) return 'OBS no pudo hacerlo. Intenta de nuevo; si sigue, reinicia OBS. (' + m + ')';
  return m;
}

const commands = {
  // Wi-Fi propio del computador (segunda opción para el celular)
  'hotspot.status': async () => { await hotspotStatus(); await hotspotQr(); return hotspot; },
  'hotspot.on': async () => {
    const sys = cfg().system;
    if (!sys.hotspotPass) { sys.hotspotPass = Array.from(crypto.randomBytes(10), (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''); setSection('system', sys); }
    const ssid = ('EKKO ' + (cfg().church.name || 'Iglesia')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w \-]/g, '').slice(0, 32).trim();
    await hotspotOn(ssid, sys.hotspotPass);
    await hotspotQr();
    return hotspot;
  },
  'hotspot.off': async () => { await hotspotOff(); return hotspot; },
  // entrar desde internet (túnel de Cloudflare): solo se cambia desde la red de la iglesia, nunca por el mismo túnel
  'tunnel.save': async (a, ctx) => { if (!ctx?.local) throw new Error('El túnel solo se cambia desde el computador de la iglesia o desde su Wi-Fi.'); return tunnelSave(a); },
  'tunnel.forget': async (a, ctx) => { if (!ctx?.local) throw new Error('El túnel solo se cambia desde el computador de la iglesia o desde su Wi-Fi.'); return tunnelForget(); },
  // dejar entrar al celular en el firewall de Windows (pide permiso de administrador una vez)
  'system.firewall': async () => {
    const { execFile } = await import('node:child_process');
    const node = process.execPath.replace(/'/g, "''");
    // regla del firewall con permiso de administrador (Windows pregunta una vez). Va codificado para que las
    // rutas con espacios (por ejemplo "C:\Users\Mi Iglesia") no se rompan.
    const inner = `Remove-NetFirewallRule -DisplayName 'EKKO' -ErrorAction SilentlyContinue; New-NetFirewallRule -DisplayName 'EKKO' -Direction Inbound -Program '${node}' -Action Allow -Profile Any | Out-Null`;
    const b64 = Buffer.from(inner, 'utf16le').toString('base64');
    await new Promise((ok) => execFile('powershell.exe', ['-NoProfile', '-Command', `Start-Process powershell -Verb RunAs -WindowStyle Hidden -ArgumentList '-NoProfile','-EncodedCommand','${b64}'`], { windowsHide: true, timeout: 60000 }, () => ok()));
    return { asked: true };
  },
  'clip.mark': async () => {
    if (obs.status.recording) {
      const t = await obs.recordOffset();
      addMark({ source: 'rec', session: recSession, t: t ?? 0 });
    } else if (obs.status.streaming) {
      if (!obs.status.replay && !(await obs.ensureReplayBuffer(120))) throw new Error('Para marcar momentos sin grabar, OBS necesita el búfer de repetición. Toca Grabar, o actívalo en OBS → Ajustes → Salida.');
      const file = await obs.saveReplay();
      const dur = await videoDuration(file);
      addMark({ source: 'replay', file, dur, t: dur ?? 0 });
    } else throw new Error('Marca los momentos mientras transmites o grabas.');
    return { count: marksState().length };
  },
  'clip.update': ({ id, label }) => { updateMark(id, { label: String(label || '').slice(0, 80) }); },
  'clip.delete': ({ id }) => { deleteMark(id); },
  'clip.window': ({ id }) => { const m = getMark(id); if (!m) throw new Error('Ese momento ya no está.'); return { ...windowOf(m), t: m.t }; },
  'clip.make': async ({ id, start, end, vertical, title }) => {
    const base = (await obs.getRecordDir().catch(() => '')) || path.join(os.homedir(), 'Videos');
    const out = await makeClip(id, { start, end, vertical: vertical !== false, title, color: cfg().design.primary, encoder: ms.encoder || 'libx264', outDir: path.join(base, 'Recortes EKKO') });
    const { spawn } = await import('node:child_process');
    spawn('explorer', ['/select,', out], { detached: true, stdio: 'ignore' }).unref();
    return { file: out };
  },
  // Biblia completa sin internet: la descarga sigue sola; el avance llega con el estado
  'bible.download': ({ version }) => {
    downloadVersion(version, () => broadcastState()).then(() => sysNote(`La Biblia ${version} quedó lista para usar sin internet.`, 'ok', 20)).catch(() => {});
    return { started: true };
  },
  'yt.connect': async () => connectYoutube(),
  'yt.thumbnail': async () => { if (!ytCurrentId()) throw new Error('YouTube todavía no tiene la transmisión de hoy. Se pone sola al iniciar.'); await ytThumbnail(true); },
  // mostrar un comentario en la transmisión (como un aviso, se quita solo)
  'chat.show': ({ id }) => {
    const m = ytChat.messages.find((x) => x.id === id);
    if (!m) throw new Error('Ese comentario ya no está.');
    setZone('lower', { kind: 'announcement', title: m.author, text: m.text, icon: m.prayer ? 'heart' : 'users', chatId: m.id }, 15);
  },
  'chat.prayer': ({ id }) => { const m = ytChat.messages.find((x) => x.id === id); if (m) m.prayer = !m.prayer; },
  'yt.disconnect': async () => { clearTimeout(ytTimer); await ytDisconnect(); },
  'yt.setTitle': async () => {
    const r = await ytSetTitle(broadcastText());
    if (!r) throw new Error('YouTube todavía no tiene una transmisión de este canal. Inicia la transmisión (o la señal de prueba) y vuelve a intentarlo.');
    yt.last = { ok: true, text: `Título puesto en YouTube: “${broadcastText().title}”`, at: Date.now() };
    return r;
  },
  'system.info': async () => { await refreshSys(); broadcastState(); return sysState; },
  'system.startup': async ({ on }) => { await setStartWithWindows(!!on); await refreshSys(); },
  'system.desktop': async () => { await desktopShortcut(); await refreshSys(); },
  'system.openObs': async () => { const opened = await launchObs(); connectSoon(); await refreshSys(); return { opened }; },
  'update.check': () => updateCheck(),
  'update.install': async () => {
    if (isLive()) throw new Error('Estás en vivo. Actualiza EKKO cuando termine la transmisión.');
    if (obs.status.recording) throw new Error('OBS está grabando. Actualiza EKKO cuando termine la grabación.');
    await updateInstall();
  },
  'system.quit': () => { if (isLive()) throw new Error('Estás en vivo. Termina la transmisión antes de cerrar EKKO.'); setTimeout(() => process.exit(0), 600); },
  'system.restart': () => {
    if (!supervised()) throw new Error('Cierra EKKO y vuelve a abrirlo con el acceso directo.');
    if (isLive()) throw new Error('Estás en vivo. Reinicia EKKO cuando termine la transmisión.');
    setTimeout(() => process.exit(RESTART_CODE), 600);
  },
  // configuración
  'config.save': ({ section, value }) => {
    if (section === 'security' && !/^\d{4,8}$/.test(String(value?.pin || ''))) throw new Error('Escribe un PIN de 4 a 8 números.');
    setSection(section, value);
    if (section === 'security') for (const c of controls) if (!c.isLocal) c.close(); // los celulares deben ingresar el PIN nuevo
    if (section === 'obs') obs.configure(cfg().obs);
    if (section === 'stream') ms.configure(cfg().stream);
    if (section === 'audio') scheduleAvSync();
    if (section === 'design' && obs.status.connected) obs.applyTransition(cfg().design);
    if (section === 'cameras' || section === 'layouts') scheduleAutoSync();
    if (['verses', 'announcements', 'church'].includes(section)) projChanged(); // contenido compartido con la proyección
    broadcastRender();
  },
  // borrar de EKKO (si se está usando, primero avisa dónde; con force se borra igual)
  'media.delete': ({ name, force }) => {
    const base = path.basename(name);
    const used = mediaUsage('/media/' + base);
    if (used.length && !force) return { used };
    const f = path.join(MEDIA_DIR, base);
    if (fs.existsSync(f)) fs.unlinkSync(f);
    if (mediaMeta[base]) { delete mediaMeta[base]; saveMediaMeta(); }
    pruneProjectorMedia({ url: '/media/' + base });
    return { deleted: true };
  },
  'media.rename': ({ name, title }) => {
    const base = path.basename(name);
    if (!fs.existsSync(path.join(MEDIA_DIR, base))) throw new Error('Ese archivo ya no está.');
    const t = String(title || '').trim().slice(0, 80);
    if (!t) throw new Error('Escribe un nombre.');
    mediaMeta[base] = { ...(mediaMeta[base] || {}), title: t };
    saveMediaMeta();
  },
  'media.usage': ({ name }) => mediaUsage('/media/' + path.basename(name)),
  'bible.remove': ({ version }) => removeBible(version),
  'bible.lookup': ({ ref, version }) => lookup(ref, version),
  'bible.chapter': ({ book, chapter: ch, version }) => chapter(Number(book), Number(ch), version),

  // gráficos
  'gfx.lower': async ({ kind, data, seconds, proj: withProj }) => {
    // la misma canción que está en el proyector: la letra arranca en la misma estrofa
    if (kind === 'lyric' && data?.songId && sameSongOnProj(data.songId)) data = { ...data, part: projIndex() };
    const value = lowerFor(kind, data);
    setZone('lower', value, seconds ?? null);
    // versículo desde En vivo: sale también en el proyector, con su plantilla y fondo de versículos
    if (kind === 'verse' && withProj) {
      const v = value.verse || {};
      const itemId = await commands['proj.openItem'](v.id ? { kind: 'verse', ref: v.id } : { kind: 'verse', data: { ref: v.ref, base: v.base, version: v.version, text: v.text, parts: v.parts } });
      linkedVerse = { itemId };
      await commands['proj.show']({ itemId, slide: value.part || 0 });
    }
  },
  'gfx.hideLower': () => { endSongTogether(); setZone('lower', null); },
  // Siguiente / anterior versículo del pasaje en pantalla (como en Holyrics)
  'gfx.verseStep': async ({ dir }) => {
    const L = live.lower;
    if (!L || !['verse', 'lyric'].includes(L.kind)) throw new Error('Primero muestra un versículo o una alabanza.');
    const i = L.part + (Number(dir) || 1);
    if (i < 0 || i >= L.parts) return { end: true };
    // misma canción en el proyector: se mueve el proyector y la letra lo sigue (un solo control)
    if ((L.kind === 'lyric' && sameSongOnProj(L.songId)) || (L.kind === 'verse' && verseOnProj())) { await commands['proj.show']({ itemId: proj.live.itemId, slide: i }); return { part: i, parts: L.parts }; }
    const keep = remaining(L);
    setZone('lower', L.kind === 'lyric' ? lowerFor('lyric', { songId: L.songId, part: i }) : lowerFor('verse', { ...L.verse, part: i }), keep || null);
    return { part: i, parts: L.parts };
  },
  'gfx.socials': ({ seconds }) => setZone('socials', {}, socialsSeconds(seconds ?? cfg().automations.socials.duration)),
  'gfx.hideSocials': () => setZone('socials', null),
  'gfx.logo': ({ visible }) => { cfg().design.logoVisible = !!visible; setSection('design', cfg().design); broadcastRender(); },
  'gfx.clear': () => { endSongTogether(); setZone('lower', null); setZone('socials', null); },
  'gfx.mode': ({ mode }) => setMode(mode),

  // OBS
  'obs.connect': async ({ url, password } = {}) => {
    if (url) { cfg().obs.url = url; cfg().obs.password = password ?? cfg().obs.password; setSection('obs', cfg().obs); obs.configure(cfg().obs); }
    await obs.connect(true); // el botón Conectar / Reconectar sí rehace la conexión
  },
  'obs.disconnect': () => obs.disconnect(),
  'obs.sources': () => obs.listSources(),
  'obs.devices': () => obs.listDevices(),
  'obs.createCamera': ({ name, id }) => obs.createCameraInput(name, id),
  'obs.sync': () => runSync(false),
  'obs.scene': async ({ scene }) => {
    // si la cámara es nueva y su escena aún no existe en OBS, se prepara en el momento
    if (!obs.status.scenes.includes(scene)) {
      clearTimeout(autoSyncTimer);
      await runSync(true);
      await obs.refreshScenes();
      if (!obs.status.scenes.includes(scene)) throw new Error('Esa cámara no tiene imagen en OBS. Ve a Cámaras y revisa que tenga una fuente elegida.');
    }
    await obs.setScene(scene);
    if (scene !== SCENE_SCREEN && live.mode !== 'none') setMode('none');
  },
  'obs.shot': async ({ source, width }) => obs.screenshot(source || obs.status.currentScene, width),
  'record.start': () => obs.startRecord(),
  'record.stop': () => obs.stopRecord(),
  'stream.start': async () => { await streamTarget(); await obs.startStream(); ytAuto(); },
  'stream.stop': async () => { const wasTest = live.testSignal; await obs.stopStream(); live.testSignal = false; if (wasTest) { clearTimeout(ytTransTimer); ytFinishBroadcast(); } },
  // Vista previa en plataformas: envía la señal sin el flujo del culto. YouTube Studio y Facebook muestran la vista
  // previa y no publican hasta que la persona toca "Transmitir" allí (si la plataforma no tiene inicio automático).
  'stream.test': async () => {
    await streamTarget({ test: true });
    live.testSignal = true;
    await obs.startStream();
    ytAuto();
    ytTransitionSoon('testing');
  },

  // flujo del culto
  'service.start': async ({ record } = {}) => {
    live.testSignal = false;
    await obs.call('GetVersion');
    setZone('lower', null);
    setMode('intro');
    try { await obs.setScene(SCENE_SCREEN); } catch { throw new Error('Ve a Cámaras y toca “Aplicar en OBS”. Luego vuelve a empezar.'); }
    // si ya venía la señal de prueba, la transmisión sigue tal cual (no se reinicia ni se reconfigura)
    if (!obs.status.streaming) { await streamTarget(); await obs.startStream(); }
    startReplayIfNeeded().catch(() => {});
    ytAuto();
    ytTransitionSoon('live');
    if (record) await obs.startRecord().catch(() => {});
    clearSeq();
    live.step = cfg().sequence.steps[0]?.type === 'intro' ? 0 : -1;
  },
  'service.live': async ({ scene } = {}) => {
    const target = scene || firstCamScene();
    if (!target) throw new Error('Ve a Cámaras y agrega al menos una cámara.');
    await obs.setScene(target);
    setMode('none');
  },
  'service.intro': async () => { setMode('intro'); await obs.setScene(SCENE_SCREEN).catch(() => {}); },
  'service.outro': async () => { setZone('lower', null); setZone('socials', null); setMode('outro'); await obs.setScene(SCENE_SCREEN).catch(() => {}); },
  // Finalizar: con cierre (se reproduce una vez y luego se corta) o de inmediato
  'service.end': async ({ withOutro }) => {
    if (!withOutro) return finishService();
    setZone('lower', null); setZone('socials', null);
    live.ending = true;
    setMode('outro');
    await obs.setScene(SCENE_SCREEN).catch(() => {});
    clearTimeout(endFallback);
    endFallback = setTimeout(() => { if (live.ending) finishService(); }, 30 * 60 * 1000); // seguridad
  },
  ...projectionCommands({ ctx: () => projCtx(), port: PORT, changed: () => projChanged() }),
  // perfiles de evento: al usar uno cambian diseño, intro/cierre, orden del culto, etc. (gráficos y proyector se actualizan)
  ...profileCommands({ changed: (applied) => { if (applied) { broadcastRender(); projChanged(); if (obs.status.connected) obs.applyTransition(cfg().design); } broadcastState(); } }),
  'service.cancelEnd': () => { live.ending = false; clearTimeout(endFallback); },

  // Momentos: video o foto a pantalla completa; al terminar vuelve a la cámara anterior
  'moment.play': ({ id, where }) => playMoment(id, where),
  'moment.stop': () => endMoment(),
  'service.stop': () => finishService(),

  // secuencia del culto
  'seq.go': ({ index }) => runStep(Number(index)),
  'seq.next': () => runStep(live.step + 1),
  'seq.reset': () => { clearSeq(); live.step = -1; },

  // cultos guardados
  'session.list': () => listSessions(),
  'session.save': ({ name }) => saveSession(name),
  // culto preparado en el celular del pastor (app EKKO Pastor): se guarda en Cultos guardados
  'session.import': async ({ data }) => {
    const d = data || {};
    if (d.app !== 'ekko-pastor') throw new Error('Esto no es un culto de EKKO Pastor.');
    const c = cfg();
    const sv = d.service || {};
    // alabanzas: se buscan por nombre en las canciones de esta iglesia
    const plainT = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const songs = projectionData().songs || [];
    const found = [], missing = [];
    for (const t of d.songs || []) { const so = songs.find((x) => plainT(x.title) === plainT(t)); so ? found.push(so.id) : missing.push(t); }
    // versículos: si viene solo la cita, EKKO trae el texto (si hay internet o la Biblia está descargada)
    const verses = [];
    for (const v of d.verses || []) {
      if (!v?.ref) continue;
      if (v.text) { verses.push({ id: uid(), ref: v.ref, version: v.version || 'RV1960', text: v.text }); continue; }
      try { const r = await lookup(v.ref, bibleVersions().includes(v.version) ? v.version : undefined); verses.push({ id: uid(), ...r }); }
      catch { verses.push({ id: uid(), ref: v.ref, version: v.version || 'RV1960', text: '' }); }
    }
    const file = saveSessionData(d.name || sv.title, {
      startTime: d.startTime || c.intro.startTime || '',
      service: { ...c.service, title: sv.title || '', series: sv.series || '', preacher: sv.preacher || '', preacherRole: sv.preacherRole || '', preacherPhoto: '', songs: found },
      verses,
      announcements: (d.announcements || []).filter((a) => a?.title || a?.text).map((a) => ({ id: uid(), title: a.title || 'Aviso', text: a.text || '', icon: 'megaphone' })),
      sequence: c.sequence, // el orden del culto es el de esta iglesia
      notes: String(d.notes || '').slice(0, 4000),
      from: 'EKKO Pastor',
    });
    broadcastState();
    return { file, missing, verses: verses.length, emptyVerses: verses.filter((v) => !v.text).map((v) => v.ref) };
  },
  'session.load': ({ file }) => { const n = loadSession(file); broadcastRender(); return n; },
  'session.delete': ({ file }) => deleteSession(file),

  // audio
  'audio.refresh': () => obs.refreshAudio(),
  'audio.volume': ({ name, db }) => obs.setVolume(name, Number(db)),
  'audio.mute': ({ name, muted }) => obs.setMute(name, muted),
  'audio.voice': async ({ name, level }) => {
    await obs.setVoice(name, level);
    const a = cfg().audio;
    a.inputs[name] = { ...(a.inputs[name] || {}), voice: level };
    setSection('audio', a);
  },

  // imagen
  'obs.applyLooks': () => obs.applyLooks(cfg()),
  'obs.compareLooks': () => obs.compareLooks(cfg(), 4),

  // enfoque de cámaras USB: auto = autofoco; lock = fijo en el valor guardado; set = fijo en "value"
  'cam.focus': async ({ id, mode, value }) => {
    const cam = cfg().cameras.find((c) => c.id === id);
    if (!cam) throw new Error('Esa cámara ya no existe.');
    const name = await obs.deviceName(cam.source);
    if (!name) throw new Error('Esta cámara no permite controlar el enfoque desde EKKO.');
    let r;
    if (mode === 'auto') r = await focus(name, 'auto');
    else if (mode === 'set') r = await focus(name, 'set', Number(value));
    else r = cam.focusValue != null ? await focus(name, 'set', cam.focusValue) : await focus(name, 'manual');
    if (!r[0]?.supported) throw new Error('Esta cámara no permite controlar el enfoque.');
    for (const c of cfg().cameras) if (c.source === cam.source) { c.focus = mode === 'auto' ? 'auto' : 'lock'; if (mode !== 'auto') c.focusValue = r[0].value; }
    setSection('cameras', cfg().cameras);
    return r[0];
  },
  'cam.focusInfo': async () => {
    const out = {};
    let list = [];
    try { list = await focus('', 'get'); } catch { return out; }
    for (const cam of cfg().cameras) {
      const name = await obs.deviceName(cam.source);
      const d = name && list.find((x) => x.name.toLowerCase() === name.toLowerCase());
      out[cam.id] = d ? { supported: d.supported, auto: d.auto, value: d.value, min: d.min, max: d.max } : { supported: false };
    }
    return out;
  },
  'gfx.measure': () => measureGraphics(),

  // grabación
  'rec.getDir': async () => ({ dir: await obs.getRecordDir(), freeGB: diskFree(await obs.getRecordDir()) }),
  'rec.setDir': async ({ dir }) => {
    if (!dir || !fs.existsSync(dir)) throw new Error('Esa carpeta no existe. Toca “Elegir carpeta…” para buscarla.');
    await obs.setRecordDir(dir);
    cfg().recording.dir = dir; setSection('recording', cfg().recording);
    return { dir, freeGB: diskFree(dir) };
  },
  'rec.pickDir': async () => {
    const cur = await obs.getRecordDir().catch(() => '');
    const dir = await pickFolder(cur);
    if (!dir) return null;
    return commands['rec.setDir']({ dir });
  },

  // red y salida
  'net.test': async () => { netResult = await networkTest(cfg().stream); return netResult; },
  'obs.outputInfo': () => obs.getOutputInfo(),
  'obs.applyOutput': (args) => obs.applyOutput(args),
  'obs.lightMode': async () => {
    const vendor = await gpuVendor();
    const r = await obs.lightMode({ gpuVendor: vendor, bitrate: 3500 });
    // la vertical también en modo liviano
    const st = cfg().stream;
    const vert = st.destinations.filter((d) => d.vertical && d.verticalQuality !== '720');
    if (vert.length) { vert.forEach((d) => { d.verticalQuality = '720'; }); setSection('stream', st); ms.configure(st); }
    if (st.destinations.some((d) => d.vertical)) r.done.push('Vertical en 720p (liviano)');
    return r;
  },

  // lista de comprobación antes de salir en vivo
  'check.run': async ({ record } = {}) => {
    const c = cfg(), o = obs.status, items = [];
    const add = (group, label, status, detail = '', fix = '') => items.push({ group, label, status, detail, fix });
    add('OBS', 'OBS conectado', o.connected ? 'ok' : 'fail', o.connected ? o.version : o.error || '', 'settings');
    if (o.connected) {
      const missing = c.cameras.filter((cam) => !o.scenes.includes(camScene(cam))).map((x) => x.name);
      add('OBS', 'Escenas de EKKO preparadas', !c.cameras.length ? 'fail' : missing.length || !o.scenes.includes(SCENE_SCREEN) ? 'warn' : 'ok',
        !c.cameras.length ? 'No hay cámaras configuradas' : missing.length ? `Falta aplicar: ${missing.join(', ')}` : `${c.cameras.length} cámara(s) + pantalla completa`, 'cameras');
      const ovObs = [...overlays].some((x) => x.isObs);
      add('OBS', 'Gráficos cargados en OBS', ovObs ? 'ok' : 'warn', ovObs ? 'La fuente “EKKO · Gráficos” está activa' : 'Pulsa “Aplicar en OBS” en Cámaras', 'cameras');
      const out = o.output || {};
      add('OBS', 'Video de salida', out.fps >= 29 ? 'ok' : 'warn', `${out.w}×${out.h} a ${Math.round(out.fps || 0)} fps`, 'review');
      const acc = await obs.connectedAccount();
      add('OBS', 'OBS sin cuenta conectada', acc ? 'fail' : 'ok', acc ? `OBS tiene conectada la cuenta ${acc}: pedirá su propia ventana y no dejará transmitir desde EKKO. ${ACCOUNT_FIX}` : 'EKKO maneja a dónde se transmite', 'settings');

      // audio
      const mics = Object.entries(c.audio.inputs || {}).filter(([, m]) => m.role === 'mic');
      if (!mics.length) add('Audio', 'Micrófono principal identificado', 'warn', 'Marca en Audio cuál es el micrófono del pastor para vigilarlo', 'audio');
      for (const [name, m] of mics) {
        const a = obs.audio.find((x) => x.name === name);
        const L = obs.levels[name];
        const label = m.label || name;
        if (!a) add('Audio', label, 'fail', 'No existe en OBS', 'audio');
        else if (a.muted) add('Audio', label, 'fail', 'Está silenciado', 'audio');
        else if (!L || Date.now() - L.lastSignal > 30000) add('Audio', label, 'warn', 'Sin señal en los últimos 30 s. Habla al micrófono para probar.', 'audio');
        else if (L.clips.filter((t) => Date.now() - t < 10000).length >= 3) add('Audio', label, 'warn', 'Está saturando; baja la ganancia', 'audio');
        else add('Audio', label, 'ok', `Señal correcta${m.voice && m.voice !== 'off' ? ' · voz mejorada' : ''}`, 'audio');
      }
    }

    // plataformas
    const dests = c.stream.destinations.filter((d) => d.enabled);
    add('Transmisión', 'Plataformas activas', dests.length ? 'ok' : 'fail', dests.length ? dests.map((d) => d.name).join(', ') : 'Ninguna activa', 'stream');
    const checks = await Promise.all(dests.map((d) => tcpCheck(d.url || PLATFORMS[d.platform]?.url || '', 4000)));
    dests.forEach((d, i) => {
      if (!d.key) add('Transmisión', d.name, 'fail', 'Falta la clave de transmisión', 'stream');
      else add('Transmisión', d.name, checks[i].ok ? 'ok' : 'fail', checks[i].ok ? `Servidor responde (${checks[i].ms} ms)` : `Sin conexión: ${checks[i].error}`, 'stream');
    });
    if (!netResult) add('Transmisión', 'Prueba de red', 'warn', 'Haz una prueba de red para saber si tu internet alcanza', 'review');
    else {
      const enough = netResult.rec.pick && netResult.upload >= netResult.rec.neededMbps;
      const age = Math.round((Date.now() - netResult.at) / 60000);
      add('Transmisión', 'Prueba de red', enough ? (age > 180 ? 'warn' : 'ok') : 'fail', `${netResult.upload} Mbps de subida, necesitas ~${netResult.rec.neededMbps} Mbps (hace ${age} min)`, 'review');
    }

    // grabación
    if (record && o.connected) {
      try {
        const dir = await obs.getRecordDir();
        const free = diskFree(dir);
        add('Grabación', 'Espacio para grabar', free == null ? 'warn' : free < 5 ? 'fail' : free < 20 ? 'warn' : 'ok', `${dir} · ${free ?? '?'} GB libres (≈ ${free ? Math.floor(free / 2.7) : '?'} h a 6 Mbps)`, 'review');
      } catch { add('Grabación', 'Carpeta de grabación', 'warn', 'No se pudo leer', 'review'); }
    }

    // contenido
    add('Culto', 'Título de la prédica', c.service.title && c.service.title !== 'Título de la prédica' ? 'ok' : 'warn', c.service.title, 'service');
    add('Culto', 'Predicador', c.service.preacher && c.service.preacher !== 'Nombre del Pastor' ? 'ok' : 'warn', c.service.preacher, 'service');
    add('Culto', 'Versículos preparados', c.verses.length ? 'ok' : 'warn', `${c.verses.length} versículo(s)`, 'service');
    add('Culto', 'Logo de la iglesia', c.church.logo ? 'ok' : 'warn', c.church.logo ? 'Cargado' : 'Sin logo: se mostrará el nombre', 'design');
    return items;
  },
};

const pinTries = new Map(); // intentos de PIN equivocados por dirección
wss.on('connection', (ws, req) => {
  const local = isLocalReq(req);
  ws.isLocal = local;
  let role = null;
  ws.on('message', async (raw) => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'hello') {
      if (m.role === 'projection') {
        role = 'projection'; projectors.add(ws);
        ws.isPreview = !!m.preview;
        ws.send(JSON.stringify({ t: 'proj', ...renderPayload(projCtx(), m.preview === 'prepare' ? 'preview' : 'live') }));
        ws.which = m.preview === 'prepare' ? 'preview' : 'live';
        broadcastState();
        return;
      }
      if (m.role === 'overlay') {
        role = 'overlay'; overlays.add(ws);
        ws.isObs = /OBS\//.test(req.headers['user-agent'] || '');
        ws.send(JSON.stringify({ t: 'render', ...publicDesign(), live, build: BUILD }));
        return;
      }
      const pin = cfg().security.pin;
      // muchos PIN equivocados seguidos desde afuera: se bloquea un rato (que nadie lo adivine probando)
      const who = req.headers['cf-connecting-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
      const tries = pinTries.get(who) || { n: 0, until: 0 };
      if (!local && tries.until > Date.now()) return ws.send(JSON.stringify({ t: 'auth', ok: false, locked: Math.ceil((tries.until - Date.now()) / 60000) }));
      const ok = local || m.pin === pin || m.token === tokenFor(pin);
      if (!ok) {
        if (m.pin) { tries.n++; if (tries.n >= 5) { tries.until = Date.now() + 5 * 60000; tries.n = 0; } pinTries.set(who, tries); }
        return ws.send(JSON.stringify({ t: 'auth', ok: false }));
      }
      pinTries.delete(who);
      role = 'control'; ws.local = local; controls.add(ws);
      ws.send(JSON.stringify({ t: 'auth', ok: true, token: tokenFor(pin), local, build: BUILD }));
      broadcastState();
      return;
    }
    if (m.t === 'projError' && role === 'projection' && !ws.isPreview) { proj.mediaError = String(m.error || '').slice(0, 200); broadcastState(); return; }
    if (m.t === 'measured' && role === 'overlay') { measures.get(m.id)?.(m.data); return; }
    if (m.t === 'momentDone' && role === 'overlay') {
      const obsOverlays = [...overlays].some((o) => o.isObs);
      if ((!obsOverlays || ws.isObs) && live.mode === 'moment' && m.modeKey === live.modeKey) endMoment();
      return;
    }
    if (m.t === 'outroDone' && role === 'overlay') {
      // Si OBS tiene el overlay abierto, manda él; si no, cualquier vista previa
      const obsOverlays = [...overlays].some((o) => o.isObs);
      if (!obsOverlays || ws.isObs) onOutroDone(m.modeKey);
      return;
    }
    if (m.t === 'cmd' && role === 'control') {
      const fn = commands[m.cmd];
      try {
        if (!fn) throw new Error('Comando desconocido: ' + m.cmd);
        const data = await fn(m.args || {}, { local: !viaProxy(req) });
        ws.send(JSON.stringify({ t: 'reply', id: m.id, ok: true, data }));
      } catch (e) {
        ws.send(JSON.stringify({ t: 'reply', id: m.id, ok: false, error: friendlyError(e) }));
      }
      broadcastState();
    }
  });
  ws.on('close', () => { controls.delete(ws); overlays.delete(ws); if (projectors.delete(ws)) broadcastState(); });
});

server.listen(PORT, '0.0.0.0', async () => {
  let tunTimer = null;
  initTunnel(path.dirname(MEDIA_DIR), () => { clearTimeout(tunTimer); tunTimer = setTimeout(broadcastState, 300); });
  setProjectorCounter(() => [...projectors].filter((p) => !p.isPreview && p.readyState === 1).length);
  const mediaExists = (ref) => !ref || !String(ref).startsWith('/media/') || fs.existsSync(path.join(MEDIA_DIR, decodeURIComponent(path.basename(ref))));
  const pruned = pruneProjectorMedia({ exists: mediaExists, temp: true });
  if (pruned) console.log(`[EKKO] Lista del proyector: se quitaron ${pruned} foto(s) o video(s) que ya no estaban.`);
  listScreens().then(() => setTimeout(() => {
    const st = projectionData().settings;
    if (st.autoOpen && st.screen && !projectorOpen()) openWindow(PORT, st.screen, st.windowed).catch(() => {});
  }, 6000));
  watchScreens(PORT);
  startUpdateChecks(broadcastState);
  const info = await serverInfo();
  console.log('\n  ███████ ██   ██ ██   ██  ██████ \n  ██      ██  ██  ██  ██  ██    ██\n  █████   █████   █████   ██    ██\n  ██      ██  ██  ██  ██  ██    ██\n  ███████ ██   ██ ██   ██  ██████ \n');
  console.log(`  Panel en este PC:   http://localhost:${PORT}`);
  for (const u of info.urls) console.log(`  Desde el celular:   ${u}`);
  console.log(`  PIN de acceso:      ${cfg().security.pin}`);
  console.log(`  Gráficos (OBS):     ${OVERLAY_URL}\n`);
});
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`[EKKO] El puerto ${PORT} está en uso. ¿EKKO ya está abierto?`);
  else console.error(e);
  process.exit(1);
});
