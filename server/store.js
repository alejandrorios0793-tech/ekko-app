// Persistencia de la configuración de EKKO (data/config.json)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = path.join(ROOT, 'data');
export const MEDIA_DIR = path.join(DATA_DIR, 'media');
export const PUBLIC_DIR = path.join(ROOT, 'public');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');

fs.mkdirSync(MEDIA_DIR, { recursive: true });

// Copia de seguridad pendiente (la deja lista Ajustes → Restaurar): se pone en su lugar antes de leer la
// configuración. Lo que había queda en la carpeta data-antes-de-restaurar, por si acaso.
(function applyPendingRestore() {
  const pending = path.join(DATA_DIR, 'backup-tmp');
  if (!fs.existsSync(path.join(pending, 'config.json'))) return;
  const keep = path.join(ROOT, 'data-antes-de-restaurar');
  fs.rmSync(keep, { recursive: true, force: true });
  fs.mkdirSync(keep, { recursive: true });
  for (const f of fs.readdirSync(DATA_DIR)) {
    if (['backup-tmp', 'bible', 'projector-browser', 'logs'].includes(f)) continue;
    fs.renameSync(path.join(DATA_DIR, f), path.join(keep, f));
  }
  for (const f of fs.readdirSync(pending)) if (f !== 'ekko-backup.json') fs.renameSync(path.join(pending, f), path.join(DATA_DIR, f));
  fs.rmSync(pending, { recursive: true, force: true });
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  console.log('[EKKO] Copia de seguridad restaurada (lo anterior quedó en data-antes-de-restaurar).');
})();

export const uid = () => Math.random().toString(36).slice(2, 10);

export function defaults() {
  return {
    church: { name: 'Mi Iglesia', slogan: 'Bienvenidos a casa', logo: null },
    design: {
      primary: '#0f172a',
      accent: '#f5b301',
      text: '#ffffff',
      font: 'Montserrat',
      titleFont: 'Montserrat',
      // letra de alabanza en la transmisión: diseño propio, distinto al de los demás gráficos
      lyrics: { style: 'same', useDesign: true, primary: '#0b1230', accent: '#4aa8ff', text: '#ffffff', size: 48, autoSize: true, align: 'center', height: 0, showTitle: true },
      style: 'solid', // glass | solid | minimal
      logoVisible: true,
      logoCorner: 'tr',
      logoSize: 130,
      logoOpacity: 0.9,
      socialsCorner: 'bl',
      momentsWhere: 'both', // videos y fotos de En vivo: both (transmisión y proyector) | stream | proj
      socialsMode: 'all', // all (en columna) | row (en fila) | one (de a una) | two (de a dos)
      socialsEach: 5, // segundos que dura cada una (o cada par) cuando rotan
      lowerThirdAlign: 'left', // left | center
      verticalSafe: false,
      transition: 'Fade',
      transitionMs: 400,
    },
    socials: [
      { id: uid(), network: 'facebook', handle: 'MiIglesia', enabled: true },
      { id: uid(), network: 'instagram', handle: '@miiglesia', enabled: true },
      { id: uid(), network: 'youtube', handle: '@MiIglesiaTV', enabled: true },
    ],
    service: { title: 'Título de la prédica', series: '', preacher: 'Nombre del Pastor', preacherRole: 'Pastor', preacherPhoto: '', songs: [] }, // preacherPhoto: foto para la miniatura (mejor PNG sin fondo)
    verses: [
      { id: uid(), ref: 'Juan 3:16', version: 'RV1909', text: 'Porque de tal manera amó Dios al mundo, que ha dado á su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna.' },
    ],
    announcements: [
      { id: uid(), title: 'Ofrendas y donaciones', text: 'Puedes sembrar en esta obra en nuestra web o por transferencia.', icon: 'heart' },
    ],
    intro: {
      startTime: '',
      items: [
        { id: uid(), type: 'logo', duration: 15, title: '', text: 'En breve comenzamos' },
        { id: uid(), type: 'socials', duration: 12, title: 'Síguenos en redes', text: '' },
        { id: uid(), type: 'message', duration: 10, title: '¡Bienvenidos!', text: 'Prepara tu corazón, ya vamos a comenzar' },
      ],
      music: { tracks: [], volume: 0.6, shuffle: false },
    },
    outro: {
      items: [
        { id: uid(), type: 'logo', duration: 15, title: 'Gracias por acompañarnos', text: 'Dios te bendiga. ¡Te esperamos la próxima semana!' },
        { id: uid(), type: 'socials', duration: 12, title: 'Síguenos en redes', text: '' },
      ],
      music: { tracks: [], volume: 0.6, shuffle: false },
    },
    // Momentos: videos o fotos que se muestran con un clic durante el culto (ej. el video de un evento)
    moments: [],
    automations: {
      onlyWhenLive: true,
      socials: { enabled: true, every: 10, duration: 14 },
      preacher: { enabled: true, every: 30, duration: 10 },
      sermon: { enabled: false, every: 20, duration: 10 },
      announcements: { enabled: false, every: 15, duration: 12 },
    },
    cameras: [],
    // Perfiles de imagen: todas las cámaras usan "General" salvo que elijas otro (p. ej. por marca)
    profiles: [{ id: 'general', name: 'General', brightness: 0, contrast: 0, saturation: 0, gamma: 0, temperature: 0, sharpen: 0.2, denoise: 0 }],
    // Nombres fáciles y rol de cada entrada de audio de OBS: { "Mic/Aux": { label, role: mic|music|other, voice } }
    audio: { inputs: {}, syncMs: null }, // syncMs: retraso de la voz (null = no tocar lo que ya tenga OBS)
    recording: { dir: '' },
    setup: { done: false },
    // título y descripción para YouTube/Facebook: {iglesia} {prédica} {predicador} {serie} {fecha} {evento}
    broadcast: { title: '{iglesia} · {prédica} | En vivo', description: 'Acompáñanos en vivo. Predica: {predicador}.\n{fecha}', autoYoutube: true, ytPrivacy: 'public', ytLatency: 'normal', ytThumb: true, ytChat: false }, // ytChat apagado de fábrica: leer comentarios gasta el cupo de YouTube que comparten todas las iglesias
    // Fondo de la intro y el cierre: animated | gradient | solid | image | video
    screen: { type: 'animated', useDesign: true, color1: '#0f172a', color2: '#020617', angle: 160, image: '', video: '', dim: 0.45, blur: 0, motion: true },
    sequence: {
      steps: [
        { id: uid(), name: 'Antes de comenzar', type: 'intro', camera: '', show: [], text: '', minutes: 0 },
        { id: uid(), name: 'Bienvenida', type: 'camera', camera: '', show: ['custom'], text: '¡Bienvenidos!', minutes: 0 },
        { id: uid(), name: 'Alabanza', type: 'camera', camera: '', show: [], text: '', minutes: 0 },
        { id: uid(), name: 'Prédica', type: 'camera', camera: '', show: ['preacher', 'sermon'], text: '', minutes: 0 },
        { id: uid(), name: 'Ofrendas', type: 'camera', camera: '', show: ['announcements'], text: '', minutes: 0 },
        { id: uid(), name: 'Cierre', type: 'outro', camera: '', show: [], text: '', minutes: 0 },
      ],
    },
    obs: { url: 'ws://127.0.0.1:4455', password: '', autoConnect: true },
    // que funcione solo: abrir OBS al iniciar EKKO y volver a abrirlo si se cierra en pleno culto
    system: { openObs: true, recover: true, bibleVersion: 'RV1909', onlineBibles: false }, // bibleVersion: la que sale elegida al buscar; onlineBibles: ver bible.js
    // composiciones multicámara (varias cámaras a la vez sobre un fondo): { id, name, kind, slots: [camId], bg, frame }
    layouts: [],
    // otras personas que pasan al frente (pastora, diácono…): se muestran a mano con el mismo letrero del predicador
    people: [],
    stream: {
      mode: 'multistream', // multistream | direct
      verticalBitrate: 4500,
      destinations: [],
    },
    security: { pin: String(Math.floor(1000 + Math.random() * 9000)) },
  };
}

function deepFill(target, def) {
  for (const [k, v] of Object.entries(def)) {
    if (!(k in target)) target[k] = v;
    else if (v && typeof v === 'object' && !Array.isArray(v) && target[k] && typeof target[k] === 'object') deepFill(target[k], v);
  }
  return target;
}

let config;
try {
  const own = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
  // las iglesias que ya usaban EKKO siguen como estaban: con sus Biblias en línea, la RV1960 y los comentarios encendidos
  own.system ??= {}; own.broadcast ??= {};
  own.system.bibleVersion ||= 'RV1960';
  own.system.onlineBibles ??= true;
  own.broadcast.ytChat ??= true;
  config = deepFill(own, defaults());
} catch {
  config = defaults();
}

let saveTimer;
export function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.writeFileSync(CONFIG_FILE + '.tmp', JSON.stringify(config, null, 2));
    fs.renameSync(CONFIG_FILE + '.tmp', CONFIG_FILE);
  }, 150);
}
save();

export const getConfig = () => config;

const SECTIONS = ['church', 'design', 'socials', 'service', 'verses', 'announcements', 'intro', 'outro', 'automations', 'cameras', 'obs', 'stream', 'security', 'profiles', 'audio', 'recording', 'sequence', 'setup', 'screen', 'moments', 'broadcast', 'system', 'layouts', 'people'];

// ---------------------------------------------------------------- cultos guardados (data/sessions)
export const SESSIONS_DIR = path.join(DATA_DIR, 'sessions');
fs.mkdirSync(SESSIONS_DIR, { recursive: true });
const SESSION_KEYS = ['service', 'verses', 'announcements', 'sequence'];

export function listSessions() {
  return fs.readdirSync(SESSIONS_DIR).filter((f) => f.endsWith('.json')).map((file) => {
    try {
      const s = JSON.parse(fs.readFileSync(path.join(SESSIONS_DIR, file), 'utf8'));
      return { file, name: s.name, savedAt: s.savedAt, title: s.service?.title, preacher: s.service?.preacher, verses: s.verses?.length || 0, startTime: s.startTime || '' };
    } catch { return null; }
  }).filter(Boolean).sort((a, b) => b.savedAt - a.savedAt);
}
export function saveSession(name) {
  const clean = String(name || '').trim() || `Culto ${new Date().toLocaleDateString('es')}`;
  const file = clean.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).toLowerCase() + '.json';
  const data = { name: clean, savedAt: Date.now(), startTime: config.intro.startTime };
  for (const k of SESSION_KEYS) data[k] = config[k];
  fs.writeFileSync(path.join(SESSIONS_DIR, file), JSON.stringify(data, null, 2));
  return file;
}
// guarda un culto que llega ya armado (por ejemplo desde la app del pastor) sin tocar lo que está abierto
export function saveSessionData(name, data) {
  const clean = String(name || '').trim() || `Culto ${new Date().toLocaleDateString('es')}`;
  let base = clean.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).toLowerCase() || 'culto';
  let file = base + '.json', i = 2;
  while (fs.existsSync(path.join(SESSIONS_DIR, file))) file = `${base}-${i++}.json`;
  fs.writeFileSync(path.join(SESSIONS_DIR, file), JSON.stringify({ name: clean, savedAt: Date.now(), ...data }, null, 2));
  return file;
}
export function loadSession(file) {
  const s = JSON.parse(fs.readFileSync(path.join(SESSIONS_DIR, path.basename(file)), 'utf8'));
  for (const k of SESSION_KEYS) if (s[k]) config[k] = s[k];
  if (s.startTime !== undefined) config.intro.startTime = s.startTime;
  save();
  return s.name;
}
export function deleteSession(file) {
  const f = path.join(SESSIONS_DIR, path.basename(file));
  if (fs.existsSync(f)) fs.unlinkSync(f);
}
export function setSection(section, value) {
  if (!SECTIONS.includes(section)) throw new Error('Sección inválida: ' + section);
  if (Array.isArray(value)) value = value.map((x) => (x && typeof x === 'object' && !x.id ? { ...x, id: uid() } : x));
  config[section] = value;
  save();
}
