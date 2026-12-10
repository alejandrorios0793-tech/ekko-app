// EKKO · Proyección: segunda salida visual (videoproyector / TV de la iglesia), independiente de la transmisión.
// No usa OBS: abre una ventana de Edge/Chrome a pantalla completa en el monitor elegido con /projection.html
// y le envía las diapositivas por WebSocket. Nada de aquí toca escenas, gráficos ni claves de transmisión.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { DATA_DIR, uid } from './store.js';

const FILE = path.join(DATA_DIR, 'projection.json');
const PROFILE_DIR = path.join(DATA_DIR, 'projector-browser');

// ---------------------------------------------------------------- datos y plantillas predeterminadas
const T = (id, name, kind, extra) => ({
  id, name, kind,
  bg: { type: 'color', color: '#05060a', color2: '#10204a', image: '', video: '', dim: 0.45 },
  font: 'Montserrat', titleFont: 'Fraunces', size: 64, align: 'center', valign: 'center', color: '#ffffff', refColor: '#9cc2ff',
  margin: 6, shadow: true, outline: false, uppercase: false, transition: 'fade', ...extra,
});
export function defaultTemplates() {
  return [
    T('t-song', 'Alabanzas', 'song', { bg: { type: 'gradient', color: '#0b1230', color2: '#04050a', image: '', video: '', dim: 0.45 }, size: 68 }),
    T('t-verse', 'Versículos', 'verse', { bg: { type: 'gradient', color: '#14100a', color2: '#030304', image: '', video: '', dim: 0.5 }, font: 'Fraunces', size: 58, refColor: '#e8c37a' }),
    T('t-sermon', 'Predicación', 'text', { bg: { type: 'color', color: '#070a14', color2: '#000000', image: '', video: '', dim: 0.5 }, size: 60, align: 'left', valign: 'center' }),
    T('t-announcement', 'Anuncios', 'announcement', { bg: { type: 'gradient', color: '#102a5c', color2: '#05070d', image: '', video: '', dim: 0.5 }, size: 52, align: 'left' }),
    T('t-countdown', 'Cuenta regresiva', 'countdown', { bg: { type: 'gradient', color: '#0a1438', color2: '#020308', image: '', video: '', dim: 0.5 }, size: 150 }),
    T('t-waiting', 'Pantalla de espera', 'waiting', { bg: { type: 'gradient', color: '#0b1230', color2: '#020308', image: '', video: '', dim: 0.5 }, size: 72 }),
  ];
}
const DEFAULTS = () => ({
  version: 1,
  songs: [],
  templates: defaultTemplates(),
  lists: [{ id: 'l-default', name: 'Culto', items: [] }],
  activeList: 'l-default',
  settings: { linesPerSlide: 4, screen: null, windowed: false, autoOpen: false,
    // fondo base: lo que se ve cuando no hay nada proyectado (en vez de negro)
    base: { type: 'animated', color: '#0b1230', color2: '#020308', image: '', images: [], interval: 8, logo: true, dim: 0.35 } },
  last: null, // última diapositiva mostrada (para recuperar)
});

let data;
try {
  data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  const d = DEFAULTS();
  for (const k of Object.keys(d)) if (!(k in data)) data[k] = d[k];
  if (!data.settings.base) data.settings.base = d.settings.base; // migración: fondo base nuevo
  for (const t of d.templates) if (!data.templates.some((x) => x.id === t.id)) data.templates.push(t); // plantillas nuevas en versiones nuevas
} catch { data = DEFAULTS(); }
let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.writeFileSync(FILE + '.tmp', JSON.stringify(data, null, 2));
    fs.renameSync(FILE + '.tmp', FILE);
  }, 200);
}
save();

// ---------------------------------------------------------------- diapositivas
// Divide un texto en diapositivas: una línea en blanco siempre separa; si un bloque es largo, se corta cada N líneas.
function splitText(text, per = 4) {
  const blocks = String(text || '').replace(/\r/g, '').split(/\n\s*\n/).map((b) => b.split('\n').map((l) => l.trim()).filter(Boolean)).filter((b) => b.length);
  const out = [];
  for (const b of blocks) for (let i = 0; i < b.length; i += per) out.push(b.slice(i, i + per).join('\n'));
  return out;
}
// Versículo largo sin partes: se corta por frases en diapositivas de ~260 caracteres
function splitLong(text, max = 260) {
  const parts = String(text || '').split(/(?<=[.;:!?])\s+/);
  const out = []; let cur = '';
  for (const p of parts) { if ((cur + ' ' + p).trim().length > max && cur) { out.push(cur.trim()); cur = p; } else cur += ' ' + p; }
  if (cur.trim()) out.push(cur.trim());
  return out.length ? out : [String(text || '')];
}

export function songOrder(song) {
  const ids = (song.order?.length ? song.order : song.sections.map((s) => s.id));
  return ids.map((id) => song.sections.find((s) => s.id === id)).filter(Boolean);
}

// Convierte un elemento de la lista en diapositivas. ctx da acceso a los versículos, avisos y datos de la iglesia (compartidos con EKKO).
export function buildSlides(item, ctx) {
  const per = Number(data.settings.linesPerSlide) || 4;
  switch (item.kind) {
    case 'song': {
      const song = data.songs.find((s) => s.id === item.ref);
      if (!song) return [{ text: 'Canción no encontrada', missing: true }];
      const slides = [];
      for (const sec of songOrder(song)) {
        const chunks = sec.slides?.length ? sec.slides : splitText(sec.text, per);
        chunks.forEach((c) => slides.push({ text: c, label: sec.label, title: song.title }));
      }
      return slides.length ? slides : [{ text: song.title, title: song.title }];
    }
    case 'verse': {
      const v = ctx.verses.find((x) => x.id === item.ref) || item.data;
      if (!v) return [{ text: 'Versículo no encontrado', missing: true }];
      if (v.parts?.length > 1) return v.parts.map((p) => ({ text: p.text, ref: `${v.base}:${p.n}`, version: v.version }));
      return splitLong(v.text).map((t) => ({ text: t, ref: v.ref, version: v.version }));
    }
    case 'announcement': {
      const a = ctx.announcements.find((x) => x.id === item.ref);
      if (!a) return [{ text: 'Aviso no encontrado', missing: true }];
      return [{ title: a.title, text: a.text }];
    }
    case 'image': return [{ media: item.ref, mediaType: 'image', title: item.title }];
    case 'video': return [{ media: item.ref, mediaType: 'video', title: item.title, sound: item.sound !== false, loop: !!item.loop }];
    case 'countdown': return [{ countdown: item.time || '', title: item.title || 'Comenzamos en' }];
    case 'waiting': return [{ title: item.title || ctx.church.name, text: item.text || ctx.church.slogan || '', logo: ctx.church.logo }];
    default: { // text
      const s = splitText(item.text, per);
      return s.length ? s.map((t, i) => ({ text: t, title: i === 0 ? item.title : '' })) : [{ title: item.title || '', text: '' }];
    }
  }
}
const KIND_TEMPLATE = { song: 't-song', verse: 't-verse', text: 't-sermon', announcement: 't-announcement', countdown: 't-countdown', waiting: 't-waiting', image: 't-song', video: 't-song' };
export function templateFor(item) {
  const t = data.templates.find((x) => x.id === item.template) || data.templates.find((x) => x.id === KIND_TEMPLATE[item.kind]) || data.templates.find((x) => x.kind === item.kind) || data.templates[0];
  // fondo propio: el del elemento de la lista, o el de la canción; si no, el de la plantilla
  const bg = item.bg || (item.kind === 'song' ? data.songs.find((s) => s.id === item.ref)?.bg : null);
  return bg ? { ...t, bg } : t;
}

// ---------------------------------------------------------------- estado en vivo de la proyección
// preview = lo que el operador prepara (no se ve); live = lo que está en el proyector.
export const proj = {
  preview: null, // { itemId, slide }
  live: null, // { itemId, slide, key }
  hidden: false, // pantalla negra
  window: { open: false, pid: null, screen: null, windowed: false, error: null, clients: 0 },
  screens: [],
  mediaError: null,
};

const activeList = () => data.lists.find((l) => l.id === data.activeList) || data.lists[0];
const findItem = (id) => activeList()?.items.find((x) => x.id === id) || data.lists.flatMap((l) => l.items).find((x) => x.id === id);

// Lo que recibe la ventana de proyección (y la vista previa de la app)
export function renderPayload(ctx, which = 'live') {
  const sel = which === 'preview' ? proj.preview : proj.live;
  const base = { church: { name: ctx.church.name, logo: ctx.church.logo } };
  if (which === 'live' && proj.hidden) return { ...base, hidden: true, key: 'hidden' };
  const idle = { ...base, empty: true, base: data.settings.base, key: 'empty-' + which + ':' + hash(JSON.stringify(data.settings.base) + (ctx.church.logo || '')) };
  if (!sel) return idle;
  const item = findItem(sel.itemId) || sel.item;
  if (!item) return idle;
  const slides = buildSlides(item, ctx);
  const i = Math.max(0, Math.min(slides.length - 1, sel.slide || 0));
  const template = templateFor(item);
  // la clave cambia si cambia la diapositiva, el texto o la plantilla (así un ajuste de plantilla se ve al instante)
  const key = (sel.key || '') + ':' + item.id + ':' + i + ':' + hash(JSON.stringify(slides[i]) + JSON.stringify(template));
  return { ...base, key, slide: slides[i], index: i, total: slides.length, template, kind: item.kind, itemId: item.id };
}
function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

// Resumen de las diapositivas de un elemento (para elegir cuál preparar desde la app)
export function slidesSummary(itemId, ctx) {
  const item = findItem(itemId);
  if (!item) return [];
  return buildSlides(item, ctx).map((s) => ({ text: (s.text || s.title || '').slice(0, 160), label: s.label || '', ref: s.ref || '', media: s.mediaType || '', countdown: s.countdown !== undefined }));
}

// ---------------------------------------------------------------- monitores (Windows)
export function listScreens() {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve([]);
    const ps = "Add-Type -AssemblyName System.Windows.Forms; $o = @(); $i = 0; foreach ($s in [System.Windows.Forms.Screen]::AllScreens) { $i++; $o += [pscustomobject]@{ id = $s.DeviceName; primary = $s.Primary; x = $s.Bounds.X; y = $s.Bounds.Y; w = $s.Bounds.Width; h = $s.Bounds.Height } }; ConvertTo-Json -Compress @($o)";
    execFile('powershell.exe', ['-NoProfile', '-Command', ps], { timeout: 10000, windowsHide: true }, (err, out) => {
      if (err) return resolve(proj.screens);
      try {
        let list = JSON.parse(out.trim()); if (!Array.isArray(list)) list = [list];
        // nombre fácil: "Pantalla 2 (derecha)"
        list.sort((a, b) => a.x - b.x);
        list.forEach((s, n) => {
          const side = s.primary ? 'principal' : s.x < 0 ? 'izquierda' : s.x > 0 ? 'derecha' : s.y < 0 ? 'arriba' : 'abajo';
          s.label = `Pantalla ${String(s.id).replace(/\D+/g, '') || n + 1} · ${side} · ${s.w}×${s.h}`;
        });
        proj.screens = list;
        resolve(list);
      } catch { resolve(proj.screens); }
    });
  });
}

// ---------------------------------------------------------------- ventana de proyección
function browserPath() {
  const c = [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  ];
  return c.find((p) => fs.existsSync(p)) || null;
}
let child = null;
let onChange = () => {};
export function onProjectionChange(fn) { onChange = fn; }

let liveClients = () => 0;
export const setProjectorCounter = (fn) => { liveClients = fn; };
// ¿hay una ventana de proyección funcionando? (la que abrió EKKO o una que quedó abierta de antes y se reconectó)
export const projectorOpen = () => proj.window.open || liveClients() > 0;
// cierra cualquier ventana de proyección de EKKO, también las que quedaron de un arranque anterior
function killProjectorBrowsers() {
  return new Promise((resolve) => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
    `Get-CimInstance Win32_Process -Filter "Name='msedge.exe' OR Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*projector-browser*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`],
    { windowsHide: true, timeout: 15000 }, () => resolve()));
}

export async function openWindow(port, screenId, windowed = false) {
  const screens = await listScreens();
  const target = screens.find((s) => s.id === screenId) || screens.find((s) => !s.primary) || screens[0];
  if (!target) throw new Error('No se encontró ninguna pantalla.');
  if (!windowed && target.primary && screens.length > 1) throw new Error('Esa es la pantalla del operador. Elige la pantalla del proyector.');
  // evitar ventanas duplicadas: si ya está abierta en esa pantalla no se abre otra
  if (projectorOpen() && proj.window.screen === target.id && !!proj.window.windowed === !!windowed) { proj.window.open = true; return proj.window; }
  await closeWindow();
  const exe = browserPath();
  if (!exe) throw new Error('No encontré Microsoft Edge ni Google Chrome en este computador.');
  fs.mkdirSync(PROFILE_DIR, { recursive: true });
  const url = `http://127.0.0.1:${port}/projection.html`;
  const args = [
    `--user-data-dir=${PROFILE_DIR}`, '--no-first-run', '--no-default-browser-check', '--disable-features=Translate,msEdgeSidebar',
    '--autoplay-policy=no-user-gesture-required', '--disable-session-crashed-bubble', '--hide-crash-restore-bubble', '--overscroll-history-navigation=0',
  ];
  if (windowed) args.push(`--app=${url}`, `--window-position=${target.x + 60},${target.y + 60}`, '--window-size=960,560');
  else args.push(`--app=${url}`, `--window-position=${target.x + 20},${target.y + 20}`, `--window-size=${Math.max(320, target.w - 40)},${Math.max(240, target.h - 40)}`, '--kiosk');
  child = spawn(exe, args, { windowsHide: false, stdio: 'ignore' });
  Object.assign(proj.window, { open: true, pid: child.pid, screen: target.id, windowed, error: null });
  data.settings.screen = target.id; data.settings.windowed = windowed; save();
  const me = child;
  child.on('exit', () => {
    if (child !== me) return;
    child = null;
    proj.window.pid = null;
    // se espera un momento: si la ventana se conecta (o ya estaba conectada) sigue abierta
    setTimeout(() => { if (!child && liveClients() === 0) proj.window.open = false; onChange(); }, 6000);
  });
  child.on('error', (e) => { proj.window.error = 'No se pudo abrir la ventana: ' + e.message; onChange(); });
  onChange();
  return proj.window;
}

export function closeWindow() {
  return new Promise((resolve) => {
    const c = child;
    child = null;
    Object.assign(proj.window, { open: false, pid: null });
    // cierra el navegador de proyección completo (y solo ese: usa su propio perfil), también si quedó de antes
    const done = () => killProjectorBrowsers().then(() => { onChange(); resolve(); });
    if (!c?.pid) return done();
    execFile('taskkill', ['/PID', String(c.pid), '/T', '/F'], { windowsHide: true }, done);
  });
}

// Vigilar monitores mientras la proyección está abierta: si se desconecta el del proyector, se cierra
// para que la ventana no caiga sobre la pantalla del operador. Al volver, se reabre sola.
let wasLost = null;
export function watchScreens(port) {
  setInterval(async () => {
    if (!projectorOpen() && !wasLost) return;
    const list = await listScreens();
    if (proj.window.open && proj.window.screen && !list.some((s) => s.id === proj.window.screen)) {
      wasLost = { screen: proj.window.screen, windowed: proj.window.windowed };
      await closeWindow();
      proj.window.error = 'Se desconectó la pantalla del proyector. Se abrirá sola cuando vuelva.';
      onChange();
    } else if (wasLost && list.some((s) => s.id === wasLost.screen)) {
      const w = wasLost; wasLost = null;
      proj.window.error = null;
      openWindow(port, w.screen, w.windowed).catch(() => {});
    }
  }, 8000);
}

// ---------------------------------------------------------------- comandos (se registran en el servidor principal)
export function projectionCommands({ ctx, port, changed }) {
  const resolveSel = (itemId, slide) => {
    const item = findItem(itemId);
    if (!item) throw new Error('Ese elemento ya no está en la lista.');
    const total = buildSlides(item, ctx()).length;
    return { itemId, slide: Math.max(0, Math.min(total - 1, Number(slide) || 0)), total };
  };
  const goLive = (sel) => {
    proj.live = { itemId: sel.itemId, slide: sel.slide, key: uid() };
    proj.hidden = false;
    data.last = { itemId: sel.itemId, slide: sel.slide };
    save();
    changed();
  };
  return {
    'proj.save': ({ section, value }) => {
      if (!['songs', 'templates', 'lists', 'settings', 'activeList'].includes(section)) throw new Error('Sección inválida');
      data[section] = value;
      save(); changed();
    },
    'proj.screens': () => listScreens().then((l) => { changed(); return l; }),
    'proj.open': ({ screen, windowed }) => openWindow(port, screen, !!windowed).then((w) => { changed(); return w; }),
    'proj.close': () => closeWindow(),
    // preparar (no se ve en el proyector)
    'proj.prepare': ({ itemId, slide }) => { const s = resolveSel(itemId, slide); proj.preview = { itemId, slide: s.slide }; changed(); },
    // mostrar en el proyector lo preparado (o el elemento/diapositiva indicado)
    'proj.show': async ({ itemId, slide } = {}) => {
      const src = itemId ? { itemId, slide } : proj.preview;
      if (!src) throw new Error('Primero elige qué quieres proyectar.');
      goLive(resolveSel(src.itemId, src.slide));
      // si el proyector está cerrado, se abre solo en la pantalla elegida
      if (!projectorOpen()) {
        const screens = proj.screens.length ? proj.screens : await listScreens();
        const target = screens.find((s) => s.id === data.settings.screen && !s.primary) || screens.find((s) => !s.primary);
        if (!target) return { opened: false, reason: 'Solo hay una pantalla. Usa “Ventana de prueba” o conecta el proyector.' };
        await openWindow(port, target.id, false);
        changed();
        return { opened: true };
      }
    },
    // abrir un elemento desde la biblioteca: lo pone en la lista (si no está) y lo prepara para elegir diapositiva
    'proj.openItem': ({ kind, ref, title, data: itemData, extra }) => {
      const list = activeList();
      let it = ref
        ? list.items.find((x) => x.kind === kind && x.ref === ref)
        : list.items.find((x) => x.kind === kind && !x.ref && x.data?.ref === itemData?.ref && x.data?.version === itemData?.version);
      if (!it) { it = { id: uid(), kind, ref: ref || null, title: title || itemData?.ref || '', ...(itemData ? { data: itemData } : {}) }; list.items.push(it); save(); }
      if (extra && Object.entries(extra).some(([k, v]) => it[k] !== v)) { Object.assign(it, extra); save(); }
      proj.preview = { itemId: it.id, slide: 0 };
      changed();
      return it.id;
    },
    // avanzar / retroceder: al terminar un elemento pasa al siguiente de la lista
    'proj.go': ({ dir = 1 }) => {
      const cur = proj.live || proj.preview;
      if (!cur) throw new Error('Primero elige qué quieres proyectar.');
      const list = activeList().items;
      const idx = list.findIndex((x) => x.id === cur.itemId);
      const total = buildSlides(findItem(cur.itemId), ctx()).length;
      let n = { itemId: cur.itemId, slide: (cur.slide || 0) + Number(dir) };
      if (n.slide >= total) {
        if (idx < 0 || idx >= list.length - 1) return { end: true };
        n = { itemId: list[idx + 1].id, slide: 0 };
      } else if (n.slide < 0) {
        if (idx <= 0) return { start: true };
        const prev = list[idx - 1];
        n = { itemId: prev.id, slide: buildSlides(prev, ctx()).length - 1 };
      }
      goLive(resolveSel(n.itemId, n.slide));
      proj.preview = { itemId: proj.live.itemId, slide: proj.live.slide };
      changed();
    },
    'proj.hide': () => { proj.hidden = true; changed(); },
    // recuperar: vuelve a mostrar la última diapositiva (también después de reiniciar EKKO)
    'proj.restore': () => {
      if (proj.live) { proj.hidden = false; return changed(); }
      if (data.last && findItem(data.last.itemId)) return goLive(resolveSel(data.last.itemId, data.last.slide));
      throw new Error('No hay nada que recuperar todavía.');
    },
    'proj.clear': () => { proj.live = null; proj.hidden = false; changed(); },
    // volver al fondo base (sin contenido)
    'proj.base': () => { proj.live = null; proj.hidden = false; changed(); },
    'proj.importSongs': ({ text, filename, category }) => {
      const songs = importSongs(text, filename, category);
      if (!songs.length) throw new Error(`No encontré canciones en “${filename || 'el archivo'}”. Formatos: OpenLyrics/OpenLP (.xml), OpenSong, CCLI SongSelect (.usr o .txt) o texto.`);
      data.songs.push(...songs); save(); changed();
      return songs.length;
    },
  };
}

export const projectionData = () => data;

// Quita de las listas del proyector fotos y videos: los que ya no existen, los de un archivo borrado (url)
// y los que se agregaron solo para mostrarlos un momento desde En vivo (temp). Nunca quita lo que está en pantalla.
export function pruneProjectorMedia({ url = null, exists = () => true, temp = false } = {}) {
  let n = 0;
  for (const l of data.lists) {
    const keep = l.items.filter((it) => {
      if (!['image', 'video'].includes(it.kind)) return true;
      const gone = (url && it.ref === url) || !exists(it.ref) || (temp && it.temp && proj.live?.itemId !== it.id);
      if (gone && proj.live?.itemId === it.id) { if (url || !exists(it.ref)) { proj.live = null; proj.hidden = false; } else return true; }
      if (gone && proj.preview?.itemId === it.id) proj.preview = null;
      return !gone;
    });
    n += l.items.length - keep.length;
    l.items = keep;
  }
  if (n) { save(); onChange(); }
  return n;
}
export const saveProjection = () => save();

// ---------------------------------------------------------------- importar desde otros programas
// Detecta el formato por el contenido: OpenLyrics (OpenLP), OpenSong, CCLI SongSelect (.usr o texto) o texto simple.
const xmlText = (s) => String(s || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const LABELS = { v: 'Estrofa', c: 'Coro', p: 'Pre-coro', b: 'Puente', e: 'Final', i: 'Intro', o: 'Final', t: 'Tag' };
const labelFor = (code) => { const m = String(code).match(/^([a-z]+)\s*(\d*)/i); if (!m) return code; const base = LABELS[m[1][0].toLowerCase()] || m[1]; return base + (m[2] ? ' ' + m[2] : base === 'Estrofa' ? ' 1' : ''); };

function parseOpenLyrics(xml, category) {
  const title = xmlText((xml.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]).trim();
  const author = [...xml.matchAll(/<author[^>]*>([\s\S]*?)<\/author>/gi)].map((m) => xmlText(m[1]).trim()).filter(Boolean).join(', ');
  const sections = [];
  for (const m of xml.matchAll(/<verse\b([^>]*)>([\s\S]*?)<\/verse>/gi)) {
    const name = (m[1].match(/name="([^"]+)"/i) || [])[1] || 'v' + (sections.length + 1);
    const lines = [...m[2].matchAll(/<lines[^>]*>([\s\S]*?)<\/lines>/gi)].map((l) => xmlText(l[1]).split('\n').map((x) => x.trim()).filter(Boolean).join('\n'));
    const text = lines.join('\n\n').trim();
    if (text) sections.push({ id: uid(), code: name.toLowerCase(), label: labelFor(name), text });
  }
  const order = ((xml.match(/<verseOrder>([\s\S]*?)<\/verseOrder>/i) || [])[1] || '').trim().toLowerCase().split(/\s+/).map((c) => sections.find((s) => s.code === c)?.id).filter(Boolean);
  return title && sections.length ? [{ id: uid(), title, author, category, favorite: false, sections: sections.map(({ code, ...s }) => s), order: order.length ? order : sections.map((s) => s.id), source: 'OpenLyrics' }] : [];
}

function parseOpenSong(xml, category) {
  const title = xmlText((xml.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]).trim();
  const author = xmlText((xml.match(/<author>([\s\S]*?)<\/author>/i) || [])[1]).trim();
  const lyrics = xmlText((xml.match(/<lyrics>([\s\S]*?)<\/lyrics>/i) || [])[1]);
  const sections = []; let cur = null;
  for (const raw of lyrics.split('\n')) {
    const h = raw.match(/^\s*\[([^\]]+)\]/);
    if (h) { cur = { id: uid(), code: h[1].trim().toLowerCase(), label: labelFor(h[1].trim()), text: '' }; sections.push(cur); continue; }
    if (/^[.;]/.test(raw)) continue; // acordes (.) y comentarios (;)
    if (!cur) { cur = { id: uid(), code: 'v1', label: 'Estrofa 1', text: '' }; sections.push(cur); }
    const line = raw.replace(/^[ \d]/, '').replace(/[_|]/g, '').trim();
    cur.text += (line || '') + '\n';
  }
  sections.forEach((s) => { s.text = s.text.replace(/\n{3,}/g, '\n\n').trim(); });
  const clean = sections.filter((s) => s.text);
  const order = ((xml.match(/<presentation>([\s\S]*?)<\/presentation>/i) || [])[1] || '').trim().toLowerCase().split(/\s+/).map((c) => clean.find((s) => s.code === c)?.id).filter(Boolean);
  return title && clean.length ? [{ id: uid(), title, author, category, favorite: false, sections: clean.map(({ code, ...s }) => s), order: order.length ? order : clean.map((s) => s.id), source: 'OpenSong' }] : [];
}

// CCLI SongSelect formato .usr: Title=, Author=, Fields=Verse 1/tChorus, Words=línea/nlínea/tlínea...
function parseUsr(txt, category) {
  const get = (k) => ((txt.match(new RegExp('^' + k + '=(.*)$', 'mi')) || [])[1] || '').trim();
  const title = get('Title'), author = get('Author').split('|').map((x) => x.trim()).filter(Boolean).join(', ');
  const fields = get('Fields').split('/t'), words = get('Words').split('/t');
  const sections = fields.map((f, i) => ({ id: uid(), label: ccliLabel(f), text: (words[i] || '').split('/n').map((l) => l.trim()).join('\n').trim() })).filter((s) => s.text);
  const ccli = get('\\[S A') || get('CCLI');
  return title && sections.length ? [{ id: uid(), title, author, category, favorite: false, sections, order: sections.map((s) => s.id), source: 'CCLI SongSelect', ccli }] : [];
}
const ccliLabel = (f) => String(f).replace(/^verse/i, 'Estrofa').replace(/^chorus/i, 'Coro').replace(/^pre-?chorus/i, 'Pre-coro').replace(/^bridge/i, 'Puente').replace(/^ending|^outro/i, 'Final').replace(/^tag/i, 'Tag').trim();

// CCLI SongSelect en texto: título, secciones "Verse 1"/"Chorus"..., y al final las líneas de licencia
function parseCcliText(txt, category) {
  const body = txt.split(/\n\s*CCLI (?:Song|Canción)\s*#?/i)[0];
  const lines = body.replace(/\n+$/, '').split('\n');
  // en SongSelect la línea justo antes de "CCLI Song #" son los autores
  const authorLine = lines.length > 2 ? lines.pop().trim() : '';
  while (lines.length && !lines[0].trim()) lines.shift();
  const title = (lines.shift() || '').trim();
  const sections = []; let cur = null;
  const head = /^(verse|chorus|pre-?chorus|bridge|tag|ending|intro|outro|interlude|estrofa|coro|puente|pre-?coro|final)\s*\d*\s*$/i;
  for (const l of lines) {
    if (head.test(l.trim())) { cur = { id: uid(), label: ccliLabel(l.trim()), text: '' }; sections.push(cur); continue; }
    if (!cur) { if (!l.trim()) continue; cur = { id: uid(), label: 'Estrofa 1', text: '' }; sections.push(cur); }
    cur.text += l.trim() + '\n';
  }
  sections.forEach((s) => { s.text = s.text.replace(/\n{3,}/g, '\n\n').trim(); });
  const clean = sections.filter((s) => s.text);
  const author = authorLine;
  return title && clean.length ? [{ id: uid(), title, author: /©|copyright/i.test(author) ? '' : author, category, favorite: false, sections: clean, order: clean.map((s) => s.id), source: 'CCLI SongSelect' }] : [];
}

export function importSongs(text, filename = '', category = '') {
  const t = String(text || '').replace(/^﻿/, '').replace(/\r/g, '');
  if (/<song\b[^>]*openlyrics/i.test(t) || /<lyrics>[\s\S]*<verse\b/i.test(t)) return parseOpenLyrics(t, category);
  if (/<song>[\s\S]*<lyrics>/i.test(t)) return parseOpenSong(t, category);
  if (/^\s*\[File\][\s\S]*Words=/i.test(t) || /\.usr$/i.test(filename)) return parseUsr(t, category);
  if (/\n\s*CCLI (?:Song|Canción)\s*#/i.test(t)) return parseCcliText(t, category);
  return parseSongFile(t, category);
}

// ---------------------------------------------------------------- importar canciones (texto que el usuario tenga derecho a usar)
// Formato: título en la primera línea; "Autor: ..." opcional; secciones con encabezados como [Coro], [Estrofa 1], "Coro:" ...
// Varias canciones en un archivo se separan con una línea "===".
export function parseSongFile(text, category = '') {
  const out = [];
  for (const chunk of String(text || '').replace(/\r/g, '').split(/\n={3,}\s*\n/)) {
    const lines = chunk.split('\n');
    while (lines.length && !lines[0].trim()) lines.shift();
    if (!lines.length) continue;
    const title = lines.shift().trim().replace(/^t[ií]tulo:\s*/i, '');
    let author = '';
    if (lines[0] && /^autor:/i.test(lines[0].trim())) author = lines.shift().trim().replace(/^autor:\s*/i, '');
    const sections = [];
    let cur = null;
    const head = /^\s*(?:\[(.+?)\]|((?:estrofa|verso|coro|pre-?coro|puente|intro|final|outro|tag|chorus|verse|bridge)\s*\d*)\s*:?)\s*$/i;
    for (const l of lines) {
      const m = l.match(head);
      if (m) { cur = { id: uid(), label: (m[1] || m[2]).trim().replace(/^\w/, (c) => c.toUpperCase()), text: '' }; sections.push(cur); continue; }
      if (!cur) { cur = { id: uid(), label: 'Estrofa 1', text: '' }; sections.push(cur); }
      cur.text += l + '\n';
    }
    sections.forEach((s) => { s.text = s.text.replace(/^\n+|\n+$/g, ''); });
    const clean = sections.filter((s) => s.text.trim());
    if (title && clean.length) out.push({ id: uid(), title, author, category, favorite: false, sections: clean, order: clean.map((s) => s.id) });
  }
  return out;
}
