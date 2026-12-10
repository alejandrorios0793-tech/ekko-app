// EKKO · panel de control (web + Android PWA)
import { NETWORKS, ICONS } from './shared/icons.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s = '') => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));
const uid = () => Math.random().toString(36).slice(2, 10);
const ls = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('ekko.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('ekko.' + k, JSON.stringify(v)); } catch {} } };

const sv = (p, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${p}</svg>`;
const I = {
  mark: sv('<path d="M7 3.5h10a1 1 0 0 1 1 1V21l-6-4-6 4V4.5a1 1 0 0 1 1-1z"/><path d="M12 7.5v5M9.5 10h5"/>'),
  live: sv('<circle cx="12" cy="12" r="3"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>'),
  service: sv('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5M12 7v6M9 10h6"/>'),
  intro: sv('<rect x="3" y="4" width="18" height="14" rx="2.5"/><path d="M10 8.5v5l4-2.5z" fill="currentColor"/><path d="M7 21h10"/>'),
  design: sv('<path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10.5" cy="7" r="1.2" fill="currentColor"/><circle cx="15" cy="7.5" r="1.2" fill="currentColor"/>'),
  cams: sv('<path d="M15 10l5-3v10l-5-3z"/><rect x="3" y="6" width="12" height="12" rx="2.5"/>'),
  stream: sv('<path d="M4 12a8 8 0 0 1 16 0"/><path d="M8 12a4 4 0 0 1 8 0"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><path d="M12 14v7M8.5 21h7"/>'),
  settings: sv('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  play: sv('<path d="M7 4.5v15l13-7.5z" fill="currentColor"/>'),
  stop: sv('<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>'),
  screen: sv('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>'),
  flag: sv('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
  user: sv('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  title: sv('<path d="M4 6h16M4 12h10M4 18h7"/>'),
  share: sv('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>'),
  photo: sv('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  image: sv('<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>'),
  eyeoff: sv('<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.4 5.3A9.8 9.8 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-3 3.7M6.3 6.3C3.9 8 2.5 12 2.5 12S6 19 12 19c1.6 0 3-.4 4.3-1"/>'),
  plus: sv('<path d="M12 5v14M5 12h14"/>'),
  trash: sv('<path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/>'),
  up: sv('<path d="M12 19V5M5 12l7-7 7 7"/>'),
  down: sv('<path d="M12 5v14M5 12l7 7 7-7"/>'),
  search: sv('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
  refresh: sv('<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4"/>'),
  upload: sv('<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>'),
  copy: sv('<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M16 8V5.5A2.5 2.5 0 0 0 13.5 3h-8A2.5 2.5 0 0 0 3 5.5v8A2.5 2.5 0 0 0 5.5 16H8"/>'),
  split: sv('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M12 5v14"/>'),
  wand: sv('<path d="M15 4V2M15 10V8M11 6h2M17 6h2M4 20l11-11M19 13v2M18 14h2"/>'),
  rec: sv('<circle cx="12" cy="12" r="6" fill="currentColor"/>'),
  eye: sv('<path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="3"/>'),
  link: sv('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  mic: sv('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
  mute: sv('<path d="M15 9.3V6a3 3 0 0 0-5.7-1.3M9 9v2a3 3 0 0 0 5 2.2M5 11a7 7 0 0 0 11.5 5.4M19 11a7 7 0 0 1-.6 2.8M12 18v3M3 3l18 18"/>'),
  audio: sv('<path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/>'),
  check: sv('<path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>'),
  folder: sv('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  sun: sv('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  list: sv('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>'),
  save: sv('<path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8V3M7 21v-7h10v7"/>'),
  review: sv('<path d="M3 12h4l3-8 4 16 3-8h4"/>'),
};

const VIEWS = [
  { id: 'live', label: 'En vivo', icon: I.live },
  { id: 'service', label: 'Culto', icon: I.service },
  { id: 'intro', label: 'Intro y final', icon: I.intro },
  { id: 'design', label: 'Diseño y redes', icon: I.design },
  { id: 'cameras', label: 'Cámaras', icon: I.cams },
  { id: 'audio', label: 'Audio', icon: I.audio },
  { id: 'stream', label: 'Transmisión', icon: I.stream },
  { id: 'projection', label: 'Proyección', icon: I.screen },
  { id: 'gallery', label: 'Galería', icon: I.image },
  { id: 'review', label: 'Revisión', icon: I.review },
  { id: 'settings', label: 'Ajustes', icon: I.settings },
];

// ================================================================== estado y conexión
let ws = null, S = null, draft = null, view = ls.get('view', 'live');
if (!VIEWS.some((v) => v.id === view)) view = 'live';
const dirty = new Set();
const pending = new Map();
const thumbs = {};
let obsSources = null, obsDevices = null;

function connect(pin) {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', role: 'control', pin, token: ls.get('token') }));
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'auth' && m.ok && m.build) { if (window.__build && window.__build !== m.build && !document.querySelector('#wizard')) return location.reload(); window.__build = m.build; }
    if (m.t === 'auth') {
      if (!m.ok) { showLogin(m.locked ? `Demasiados intentos. Espera ${m.locked} minuto(s) y vuelve a intentarlo.` : pin ? 'PIN incorrecto' : ''); return; }
      ls.set('token', m.token); window.__local = !!m.local;
      $('#login').classList.add('hidden');
      $('#app').classList.remove('hidden');
    } else if (m.t === 'state') onState(m);
    else if (m.t === 'levels') onLevels(m.lv);
    else if (m.t === 'reply') {
      const p = pending.get(m.id);
      if (p) { pending.delete(m.id); m.ok ? p.res(m.data) : p.rej(new Error(m.error)); }
    }
  };
  ws.onclose = () => {
    for (const p of pending.values()) p.rej(new Error('Se perdió la conexión. Revisa que EKKO siga abierto en el computador.'));
    pending.clear();
    if (S) { S._offline = true; renderStatus(); }
    setTimeout(() => connect(), 2000);
  };
}

function showLogin(err = '') {
  $('#app').classList.add('hidden');
  $('#login').classList.remove('hidden');
  $('#login-error').textContent = err;
  $('#pin').value = '';
  setTimeout(() => $('#pin').focus(), 50);
}
$('#login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  ls.set('token', null);
  try { ws.onclose = null; ws.close(); } catch {}
  connect($('#pin').value.trim());
  ws.onclose = () => setTimeout(() => connect(), 2000);
});

function send(cmd, args = {}) {
  return new Promise((res, rej) => {
    if (!ws || ws.readyState !== 1) return rej(new Error('Se perdió la conexión. Revisa que EKKO siga abierto en el computador.'));
    const id = uid();
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ t: 'cmd', id, cmd, args }));
    setTimeout(() => { if (pending.has(id)) { pending.delete(id); rej(new Error('OBS tardó en responder. Intenta de nuevo; si sigue, reinicia OBS.')); } }, 30000);
  });
}
async function run(cmd, args, okMsg) {
  try { const r = await send(cmd, args); if (okMsg) toast(okMsg, 'ok'); return r; }
  catch (e) { toast(e.message, 'err'); throw e; }
}

function onState(m) {
  const first = !S;
  S = m;
  if (!S.meta.versions.includes(bible.version)) bible.version = S.meta.bibleVersion;
  const next = clone(m.config);
  if (draft) for (const sec of dirty) next[sec] = draft[sec];
  draft = next;
  if (first) { renderNav(); if (!draft.setup?.done) setTimeout(() => openWizard(0)); setTimeout(offerImport, 400); }
  renderStatus();
  renderView();
}

const saveTimers = {};
function save(section, delay = 450) {
  dirty.add(section);
  clearTimeout(saveTimers[section]);
  saveTimers[section] = setTimeout(async () => {
    try { await send('config.save', { section, value: draft[section] }); } catch (e) { toast('No se guardó: ' + e.message, 'err'); }
    dirty.delete(section);
  }, delay);
}

// ================================================================== UI base
function toast(msg, kind = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), kind === 'err' ? 6000 : 2600);
}

function modal(html, onMount) {
  const root = $('#modal-root');
  if (!root.firstChild) history.pushState({ ekko: 'modal' }, '');
  root.innerHTML = `<div class="modal-back"><div class="modal">${html}</div></div>`;
  const close = () => {
    root.innerHTML = '';
    // cerrada con su botón: se quita su entrada del historial para que el próximo "atrás" no se pierda
    if (history.state?.ekko === 'modal') { skipPop = true; history.back(); }
  };
  root.firstChild.addEventListener('click', (e) => { if (e.target === root.firstChild || e.target.closest('[data-close]')) close(); });
  onMount?.(root.firstChild, close);
  return close;
}
function confirmBox(title, text, okLabel = 'Confirmar', danger = true) {
  return new Promise((resolve) => {
    modal(`<h3>${esc(title)}</h3><p>${esc(text)}</p><div class="row end" style="margin-top:18px"><button class="btn ghost" data-close>Cancelar</button><button class="btn ${danger ? 'live' : 'primary'}" id="ok">${esc(okLabel)}</button></div>`,
      (el, close) => { el.querySelector('#ok').onclick = () => { close(); resolve(true); }; el.addEventListener('click', (e) => { if (e.target.closest('[data-close]') || e.target === el) resolve(false); }); });
  });
}

function renderNav() {
  const html = VIEWS.map((v) => `<button class="nav-item ${v.id === view ? 'active' : ''}" data-view="${v.id}">${v.icon}<span>${v.label}</span></button>`).join('')
    + `<button class="nav-item nav-simple" data-act="mode" data-mode="simple">${I.play}<span>Modo sencillo</span></button>`;
  $('#nav').innerHTML = html;
  $('#tabbar').innerHTML = html;
  $('#view-title').textContent = isSimple() ? '' : VIEWS.find((v) => v.id === view).label;
  document.body.classList.toggle('simple-mode', isSimple());
}
function applyView(v) {
  view = v; ls.set('view', view);
  lastViewHtml = '';
  renderNav(); renderView(true);
  $('#view').scrollTop = 0;
  if (view === 'cameras') { loadSources(); loadFocus(); }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-view]');
  if (!b) return;
  if (b.dataset.view === view) return;
  applyView(b.dataset.view);
  history.pushState({ ekko: 'view', view, mode: ls.get('mode', 'simple') }, '');
});

// ---------------------------------------------------------------- abierto desde la app EKKO Pastor
// La app abre EKKO dentro de ella con ?app=pastor: arriba sale un botón para volver a sus cultos y prédicas.
try { if (/[?&]app=pastor/.test(location.search)) sessionStorage.setItem('ekko-pastor', '1'); } catch {}
if ((() => { try { return sessionStorage.getItem('ekko-pastor'); } catch { return null; } })()) {
  const b = document.createElement('a');
  b.className = 'btn ghost sm back-pastor'; b.href = 'https://localhost/'; b.textContent = '‹ Mis cultos';
  document.querySelector('.topbar')?.prepend(b);
}

// ---------------------------------------------------------------- botón "atrás" del celular
// Atrás cierra la ventana que esté abierta; si no hay ninguna, vuelve a la pantalla anterior (como cualquier app).
history.replaceState({ ekko: 'view', view, mode: ls.get('mode', 'simple') }, '');
let skipPop = false;
window.addEventListener('popstate', (e) => {
  if (skipPop) { skipPop = false; return; }
  const st = e.state || {};
  if ($('#modal-root').firstChild) { $('#modal-root').innerHTML = ''; return; } // se cerró la ventana
  if (st.ekko === 'modal') { history.back(); return; } // entrada de una ventana que ya se cerró con su botón
  if (st.ekko === 'view') {
    if (st.mode && st.mode !== ls.get('mode', 'simple')) { ls.set('mode', st.mode); renderNav(); }
    if (st.view && st.view !== view) applyView(st.view); else { lastViewHtml = ''; renderView(true); }
  }
});

function renderStatus() {
  if (!S) return;
  const o = S.obs, chips = [];
  if (S._offline) chips.push(`<span class="pill err"><span class="dot"></span>Sin conexión con EKKO</span>`);
  if (o.streaming) chips.push(`<span class="pill live"><span class="dot"></span>EN VIVO ${o.streamTime || ''}</span>`);
  else if (S.ms.publishing) chips.push(`<span class="pill live"><span class="dot"></span>EN VIVO</span>`);
  if (o.recording) chips.push(`<span class="pill rec"><span class="dot" style="background:var(--live)"></span>REC ${o.recordTime || ''}</span>`);
  chips.push(o.connected ? `<span class="pill ok"><span class="dot"></span>OBS</span>` : `<span class="pill err" title="${esc(o.error || '')}"><span class="dot"></span>OBS desconectado</span>`);
  if (o.connected && o.stats && innerWidth > 600) chips.push(`<span class="pill">CPU ${o.stats.cpu}% · ${o.stats.fps} fps</span>`);
  $('#status').innerHTML = chips.join('');
  $('#side-foot').innerHTML = `${o.version ? esc(o.version) + '<br>' : ''}EKKO ${esc(S.meta?.appVersion || '')}<br><a class="panca" href="https://panca.studio" target="_blank" rel="noopener">Hecho por PANCA STUDIO</a>`;
  fillDynamic();
}

// Indicadores que cambian cada segundo: se actualizan en su sitio, sin redibujar la vista
function fillDynamic() {
  if (!S) return;
  const set = (id, html) => { const e = document.getElementById(id); if (e && e.innerHTML !== html) e.innerHTML = html; };
  set('live-stats', statsHtml());
  set('dest-mini', destMiniHtml());
  set('health', healthHtml());
  set('badge-time', S.obs.streamTime || '');
  set('rec-time', S.obs.recordTime || '');
}

let lastViewHtml = '';
function renderView(force = false) {
  if (!S || !draft) return;
  const root = $('#view');
  const ae = document.activeElement;
  if (!force && ae && root.contains(ae) && ae.matches('input:not([type=checkbox]), textarea, select')) return; // no interrumpir mientras escribe
  document.body.classList.toggle('simple-mode', isSimple());
  document.body.classList.toggle('view-live', isSimple() || view === 'live');
  const html = Views[isSimple() ? 'simple' : view]();
  if (html === lastViewHtml && !force) { afterRender(); return; }
  lastViewHtml = html;
  const scrolls = [...root.querySelectorAll('[id]')].filter((e) => e.scrollTop).map((e) => [e.id, e.scrollTop]);
  root.innerHTML = html;
  for (const [id, top] of scrolls) { const e = document.getElementById(id); if (e) e.scrollTop = top; }
  afterRender();
}

function afterRender() {
  collectMeters();
  fillDynamic();
  const m = $('#monitor-img');
  if (m && thumbs.__program) { m.src = thumbs.__program; m.classList.remove('hidden'); $('#monitor-ph')?.classList.add('hidden'); }
  document.querySelectorAll('[data-thumb]').forEach((img) => { const t = thumbs[img.dataset.thumb]; if (t) { img.src = t; img.classList.remove('hidden'); img.parentElement.querySelector('.ph')?.classList.add('hidden'); } });
}

// ================================================================== helpers de formulario
const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
function setPath(obj, path, val) {
  const ks = path.split('.'); let o = obj;
  for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]];
  o[ks[ks.length - 1]] = val;
}
const val = (p) => esc(getPath(draft, p) ?? '');
const input = (p, label, attrs = '', hint = '') => `<label class="field"><span>${label}</span><input data-bind="${p}" value="${val(p)}" ${attrs}>${hint ? `<small>${hint}</small>` : ''}</label>`;
const textarea = (p, label, attrs = '') => `<label class="field"><span>${label}</span><textarea data-bind="${p}" ${attrs}>${val(p)}</textarea></label>`;
const select = (p, label, opts, attrs = '') => `<label class="field">${label ? `<span>${label}</span>` : ''}<select data-bind="${p}" ${attrs}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(getPath(draft, p)) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
const toggle = (p, label) => `<label class="switch"><input type="checkbox" data-bind="${p}" ${getPath(draft, p) ? 'checked' : ''}>${label}</label>`;
const range = (p, label, min, max, step, fmt = (v) => v) => `<label class="field"><span>${label} · <b data-out="${p}">${fmt(getPath(draft, p) ?? 0)}</b></span><input type="range" data-bind="${p}" data-type="number" min="${min}" max="${max}" step="${step}" value="${getPath(draft, p) ?? 0}" data-fmt="${esc(fmt.name || '')}"></label>`;
const seg = (p, opts) => `<div class="seg">${opts.map(([v, l]) => `<button type="button" data-act="seg" data-path="${p}" data-val="${esc(v)}" class="${String(getPath(draft, p)) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
const corner = (p) => `<div class="corner-pick">${['tl', 'tr', 'bl', 'br'].map((c) => `<button type="button" data-act="seg" data-path="${p}" data-val="${c}" class="${getPath(draft, p) === c ? 'on' : ''}" title="${{ tl: 'Arriba izquierda', tr: 'Arriba derecha', bl: 'Abajo izquierda', br: 'Abajo derecha' }[c]}"></button>`).join('')}</div>`;
const netChip = (n) => { const net = NETWORKS[n] || NETWORKS.web; return `<span class="net-chip" style="background:${net.color}">${net.icon}</span>`; };
const FMT = { deg: (v) => Math.round(v) + '°', temp: (v) => (v < -0.02 ? 'más frío ' : v > 0.02 ? 'más cálido ' : 'neutro ') + (v ? `(${v > 0 ? '+' : ''}${Math.round(v * 100)})` : ''), sgn: (v) => (v > 0 ? '+' : '') + Math.round(v * 100), pct: (v) => Math.round(v * 100) + '%', px: (v) => v + 'px', x: (v) => Number(v).toFixed(2) + 'x', ms: (v) => v + ' ms', pos: (v) => (v < 0.34 ? 'izquierda' : v > 0.66 ? 'derecha' : 'centro') + ` (${Math.round(v * 100)}%)` };

function cropFrom(v = {}) {
  const z = Math.max(1, Number(v.zoom) || 1), w = 1 / z;
  const left = (v.x ?? 0.5) * (1 - w), top = (v.y ?? 0.5) * (1 - w);
  return { left, right: Math.max(0, 1 - w - left), top, bottom: Math.max(0, 1 - w - top) };
}

function onBind(el) {
  const p = el.dataset.bind;
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (el.dataset.type === 'number' || el.type === 'number') v = v === '' ? 0 : Number(v);
  setPath(draft, p, v);
  const out = document.querySelector(`[data-out="${CSS.escape(p)}"]`);
  if (out) out.textContent = (FMT[el.dataset.fmt] || ((x) => x))(v);
  const m = p.match(/^cameras\.(\d+)\.view\./);
  if (m) {
    const cam = draft.cameras[+m[1]];
    cam.crop = cropFrom(cam.view);
    updateCropBox(+m[1]);
  }
  save(p.split('.')[0], el.type === 'range' ? 300 : 450);
  if (p.startsWith('profiles.') || /^cameras\.\d+\.profileId$/.test(p)) scheduleLooks();
}
$('#view').addEventListener('input', (e) => { if (e.target.dataset.bind && e.target.type !== 'checkbox' && e.target.tagName !== 'SELECT') onBind(e.target); });
$('#view').addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.bind && (t.type === 'checkbox' || t.tagName === 'SELECT' || t.type === 'color')) { onBind(t); if (t.dataset.rerender !== undefined) { lastViewHtml = ''; setTimeout(() => renderView(true)); } }
  if (t.dataset.upload) uploadFile(t);
});
$('#view').addEventListener('focusout', () => setTimeout(() => { if (!$('#view').contains(document.activeElement)) renderView(); }, 50));

async function uploadMedia(file) {
  const fd = new FormData();
  fd.append('file', file);
  toast(`Subiendo ${file.name}…`);
  const r = await fetch('/api/upload', { method: 'POST', body: fd, headers: { 'x-ekko-token': ls.get('token') || '' } });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || 'Error al subir');
  return j; // { url, name }
}
// Botón "Subir" dentro de una ventana: <input type="file" data-upload-into="selector del <select>">.
// Lo subido queda elegido en ese selector (y la ventana se entera como si lo hubieran escogido a mano).
document.addEventListener('change', async (e) => {
  const inp = e.target;
  if (!inp.matches?.('input[type=file][data-upload-into]') || !inp.files[0]) return;
  try {
    const j = await uploadMedia(inp.files[0]);
    const scope = inp.closest('.modal') || document;
    const sel = inp.dataset.uploadInto.startsWith('select') ? scope.querySelector(inp.dataset.uploadInto) : null;
    if (sel) {
      sel.add(new Option(j.name, j.url)); sel.value = j.url;
      sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    inp.dispatchEvent(new CustomEvent('ekko-uploaded', { bubbles: true, detail: j }));
    toast('Archivo subido', 'ok');
  } catch (err) { toast(err.message, 'err'); }
  inp.value = '';
});
async function uploadFile(el) {
  const file = el.files[0];
  if (!file) return;
  try {
    const j = await uploadMedia(file);
    const p = el.dataset.upload;
    if (p !== 'library') { setPath(draft, p, j.url); save(p.split('.')[0], 0); }
    afterUpload(p, file, j.url);
    toast('Archivo subido', 'ok');
    lastViewHtml = '';
    renderView(true);
  } catch (e) { toast(e.message, 'err'); }
}

// ================================================================== acciones
const listMove = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; };
function hideSecs() { return ls.get('hide', 12); }

const Actions = {
  seg: (d) => { setPath(draft, d.path, isNaN(d.val) || d.val === '' ? d.val : Number(d.val)); save(d.path.split('.')[0], 0); lastViewHtml = ''; renderView(true); },
  add: (d) => {
    const tpl = {
      verses: { ref: 'Juan 1:1', version: S.meta.bibleVersion, text: '' },
      announcements: { title: 'Nuevo aviso', text: '', icon: 'megaphone' },
      socials: { network: 'whatsapp', handle: '', enabled: true },
      'intro.items': { type: d.type || 'message', title: '', text: '', duration: 10, src: '' },
      people: { name: '', role: '' },
      'outro.items': { type: d.type || 'message', title: '', text: '', duration: 10, src: '' },
    }[d.list];
    getPath(draft, d.list).push({ id: uid(), ...tpl });
    save(d.list.split('.')[0], 0); lastViewHtml = ''; renderView(true);
  },
  del: async (d) => {
    if (d.confirm && !(await confirmBox('¿Eliminar?', d.confirm, 'Eliminar'))) return;
    getPath(draft, d.list).splice(+d.i, 1); save(d.list.split('.')[0], 0); lastViewHtml = ''; renderView(true);
  },
  move: (d) => { listMove(getPath(draft, d.list), +d.i, +d.dir); save(d.list.split('.')[0], 0); lastViewHtml = ''; renderView(true); },
  hide: (d) => { ls.set('hide', +d.val); lastViewHtml = ''; renderView(true); },

  // flujo
  'service-start': async () => {
    if (!S.obs.connected) return toast('Abre el programa OBS en el computador y espera unos segundos.', 'err');
    // lista de comprobación antes de salir en vivo
    const close = modal(`<h3>Revisando antes de salir en vivo…</h3><p>Cámaras, audio, escenas, plataformas y espacio.</p>`);
    let items = [];
    try { items = await runChecklist(); } catch {}
    close();
    checkResult = items;
    const fails = items.filter((x) => x.status === 'fail'), warns = items.filter((x) => x.status === 'warn');
    const n = draft.stream.destinations.filter((d) => d.enabled).length;
    const go = await new Promise((resolve) => modal(`<h3>${fails.length ? 'Hay problemas por resolver' : warns.length ? 'Casi todo listo' : 'Todo listo ✓'}</h3>
      <p>Se mostrará la intro y comenzará a transmitir a ${n} plataforma(s).</p>
      ${[...fails, ...warns].length ? `<div class="checks" style="margin:12px 0">${[...fails, ...warns].map((x) => `<div class="check ${x.status}"><span class="ic">${ST_ICON[x.status]}</span><div><b>${esc(x.label)}</b><small>${esc(x.detail)}</small></div></div>`).join('')}</div>` : ''}
      <div class="row end" style="margin-top:16px"><button class="btn ghost" data-close id="no">Cancelar</button><button class="btn ${fails.length ? 'danger' : 'live'}" id="ok">${fails.length ? 'Salir en vivo de todos modos' : 'Salir en vivo'}</button></div>`,
      (el, c) => { el.querySelector('#ok').onclick = () => { c(); resolve(true); }; el.querySelector('#no').onclick = () => resolve(false); }));
    if (!go) return;
    run('service.start', { record: ls.get('rec', false) }, '¡Estás en vivo!');
  },
  'service-stop': () => endFlow(),
  intro: () => run('service.intro'),
  'go-live': () => run('service.live'),
  outro: () => (S.obs.streaming ? endFlow() : run('service.outro')),
  'end-now': () => run('service.stop', {}, 'Transmisión finalizada'),
  'end-cancel': () => run('service.cancelEnd', {}, 'La transmisión seguirá al terminar el cierre'),
  scene: (d) => run('obs.scene', { scene: d.scene }),
  rec: () => run(S.obs.recording ? 'record.stop' : 'record.start'),
  'rec-pref': (d, el) => ls.set('rec', el.checked),

  // gráficos
  lower: (d) => {
    const L = S.live.lower;
    const same = L && L.kind === d.kind && (!d.id || (d.kind === 'verse' ? L.verseId === d.id : L.title === lowerTitle(d)));
    if (same) return run('gfx.hideLower');
    run('gfx.lower', { kind: d.kind, data: d.id ? { id: d.id } : undefined, seconds: d.kind === 'verse' ? (ls.get('verseHide', 0) || null) : (hideSecs() || null), proj: d.kind === 'verse' && view !== 'design' });
  },
  custom: () => {
    const t = $('#custom-title').value.trim(), s = $('#custom-sub').value.trim();
    if (!t) return toast('Escribe el texto que quieres mostrar.', 'err');
    run('gfx.lower', { kind: 'custom', data: { title: t, subtitle: s }, seconds: hideSecs() || null });
  },
  socials: () => (S.live.socials ? run('gfx.hideSocials') : run('gfx.socials', { seconds: draft.automations.socials.duration })),
  logo: () => run('gfx.logo', { visible: !draft.design.logoVisible }),
  clear: () => run('gfx.clear'),
  'test-mode': (d) => run('gfx.mode', { mode: d.mode }),
  'bible-set': (d, el) => {
    if (d.k === 'version') bible.version = el.value;
    else bible[d.k] = Number(el.value);
    if (d.k === 'book') bible.chapter = 1;
    bible.current = null; ls.set('bible', bible);
    lastViewHtml = ''; renderView(true);
    const l = $('#bible-list'); if (l) l.scrollTop = 0;
  },
  'bible-show': (d) => {
    const L = S.live.lower;
    if (L && L.kind === 'verse' && L.title === bibleRef(+d.v)) return run('gfx.hideLower');
    bibleShow(+d.v);
  },
  'bible-step': (d) => bibleShow((bible.current || 0) + Number(d.d)),
  'bible-save': (d) => {
    const v = bibleCache[bibleKey()].verses.find((x) => x.verse === +d.v);
    draft.verses.push({ id: uid(), ref: bibleRef(+d.v), version: bible.version, text: v.text });
    save('verses', 0); toast(`${bibleRef(+d.v)} guardado en preparados`, 'ok');
  },
  'gfx-hide-lower': () => run('gfx.hideLower'),
  ltab: (d) => { ls.set('liveTab', d.tab); lastViewHtml = ''; renderView(true); },
  'verse-hide': (d) => { ls.set('verseHide', +d.val); lastViewHtml = ''; renderView(true); },

  // biblia
  lookup: async () => {
    const ref = $('#lookup-ref').value.trim();
    if (!ref) return;
    const version = $('#lookup-ver').value;
    ls.set('bibleVer', version);
    try {
      const v = await send('bible.lookup', { ref, version });
      draft.verses.push({ id: uid(), ...v });
      save('verses', 0); $('#lookup-ref').value = '';
      toast(`${v.ref} agregado`, 'ok'); lastViewHtml = ''; renderView(true);
    } catch (e) { toast(e.message, 'err'); }
  },
  icon: (d) => { draft.announcements[+d.i].icon = d.icon; save('announcements', 0); lastViewHtml = ''; renderView(true); },
  theme: (d) => { Object.assign(draft.design, { primary: d.p, accent: d.a, text: '#ffffff' }); save('design', 0); lastViewHtml = ''; renderView(true); },
  'logo-remove': () => { draft.church.logo = null; save('church', 0); lastViewHtml = ''; renderView(true); },
  'media-del': async (d) => {
    const m = (S.media || []).find((x) => x.name === d.name);
    if (!(await confirmBox('Borrar de EKKO', `“${m?.title || d.name}” se borra de EKKO. El archivo original de tu computador no se toca.`, 'Borrar'))) return;
    try {
      const r = await send('media.delete', { name: d.name });
      if (r?.used?.length) {
        if (!(await confirmBox('Se está usando', `Este archivo se usa en: ${r.used.join(', ')}. Si lo borras, ahí quedará vacío.`, 'Borrar igual'))) return;
        await send('media.delete', { name: d.name, force: true });
      }
      toast('Archivo borrado de EKKO', 'ok');
    } catch (e) { toast(e.message, 'err'); }
  },
  'pick-src': (d, el) => { setPath(draft, d.path, el.value); save(d.path.split('.')[0], 0); lastViewHtml = ''; renderView(true); },

  // OBS
  'obs-connect': async () => { save('obs', 0); await new Promise((r) => setTimeout(r, 150)); run('obs.connect', { url: draft.obs.url, password: draft.obs.password }, 'OBS conectado'); },
  'obs-disconnect': () => run('obs.disconnect'),
  sync: async () => {
    try {
      const log = await send('obs.sync');
      modal(`<h3>Escenas listas en OBS</h3><p>EKKO creó o actualizó estas escenas:</p><div class="log">${log.map(esc).join('\n')}</div><div class="row end" style="margin-top:16px"><button class="btn primary" data-close>Listo</button></div>`);
      camsDirty = false; lastViewHtml = ''; renderView(true);
    } catch (e) { toast(e.message, 'err'); }
  },
  'load-sources': () => loadSources(true),
  'cam-add': () => {
    const src = obsSources?.[0]?.name || '';
    draft.cameras.push({ id: uid(), name: `Cámara ${draft.cameras.length + 1}`, source: src, view: { zoom: 1, x: 0.5, y: 0.5 }, crop: cropFrom({ zoom: 1 }), profileId: draft.profiles[0]?.id });
    camsDirty = true; save('cameras', 0); lastViewHtml = ''; renderView(true);
  },
  'cam-split': (d) => {
    const base = draft.cameras[+d.i];
    const mk = (name, x) => ({ id: uid(), name, source: base.source, view: { zoom: 2, x, y: 0.5 }, crop: cropFrom({ zoom: 2, x, y: 0.5 }), profileId: base.profileId || draft.profiles[0]?.id });
    draft.cameras.splice(+d.i + 1, 0, mk(`${base.name} · Izquierda`, 0), mk(`${base.name} · Derecha`, 1));
    camsDirty = true; save('cameras', 0); lastViewHtml = ''; renderView(true);
    toast('Se crearon 2 cámaras recortadas (zoom 2x). Ajusta y pulsa "Aplicar en OBS".', 'ok');
  },
  'cam-dup': (d) => {
    const c = clone(draft.cameras[+d.i]); c.id = uid(); c.name += ' (copia)';
    draft.cameras.splice(+d.i + 1, 0, c); camsDirty = true; save('cameras', 0); lastViewHtml = ''; renderView(true);
  },
  'cam-preset': (d) => {
    const cam = draft.cameras[+d.i];
    cam.view = { zoom: +d.z, x: +d.x, y: +d.y }; cam.crop = cropFrom(cam.view);
    camsDirty = true; save('cameras', 0); lastViewHtml = ''; renderView(true);
  },
  'cam-del': async (d) => {
    if (!(await confirmBox('Eliminar cámara', `Se quitará "${draft.cameras[+d.i].name}" (la fuente de OBS no se borra).`, 'Eliminar'))) return;
    draft.cameras.splice(+d.i, 1); camsDirty = true; save('cameras', 0); lastViewHtml = ''; renderView(true);
  },
  'cam-shot': (d) => shotSource(d.source, true),
  'new-device': async () => {
    try {
      obsDevices = await send('obs.devices');
      if (!obsDevices.length) return toast('OBS no encontró cámaras conectadas', 'err');
      modal(`<h3>Agregar cámara conectada</h3><p>Elige el dispositivo. EKKO lo agrega a OBS como fuente.</p><div class="list">${obsDevices.map((d, i) => `<button class="btn block" data-dev="${i}">${I.cams}${esc(d.name)}</button>`).join('')}</div><div class="row end" style="margin-top:16px"><button class="btn ghost" data-close>Cancelar</button></div>`,
        (el, close) => el.querySelectorAll('[data-dev]').forEach((b) => (b.onclick = async () => {
          const dev = obsDevices[+b.dataset.dev];
          close();
          try {
            const name = await send('obs.createCamera', { name: dev.name, id: dev.id });
            await loadSources(true);
            draft.cameras.push({ id: uid(), name: dev.name.replace(/\s*\(.*\)$/, '').slice(0, 30), source: name, view: { zoom: 1, x: 0.5, y: 0.5 }, crop: cropFrom({}), profileId: draft.profiles[0]?.id });
            camsDirty = true; save('cameras', 0); lastViewHtml = ''; renderView(true);
            toast('Cámara agregada', 'ok');
          } catch (e) { toast(e.message, 'err'); }
        })));
    } catch (e) { toast(e.message, 'err'); }
  },

  // transmisión
  'dest-add': (d) => {
    const p = S.meta.platforms[d.platform];
    draft.stream.destinations.push({ id: uid(), platform: d.platform, name: p.label, url: p.url, key: '', enabled: true, vertical: !!p.vertical, verticalPosition: 0.5, verticalQuality: '1080' });
    save('stream', 0); lastViewHtml = ''; renderView(true);
  },
  'key-toggle': (d) => { const el = document.getElementById('key-' + d.i); el.type = el.type === 'password' ? 'text' : 'password'; },
  'copy': (d) => { navigator.clipboard?.writeText(d.text).then(() => toast('Copiado', 'ok'), () => {}); },
  'pin-new': () => {
    modal(`<h3>Cambiar PIN</h3><p>Escribe el PIN de tu iglesia (4 a 8 números). Los celulares tendrán que ingresarlo de nuevo.</p>
      <input id="new-pin" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="Nuevo PIN" style="margin-top:14px;font-size:26px;text-align:center;letter-spacing:.4em">
      <div id="pin-err" style="color:var(--err);min-height:20px;margin-top:8px;font-size:13px"></div>
      <div class="row end" style="margin-top:8px"><button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="pin-ok">Guardar</button></div>`,
    (el, close) => {
      const inp = el.querySelector('#new-pin');
      setTimeout(() => inp.focus(), 50);
      const ok = async () => {
        const pin = inp.value.trim();
        if (!/^\d{4,8}$/.test(pin)) { el.querySelector('#pin-err').textContent = 'Usa solo números, de 4 a 8 cifras.'; return; }
        draft.security.pin = pin;
        try { await send('config.save', { section: 'security', value: draft.security }); close(); toast('PIN actualizado', 'ok'); }
        catch (e) { el.querySelector('#pin-err').textContent = e.message; }
      };
      el.querySelector('#pin-ok').onclick = ok;
      inp.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
    });
  },
};
function endFlow(onYes) {
  const items = draft.outro.items || [];
  const videos = items.filter((i) => i.type === 'video' && i.src).length;
  const desc = items.length ? `${items.length} pantalla(s)${videos ? `, ${videos} video(s)` : ''}` : 'logo de la iglesia';
  modal(`<h3>Finalizar transmisión</h3><p>¿Quieres poner el cierre (${esc(desc)}) antes de terminar? Cuando acabe, la transmisión se detiene sola.</p>
    <div class="list" style="margin-top:16px">
      <button class="btn primary block" id="end-yes">${I.flag}Sí, poner el cierre y terminar</button>
      <button class="btn danger block" id="end-no">${I.stop}No, terminar ya</button>
      <button class="btn ghost block" data-close>Cancelar</button>
    </div>`, (el, close) => {
    el.querySelector('#end-yes').onclick = () => { close(); if (onYes) onYes(); else run('service.end', { withOutro: true }, 'Reproduciendo el cierre…'); };
    el.querySelector('#end-no').onclick = () => { close(); run('service.end', { withOutro: false }, 'Transmisión finalizada'); };
  });
}

function lowerTitle(d) {
  if (d.kind === 'verse') return draft.verses.find((v) => v.id === d.id)?.ref;
  if (d.kind === 'announcement') return draft.announcements.find((v) => v.id === d.id)?.title;
  if (d.kind === 'person') return (draft.people || []).find((v) => v.id === d.id)?.name;
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || !$('#app').contains(b) || b.matches('select, input')) return;
  const fn = Actions[b.dataset.act];
  if (fn) { e.preventDefault(); fn(b.dataset, b); }
});
document.addEventListener('change', (e) => {
  const b = e.target.closest('[data-act]');
  if (b && b.tagName !== 'BUTTON' && Actions[b.dataset.act]) Actions[b.dataset.act](b.dataset, b);
});

// Atajos de teclado (computador): 1-9 cámaras, Esc oculta gráficos
document.addEventListener('keydown', (e) => {
  if (!S || e.target.matches('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') Actions.clear();
  if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && ['verse', 'lyric'].includes(S.live.lower?.kind)) { e.preventDefault(); Actions['verse-step']({ dir: e.key === 'ArrowRight' ? 1 : -1 }); }
  const n = Number(e.key);
  if (n >= 1 && n <= 9 && draft.cameras[n - 1]) Actions.scene({ scene: 'EKKO · ' + draft.cameras[n - 1].name });
});

// ================================================================== miniaturas
let shotBusy = false, camShotAt = 0;
setInterval(async () => {
  if (!S?.obs.connected || document.hidden || shotBusy || (view !== 'live' && !isSimple())) return;
  shotBusy = true;
  try {
    thumbs.__program = 'data:image/jpeg;base64,' + (await send('obs.shot', { width: 768 })).split(',').pop();
    afterRender();
    if (Date.now() - camShotAt > 4000) {
      camShotAt = Date.now();
      for (const c of [...draft.cameras, ...(draft.layouts || [])]) {
        const scene = 'EKKO · ' + c.name;
        if (!S.obs.scenes.includes(scene)) continue;
        try { thumbs[scene] = 'data:image/jpeg;base64,' + (await send('obs.shot', { source: scene, width: 320 })).split(',').pop(); } catch {}
      }
      afterRender();
    }
  } catch {}
  shotBusy = false;
}, 250);

async function shotSource(source, notify) {
  if (!source || !S?.obs.connected) return;
  try { thumbs['src:' + source] = 'data:image/jpeg;base64,' + (await send('obs.shot', { source, width: 640 })).split(',').pop(); afterRender(); }
  catch (e) { if (notify) toast(e.message, 'err'); }
}
setInterval(() => {
  if (view !== 'cameras' || document.hidden) return;
  [...new Set(draft?.cameras.map((c) => c.source))].forEach((s) => shotSource(s));
}, 5000);

async function loadSources(force) {
  if (!S?.obs.connected || (obsSources && !force)) return;
  try { obsSources = await send('obs.sources'); lastViewHtml = ''; renderView(true); [...new Set(draft.cameras.map((c) => c.source))].forEach((s) => shotSource(s)); } catch {}
}

function updateCropBox(i) {
  const box = document.getElementById('crop-' + i);
  const c = draft.cameras[i].crop;
  if (box) Object.assign(box.style, { left: c.left * 100 + '%', right: c.right * 100 + '%', top: c.top * 100 + '%', bottom: c.bottom * 100 + '%' });
  camsDirty = true;
  const b = $('#sync-btn'); if (b) b.classList.add('primary');
}
let camsDirty = false;

// ================================================================== vistas
function statsHtml() {
  const s = S.obs.stats;
  if (!S.obs.connected || !s) return '';
  const drop = s.netTotal ? ((s.netDropped / Math.max(1, s.netTotal)) * 100).toFixed(1) : '0.0';
  return `<div><b>${s.cpu}%</b><span>CPU</span></div><div><b>${s.fps}</b><span>FPS</span></div><div><b style="color:${drop > 1 ? 'var(--err)' : 'inherit'}">${drop}%</b><span>Perdidos</span></div><div><b>${S.obs.streamTime || '—'}</b><span>Tiempo</span></div>`;
}
const STATE_LABEL = { live: 'Transmitiendo', connecting: 'Conectando…', error: 'Error, reintentando', waiting: 'Lista', off: 'Desactivada' };
function destMiniHtml() {
  const dests = draft?.stream.destinations || [];
  if (!dests.length) return `<div class="empty">No hay plataformas. Agrégalas en <b>Transmisión</b>.</div>`;
  if (draft.stream.mode === 'direct') {
    const d = dests.find((x) => x.enabled);
    return d ? `<div class="d"><span class="state-dot ${S.obs.streaming ? 'live' : ''}"></span>${esc(d.name)}<span class="st">Directo desde OBS</span></div>` : '';
  }
  return dests.map((d) => {
    const r = S.ms.relays.find((x) => x.id === d.id) || { state: 'off' };
    return `<div class="d" title="${esc(r.message)}"><span class="state-dot ${r.state}"></span>${esc(d.name)}${d.vertical ? ' <small style="color:var(--muted)">· vertical</small>' : ''}<span class="st">${STATE_LABEL[r.state] || r.state}</span></div>`;
  }).join('');
}

// ------------------------------------------------------------------ Biblia integrada
// la última versión usada en este equipo, si todavía existe
const bibleVer = () => { const v = ls.get('bibleVer', ''); return S.meta.versions.includes(v) ? v : S.meta.bibleVersion; };
const bible = ls.get('bible', { book: 42, chapter: 3, version: null }); // la versión la pone onState la primera vez
const bibleCache = {};
let bibleLoading = null;
const bibleKey = () => `${bible.version}-${bible.book}-${bible.chapter}`;
async function loadBible() {
  const key = bibleKey();
  if (bibleCache[key] || bibleLoading === key) return;
  bibleLoading = key;
  try { bibleCache[key] = await send('bible.chapter', bible); }
  catch (e) { bibleCache[key] = { error: e.message }; }
  bibleLoading = null;
  lastViewHtml = ''; renderView(true);
}
function bibleRef(v) { const d = bibleCache[bibleKey()]; return `${d.book} ${d.chapter}:${v}`; }
function bibleShow(verse) {
  const d = bibleCache[bibleKey()];
  const v = d?.verses?.find((x) => x.verse === verse);
  if (!v) return;
  bible.current = verse; ls.set('bible', bible);
  run('gfx.lower', { kind: 'verse', data: { ref: bibleRef(verse), version: bible.version, text: v.text }, seconds: ls.get('verseHide', 0) || null, proj: true });
}
function bibleCard() {
  const books = S.meta.books || [];
  const book = books[bible.book] || { name: '', chapters: 1 };
  const d = bibleCache[bibleKey()];
  if (!d) setTimeout(loadBible);
  const L = S.live.lower;
  const showing = (v) => L && L.kind === 'verse' && d?.book && L.title === bibleRef(v);
  return `<div class="card">
    <h3>${I.service}Biblia <span class="tag"><select data-act="bible-set" data-k="version" style="padding:6px 10px">${S.meta.versions.map((v) => `<option value="${v}" ${bible.version === v ? 'selected' : ''} title="${esc(S.meta.versionNames?.[v] || '')}">${v}</option>`).join('')}</select></span></h3>
    <p class="hint">Toca un versículo y sale en pantalla al instante.</p>
    <div class="row" style="margin-bottom:12px">
      <select data-act="bible-set" data-k="book" style="flex:2;min-width:140px">${books.map((b) => `<option value="${b.i}" ${b.i === bible.book ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>
      <select data-act="bible-set" data-k="chapter" style="flex:1;min-width:80px">${Array.from({ length: book.chapters }, (_, i) => `<option value="${i + 1}" ${i + 1 === bible.chapter ? 'selected' : ''}>Cap. ${i + 1}</option>`).join('')}</select>
    </div>
    <div id="bible-list" style="max-height:340px;overflow:auto;padding-right:4px">
      ${!d ? '<div class="empty">Cargando…</div>' : d.error ? `<div class="empty">${esc(d.error)}</div>` : d.verses.map((v) => `<div class="row" style="flex-wrap:nowrap;gap:6px;margin-bottom:6px">
        <button class="verse-btn ${showing(v.verse) ? 'on' : ''}" style="margin:0" data-act="bible-show" data-v="${v.verse}"><span class="ref">${v.verse}</span><span class="txt">${esc(v.text)}</span></button>
        <button class="btn icon ghost" data-act="bible-save" data-v="${v.verse}" title="Guardar en preparados">${I.plus}</button></div>`).join('')}
    </div>
    ${L && L.kind === 'verse' ? `<div class="row" style="margin-top:12px"><button class="btn sm" data-act="bible-step" data-d="-1">${I.up}Anterior</button><button class="btn sm" data-act="bible-step" data-d="1">${I.down}Siguiente</button><span class="spacer"></span><button class="btn sm ghost" data-act="gfx-hide-lower">${I.eyeoff}Quitar</button></div>` : ''}
  </div>`;
}

// ------------------------------------------------------------------ enfoque de cámaras USB
let focusInfo = null;
async function loadFocus() {
  if (!S?.obs.connected) return;
  try { focusInfo = await send('cam.focusInfo'); lastViewHtml = ''; renderView(true); } catch {}
}
function focusRow(c) {
  if (!focusInfo) return '';
  const f = focusInfo[c.id];
  if (!f?.supported) return '<small style="color:var(--dim);display:block;margin-bottom:8px">Esta cámara no permite controlar el enfoque.</small>';
  const auto = c.focus === 'auto';
  const v = c.focusValue ?? f.value ?? f.min;
  return `<div class="field"><span>Enfoque</span>
    <div class="seg" style="align-self:flex-start"><button class="${!auto ? 'on' : ''}" data-act="cam-focus" data-id="${c.id}" data-mode="lock">Fijo</button><button class="${auto ? 'on' : ''}" data-act="cam-focus" data-id="${c.id}" data-mode="auto">Automático</button></div>
    ${!auto ? `<div class="row" style="flex-wrap:nowrap;margin-top:6px"><small style="color:var(--muted)">Lejos</small><input type="range" min="${f.min}" max="${f.max}" step="1" value="${v}" data-focus-id="${c.id}" style="flex:1"><small style="color:var(--muted)">Cerca</small></div>
      <small>Mueve hasta que se vea nítido en OBS. EKKO lo deja fijo siempre.</small>` : ''}</div>`;
}
// el deslizador de enfoque se aplica en vivo (con un pequeño freno)
let focusTimer = null;
$('#view').addEventListener('input', (e) => {
  const id = e.target.dataset.focusId;
  if (!id) return;
  const value = Number(e.target.value);
  const cam = draft.cameras.find((c) => c.id === id); if (cam) cam.focusValue = value;
  clearTimeout(focusTimer);
  focusTimer = setTimeout(() => send('cam.focus', { id, mode: 'set', value }).catch((err) => toast(err.message, 'err')), 120);
});
Object.assign(Actions, {
  'cam-focus': async (d) => {
    if (d.mode === 'auto') toast('Activando autofoco…');
    try { await send('cam.focus', { id: d.id, mode: d.mode }); toast(d.mode === 'auto' ? 'Autofoco activado' : 'Enfoque fijo', 'ok'); loadFocus(); }
    catch (e) { toast(e.message, 'err'); }
  },
  'looks-compare': () => run('obs.compareLooks', {}, 'Mira OBS: 4 segundos sin mejoras y luego vuelven'),
});

// ------------------------------------------------------------------ música de fondo y sonido de videos
const AUDIO_OPTS = [['video', 'Solo el video'], ['music', 'Solo la música'], ['both', 'Los dos']];
function musicEditor(path, media) {
  const m = getPath(draft, path) || { tracks: [], volume: 0.6 };
  const audios = media.filter((x) => x.type === 'audio');
  const name = (u) => (media.find((x) => x.url === u)?.name || u.split('/').pop());
  return `<div class="section-title">Música de fondo</div>
    <div class="list">${(m.tracks || []).map((t, i) => `<div class="row" style="flex-wrap:nowrap"><span class="num">${i + 1}</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(name(t))}</span>
      <button class="btn icon ghost" data-act="music-del" data-path="${path}" data-i="${i}" title="Quitar">${I.trash}</button></div>`).join('') || '<div class="empty">Sin música</div>'}</div>
    <div class="row" style="margin-top:10px"><select data-act="music-add" data-path="${path}" style="flex:1;min-width:160px"><option value="">+ Agregar canción…</option>${audios.map((a) => `<option value="${esc(a.url)}">${esc(a.name)}</option>`).join('')}</select>
      <label class="btn">${I.upload}Subir<input type="file" class="hidden" accept="audio/*" data-upload="${path}.__add"></label></div>
    ${(m.tracks || []).length ? `<div style="margin-top:12px">${range(`${path}.volume`, 'Volumen', 0, 1, 0.05, FMT.pct)}</div>` : ''}`;
}

// Al subir un video para la intro o el cierre, pregunta cómo debe sonar
function askVideoAudio(path) {
  modal(`<h3>¿Cómo quieres el sonido de este video?</h3>
    <div class="s-list" style="margin-top:14px">
      <button class="s-option" data-a="video"><b>Solo el sonido del video</b><small>La música de fondo se pausa mientras pasa el video.</small></button>
      <button class="s-option" data-a="music"><b>Solo la música de fondo</b><small>El video va en silencio.</small></button>
      <button class="s-option" data-a="both"><b>Los dos</b><small>Suena el video y la música queda bajita.</small></button>
    </div>`, (el, close) => el.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => {
    setPath(draft, path, b.dataset.a);
    save(path.split('.')[0], 0); close(); lastViewHtml = ''; renderView(true);
  })));
}

function afterUpload(p, file, url) {
  if (p === 'service.preacherPhoto') thumbStamp = Date.now(); // la miniatura se vuelve a dibujar con la foto nueva
  // canción nueva para la música de fondo
  if (p.endsWith('.__add')) {
    const base = p.slice(0, -6);
    delete getPath(draft, base).__add;
    getPath(draft, base).tracks.push(url);
    save(base.split('.')[0], 0);
    return;
  }
  if (/^(intro|outro)\.items\.\d+\.src$/.test(p) && file.type.startsWith('video/')) askVideoAudio(p.replace(/\.src$/, '.audio'));
  if (/^moments\.\d+\.src$/.test(p)) { setPath(draft, p.replace(/\.src$/, '.type'), file.type.startsWith('video/') ? 'video' : 'image'); save('moments', 0); }
}

Object.assign(Actions, {
  'music-add': (d, el) => { if (!el.value) return; getPath(draft, d.path).tracks.push(el.value); save(d.path.split('.')[0], 0); lastViewHtml = ''; renderView(true); },
  'music-del': (d) => { getPath(draft, d.path).tracks.splice(+d.i, 1); save(d.path.split('.')[0], 0); lastViewHtml = ''; renderView(true); },
  'moment-add': () => { draft.moments.push({ id: uid(), name: 'Nuevo video', type: 'video', src: '', duration: 0 }); save('moments', 0); lastViewHtml = ''; renderView(true); },
  'moment-pick': (d, el) => {
    const m = draft.moments[+d.i];
    m.src = el.value;
    m.type = S.media.find((x) => x.url === el.value)?.type === 'image' ? 'image' : 'video';
    if (m.name === 'Nuevo video' && el.value) m.name = el.value.split('/').pop().replace(/-\w{4}\.\w+$/, '').replace(/[-_]+/g, ' ');
    save('moments', 0); lastViewHtml = ''; renderView(true);
  },
  'moment-play': (d) => (momentOn(d.id) ? run('moment.stop', {}, 'Listo, se quitó') : run('moment.play', { id: d.id, where: draft.design.momentsWhere || 'both' })),
  'moment-stop': () => run('moment.stop', {}, 'De vuelta a la cámara'),
});

// ------------------------------------------------------------------ momentos (videos o fotos durante el culto)
function momentsCard() {
  const media = S.media.filter((x) => x.type === 'video' || x.type === 'image');
  return `<div class="card">
    <h3>${I.intro}Videos y fotos para el culto</h3>
    <div class="list">${draft.moments.map((m, i) => `<div class="item">
      <div class="item-head"><span class="num">${i + 1}</span><input data-bind="moments.${i}.name" value="${esc(m.name)}" style="flex:1;font-weight:600">
        <button class="btn sm" data-act="moment-play" data-id="${m.id}" ${m.src ? '' : 'disabled'}>${I.play}Mostrar</button>
        <button class="btn icon ghost" data-act="del" data-list="moments" data-i="${i}" title="Eliminar">${I.trash}</button></div>
      <div class="row"><select data-act="moment-pick" data-i="${i}" style="flex:1;min-width:160px"><option value="">— Elige un video o foto —</option>${media.map((x) => `<option value="${esc(x.url)}" ${m.src === x.url ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        <label class="btn">${I.upload}Subir<input type="file" class="hidden" accept="video/*,image/*" data-upload="moments.${i}.src"></label></div>
      ${m.type === 'image' ? `<div class="fields" style="margin-top:12px">${input(`moments.${i}.duration`, 'Segundos en pantalla (0 = hasta que la quites)', 'type="number" min="0" data-type="number"')}</div>` : ''}
    </div>`).join('') || '<div class="empty">Agrega el video de un evento, un anuncio o una foto.</div>'}</div>
    <button class="btn" style="margin-top:12px" data-act="moment-add">${I.plus}Agregar video o foto</button>
  </div>`;
}

// ¿este video o foto está en pantalla (en la transmisión o en el proyector)?
const momentOn = (id) => (S.live.mode === 'moment' && S.live.moment?.id === id) || S.momentProj === id;
function momentBanner(big = false) {
  if (S.live.mode !== 'moment' || !S.live.moment) return '';
  return big
    ? `<div class="s-onscreen"><span>Mostrando: <b>${esc(S.live.moment.name)}</b></span></div><button class="s-big s-next" data-act="moment-stop">${I.cams}Volver a la cámara</button>`
    : `<div class="notice info" style="margin:12px 0 0;display:flex;align-items:center;gap:10px"><span style="flex:1">Mostrando <b>${esc(S.live.moment.name)}</b>. Al terminar vuelve sola a la cámara.</span><button class="btn sm" data-act="moment-stop">Volver ya</button></div>`;
}


// ------------------------------------------------------------------ fondo de la intro y el cierre
const BG_PRESETS = [
  ['Noche', 'animated', '#0f172a', '#020617'], ['Océano', 'gradient', '#0c4a6e', '#020617'], ['Amanecer', 'gradient', '#9a3412', '#1e1b4b'],
  ['Bosque', 'gradient', '#14532d', '#020a05'], ['Realeza', 'gradient', '#4c1d95', '#0b0618'], ['Vino', 'animated', '#4c0519', '#0a0204'],
  ['Arena', 'gradient', '#78350f', '#1c1206'], ['Negro', 'solid', '#000000', '#000000'],
];
function backgroundCard(media) {
  const b = draft.screen;
  const pick = (kind, path, cur) => `<div class="row" style="margin-bottom:12px"><select data-act="pick-src" data-path="${path}" style="flex:1;min-width:160px"><option value="">— Elige ${kind === 'image' ? 'una foto' : 'un video'} —</option>${media.filter((m) => m.type === kind).map((m) => `<option value="${esc(m.url)}" ${cur === m.url ? 'selected' : ''}>${esc(m.title || m.name)}</option>`).join('')}</select>
    <label class="btn primary">${I.upload}Subir<input type="file" class="hidden" accept="${kind}/*" data-upload="${path}"></label></div>`;
  const preset = (p) => `background:${p[1] === 'solid' ? p[2] : `linear-gradient(160deg, ${p[2]}, ${p[3]})`}`;
  return `<div class="card">
    <h3>${I.image}Fondo de las pantallas</h3>
    <div class="themes">${BG_PRESETS.map((p, i) => `<button class="theme" style="${preset(p)}" data-act="bg-preset" data-i="${i}" title="${p[0]}"></button>`).join('')}</div>
    <div class="field">${seg('screen.type', [['animated', 'Animado'], ['gradient', 'Degradado'], ['solid', 'Color'], ['image', 'Foto'], ['video', 'Video']])}</div>
    ${['animated', 'gradient', 'solid'].includes(b.type) ? `<div class="row" style="margin-bottom:14px">${toggle('screen.useDesign', 'Usar los colores del diseño').replace('data-bind', 'data-rerender data-bind')}</div>` : ''}
    ${b.type === 'image' ? pick('image', 'screen.image', b.image) : b.type === 'video' ? pick('video', 'screen.video', b.video) : b.useDesign !== false ? '' : `
      <div class="fields">
        <label class="field"><span>${b.type === 'solid' ? 'Color' : 'Color 1'}</span><input type="color" data-bind="screen.color1" value="${esc(b.color1)}"></label>
        ${b.type !== 'solid' ? `<label class="field"><span>Color 2</span><input type="color" data-bind="screen.color2" value="${esc(b.color2)}"></label>` : ''}
      </div>
      ${b.type !== 'solid' ? range('screen.angle', 'Dirección', 0, 360, 5, FMT.deg) : ''}`}
    ${['image', 'video'].includes(b.type) ? `<div class="fields">${range('screen.dim', 'Oscurecer', 0, 0.85, 0.05, FMT.pct)}${range('screen.blur', 'Desenfoque', 0, 20, 1, FMT.px)}</div>` : ''}
    <div class="row">${toggle('screen.motion', 'Movimiento suave')}</div>
  </div>`;
}
Actions['bg-preset'] = (d) => {
  const p = BG_PRESETS[+d.i];
  Object.assign(draft.screen, { type: p[1], color1: p[2], color2: p[3], useDesign: false });
  save('screen', 0); lastViewHtml = ''; renderView(true);
};


const SLIDE_TYPES = [['logo', 'Logo animado'], ['socials', 'Redes sociales'], ['message', 'Mensaje'], ['countdown', 'Cuenta regresiva'], ['video', 'Video / comercial'], ['image', 'Imagen']];
function playlistEditor(list, media) {
  const items = getPath(draft, list) || [];
  const types = SLIDE_TYPES.filter(([v]) => list.startsWith('intro') || v !== 'countdown');
  return `<div class="list">
  ${items.map((it, i) => {
    const p = `${list}.${i}`;
    return `<div class="item">
    <div class="item-head"><span class="num">${i + 1}</span>
      <select data-bind="${p}.type" data-rerender style="flex:1">${types.map(([v, l]) => `<option value="${v}" ${it.type === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <button class="btn icon ghost" data-act="move" data-list="${list}" data-i="${i}" data-dir="-1" title="Subir">${I.up}</button>
      <button class="btn icon ghost" data-act="move" data-list="${list}" data-i="${i}" data-dir="1" title="Bajar">${I.down}</button>
      <button class="btn icon ghost" data-act="del" data-list="${list}" data-i="${i}" title="Eliminar">${I.trash}</button></div>
    ${['video', 'image'].includes(it.type) ? `
      <div class="row">
        <select data-act="pick-src" data-path="${p}.src" style="flex:1;min-width:160px"><option value="">— Elige un archivo —</option>${media.filter((m) => m.type === it.type).map((m) => `<option value="${esc(m.url)}" ${it.src === m.url ? 'selected' : ''}>${esc(m.title || m.name)}</option>`).join('')}</select>
        <label class="btn">${I.upload}Subir<input type="file" class="hidden" accept="${it.type}/*" data-upload="${p}.src"></label>
      </div>
      ${it.type === 'image' ? `<div class="fields" style="margin-top:12px">${input(`${p}.duration`, 'Segundos', 'type="number" min="3" data-type="number"')}</div>` : `<div class="field" style="margin:12px 0 0"><span>Sonido</span>${seg(`${p}.audio`, AUDIO_OPTS)}</div>`}`
    : `<div class="fields">${input(`${p}.title`, 'Título', `placeholder="${it.type === 'logo' ? esc(draft.church.name) : it.type === 'socials' ? 'Síguenos en redes' : 'Bienvenidos'}"`)}
       ${input(`${p}.duration`, 'Segundos', 'type="number" min="3" data-type="number"')}</div>
       ${it.type !== 'socials' ? input(`${p}.text`, 'Texto', `placeholder="${it.type === 'logo' ? esc(draft.church.slogan) : ''}"`) : ''}
       <div class="row"><select data-act="pick-src" data-path="${p}.bg" style="flex:1;min-width:160px"><option value="">Fondo: el general</option>${media.filter((m) => m.type === 'image').map((m) => `<option value="${esc(m.url)}" ${it.bg === m.url ? 'selected' : ''}>Fondo: ${esc(m.name)}</option>`).join('')}</select>
         <label class="btn">${I.upload}Foto<input type="file" class="hidden" accept="image/*" data-upload="${p}.bg"></label></div>`}
  </div>`;
  }).join('') || '<div class="empty">Agrega pantallas.</div>'}
  </div>
  <div class="row" style="margin-top:12px">${types.map(([v, l]) => `<button class="btn sm" data-act="add" data-list="${list}" data-type="${v}">${I.plus}${l}</button>`).join('')}</div>`;
}

const Views = {
  live() {
    const L = S.live, o = S.obs, streaming = o.streaming;
    const cams = [...draft.cameras, ...(draft.layouts || [])];
    const cur = o.currentScene;
    const lowerOn = (kind, id) => L.lower && L.lower.kind === kind && (!id || (kind === 'verse' ? L.lower.verseId === id : L.lower.title === lowerTitle({ kind, id })));
    const steps = draft.sequence.steps, si = L.step ?? -1;
    const now = lvNow(), nextName = steps[si + 1]?.name || (steps.length ? 'Terminar' : 'Cámaras');
    const tab = ls.get('liveTab', 'texts');
    const TABS = [['texts', 'Textos'], ['songs', 'Alabanzas'], ['verses', 'Versículos'], ['bible', 'Biblia'], ['videos', 'Videos'], ...(S.yt?.connected ? [['chat', 'Comentarios']] : [])];
    const onScreen = L.lower ? L.lower.title : L.socials ? 'Redes sociales' : null;
    const row = (on, title, sub, attrs) => `<li><button type="button" class="lv-row" ${attrs}><span class="lv-row-txt"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="lv-pill ${on ? 'on' : ''}">${on ? 'En pantalla' : 'Mostrar'}</span></button></li>`;
    const panels = {
      texts: `<ul class="lv-list">
          ${row(lowerOn('preacher'), 'Predicador', draft.service.preacher, 'data-act="lower" data-kind="preacher"')}
          ${(draft.people || []).filter((p) => p.name).length ? `<li class="lv-people">${draft.people.filter((p) => p.name).map((p) => `<button type="button" class="lv-chip ${L.lower?.kind === 'person' && L.lower.personId === p.id ? 'on' : ''}" data-act="lower" data-kind="person" data-id="${esc(p.id)}"><b>${esc(p.name)}</b>${p.role ? `<small>${esc(p.role)}</small>` : ''}</button>`).join('')}</li>` : ''}
          ${row(lowerOn('sermon'), 'Prédica', draft.service.title, 'data-act="lower" data-kind="sermon"')}
          ${row(!!L.socials, 'Redes sociales', draft.socials.filter((s) => s.enabled).map((s) => s.handle).join(' · '), 'data-act="socials"')}
          ${draft.announcements.map((a) => row(lowerOn('announcement', a.id), a.title, a.text, `data-act="lower" data-kind="announcement" data-id="${a.id}"`)).join('')}
          <li><button type="button" class="lv-row" data-act="logo"><span class="lv-row-txt"><b>Logo de la iglesia</b><small>${draft.design.logoVisible ? 'Se ve en las cámaras' : 'Oculto'}</small></span><span class="lv-pill ${draft.design.logoVisible ? 'on' : ''}">${draft.design.logoVisible ? 'Visible' : 'Mostrar'}</span></button></li>
        </ul>
        <div class="lv-quick"><input id="custom-title" placeholder="Escribir un texto rápido…"><input id="custom-sub" placeholder="Subtítulo"><button class="btn" data-act="custom">Mostrar</button></div>`,
      verses: draft.verses.length
        ? `<ul class="lv-list">${draft.verses.map((v) => row(lowerOn('verse', v.id), v.ref, v.text, `data-act="lower" data-kind="verse" data-id="${v.id}"`)).join('')}</ul>`
        : `<div class="empty">Prepara los versículos en <b>Culto</b>.</div>`,
      bible: bibleCard().replace('<div class="card">', '<div class="lv-bible">'),
      songs: `<label class="switch lv-follow"><input type="checkbox" data-bind="design.lyricsFollow" ${draft.design.lyricsFollow ? 'checked' : ''}>Seguir al proyector (la letra pasa sola junto con el proyector)</label>
        ${liveSongsPanel()}`,
      chat: chatPanel(),
      videos: draft.moments.some((m) => m.src)
        ? `<div class="lv-where"><span>Mostrar en</span>${seg('design.momentsWhere', [['both', 'Transmisión y proyector'], ['stream', 'Solo transmisión'], ['proj', 'Solo proyector']])}</div><ul class="lv-list">${draft.moments.filter((m) => m.src).map((m) => row(momentOn(m.id), m.name, m.type === 'image' ? 'Foto' : 'Video', `data-act="moment-play" data-id="${m.id}"`)).join('')}</ul>`
        : `<div class="empty">Prepara videos y fotos en <b>Culto</b>.</div>`,
    };
    return `${lvRibbons()}
    <div class="lv">
      <div class="lv-head">
        ${lvOnAir()}
        <div class="lv-head-actions">
          <button class="btn ghost sm ${L.mode === 'intro' ? 'on' : ''}" data-act="intro">${I.intro}Intro</button>
          <button class="btn ghost sm ${L.mode === 'outro' ? 'on' : ''}" data-act="outro">${I.flag}Cierre</button>
          <button class="btn ghost sm ${o.recording ? 'on' : ''}" data-act="rec">${I.rec}${o.recording ? 'Grabando' : 'Grabar'}</button>
          ${(streaming && !L.testSignal) || o.recording ? `<button class="btn ghost sm" data-act="clip-mark" title="Guarda este momento para sacar un recorte para redes">${I.mark}Marcar momento</button>` : ''}
          ${streaming && L.testSignal ? `<button class="lv-start" data-act="service-start">${I.play}Salir en vivo</button>`
            : streaming
            ? `<button class="btn ghost sm" data-act="share-live">${I.share}Compartir</button><button class="lv-end" data-act="service-stop">Finalizar transmisión</button>`
            : `<button class="btn ghost icon" data-act="test-start" ${o.connected ? '' : 'disabled'} title="Probar en plataformas (ver la vista previa en YouTube o Facebook sin publicar)" aria-label="Probar en plataformas">${I.eye}</button><button class="lv-start" data-act="service-start" ${o.connected ? '' : 'disabled'}>${I.play}Iniciar transmisión</button>`}
        </div>
      </div>
      ${lvHealth()}
      ${testSignalBanner()}
      ${L.ending ? `<div class="notice" style="margin:14px 0 0"><b>Reproduciendo el cierre.</b> La transmisión terminará sola cuando acabe.<div class="row" style="margin-top:10px"><button class="btn sm danger" data-act="end-now">Terminar ya</button><button class="btn sm" data-act="end-cancel">No terminar</button></div></div>` : ''}

      <div class="lv-main">
        <section class="lv-left" aria-label="Lo que ve la gente">
          <div class="monitor lv-monitor">
            <img id="monitor-img" class="hidden" alt=""><span class="pv-tag">Vista previa</span>
            <div class="ph" id="monitor-ph">${o.connected ? 'Cargando la imagen…' : 'Abre el programa OBS en el computador.'}</div>
            <span class="lv-monitor-label">Esto es lo que ve la gente</span>
            ${o.connected ? photoBtn() : ''}
          </div>
          ${momentBanner()}
      ${clipsBanner()}
          <div class="lv-sub"><h2>Cámaras</h2><span>toca una para cambiar</span></div>
          ${cams.length ? `<div class="lv-cams">${cams.map((c, i) => {
            const sc = 'EKKO · ' + c.name;
            return `<button type="button" class="lv-cam ${cur === sc ? 'on' : ''}" data-act="scene" data-scene="${esc(sc)}"><span class="lv-cam-img"><img data-thumb="${esc(sc)}" class="hidden" alt=""><span class="key">${i + 1}</span></span><span class="lv-cam-name"><i></i>${esc(c.name)}</span></button>`;
          }).join('')}</div>` : `<div class="empty">Aún no hay cámaras. Configúralas en <b>Cámaras</b>.</div>`}
          ${o.scenes.filter((s) => !s.startsWith('EKKO')).length ? `<div class="row" style="margin-top:14px">${o.scenes.filter((s) => !s.startsWith('EKKO')).map((s) => `<button class="btn sm ghost ${cur === s ? 'on' : ''}" data-act="scene" data-scene="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}
          <div class="live-status">
            <div class="dest-mini" id="dest-mini"></div>
            <div class="stats" id="live-stats"></div>
            ${(S.audio || []).some((a) => ['mic', 'music'].includes(audioMeta(a.name).role)) ? `<div class="mini-mixer">${S.audio.filter((a) => ['mic', 'music'].includes(audioMeta(a.name).role)).map((a) => mixerStrip(a, true)).join('')}</div>` : ''}
          </div>
        </section>

        <aside class="lv-right" aria-label="El culto">
          <div class="lv-now">
            ${lvCross()}
            <span class="lv-kicker">Ahora</span>
            <h1 class="lv-title">${esc(now)}</h1>
            ${steps.length ? `<p class="lv-after">Después sigue <em>${esc(nextName)}</em></p>` : ''}
            <button type="button" class="lv-next" data-act="simple-next"><span>Siguiente: ${esc(nextName)}</span><span class="lv-next-play">${I.playRound}</span></button>
            ${steps.length ? `<ol class="lv-steps" aria-label="Orden del culto">${steps.map((s, i) => `<li><button type="button" class="${i === si ? 'on' : i < si ? 'done' : ''}" data-act="seq-go" data-i="${i}">${esc(s.name)}</button></li>`).join('')}</ol>` : ''}
          </div>

          <div class="lv-show">
            <div class="lv-show-head">
              <div class="lv-tabs" role="tablist" aria-label="Qué mostrar">${TABS.map(([k, l]) => `<button type="button" role="tab" class="${tab === k ? 'on' : ''}" data-act="ltab" data-tab="${k}">${l}</button>`).join('')}</div>
            </div>
            <div class="lv-onscreen ${onScreen ? 'on' : ''}"><span>${onScreen ? `En pantalla: <em>${esc(onScreen)}</em>` : 'Nada en pantalla'}</span>${onScreen ? `<button class="btn sm ghost" data-act="clear">Quitar</button>` : ''}</div>
            ${projBar()}
            ${verseStepper()}
            <div class="lv-panel">${panels[tab] || panels.texts}</div>
          </div>
        </aside>
      </div>
    </div>`;
  },

  service() {
    const a = draft.automations;
    const autoRow = (k, label, desc) => `<div class="item"><div class="row between"><div>${toggle(`automations.${k}.enabled`, `<b>${label}</b>`)}<div style="color:var(--muted);font-size:12.5px;margin:4px 0 0 54px">${desc}</div></div></div>
      <div class="fields" style="margin-top:12px">${input(`automations.${k}.every`, 'Cada (minutos)', 'type="number" min="1" data-type="number"')}${input(`automations.${k}.duration`, 'Visible (segundos)', 'type="number" min="3" data-type="number"')}</div></div>`;
    const iconNames = Object.keys(ICONS);
    return `
    ${eventProfilesCard()}
    <div style="margin-top:16px">${sessionsCard()}</div>
    <div class="grid two" style="margin-top:18px">
      <div>
        <div class="card">
          <h3>${I.title}Prédica de hoy</h3>
          <p class="hint">Aparece como lower third con un clic o automáticamente.</p>
          ${input('service.title', 'Título de la prédica')}
          ${input('service.series', 'Serie o subtítulo', 'placeholder="Opcional — si está vacío dice “Prédica de hoy”"')}
          <div class="fields">${input('service.preacher', 'Predicador')}${input('service.preacherRole', 'Cargo', 'placeholder="Pastor, Evangelista, Invitado…"')}</div>
          ${preacherPhotoRow()}
        </div>

        ${peopleCard()}

        ${momentsCard()}

        <div class="card">
          <h3>${I.wand}Automático</h3>
          <p class="hint">EKKO muestra estos gráficos solo, cada cierto tiempo, sin chocar entre ellos.</p>
          <div class="row" style="margin-bottom:14px">${toggle('automations.onlyWhenLive', 'Solo cuando estoy en vivo')}</div>
          <div class="list">
            ${autoRow('socials', 'Redes sociales', 'Tarjeta con tus redes en la esquina elegida')}
            ${autoRow('preacher', 'Nombre del predicador', 'Lower third con el nombre y cargo')}
            ${autoRow('sermon', 'Título de la prédica', 'Lower third con el título')}
            ${autoRow('announcements', 'Avisos', 'Rota los avisos uno por uno')}
          </div>
        </div>

        <div class="card">
          <h3>${I.list}Orden del culto</h3>
          <p class="hint">Define los momentos (bienvenida, alabanza, prédica…). En vivo solo pulsas <b>Siguiente</b> y EKKO cambia la cámara y muestra los gráficos de cada momento.</p>
          ${sequenceEditor()}
        </div>
      </div>

      <div>
        ${clipsCard()}
        ${serviceSongsCard()}

        <div class="card">
          <h3>${I.service}Versículos preparados</h3>
          <p class="hint keep">Escribe la cita y EKKO trae el texto. Ej: <b>Juan 3:16</b>, <b>Sal 23:1-3</b>, <b>1 Co 13:4,7</b></p>
          <div class="row" style="margin-bottom:16px">
            <input id="lookup-ref" placeholder="Romanos 8:28" style="flex:2;min-width:150px" onkeydown="if(event.key==='Enter'){event.preventDefault();this.closest('.card').querySelector('[data-act=lookup]').click()}">
            <select id="lookup-ver" style="flex:1;min-width:100px">${S.meta.versions.map((v) => `<option ${bibleVer() === v ? 'selected' : ''}>${v}</option>`).join('')}</select>
            <button class="btn primary" data-act="lookup">${I.search}Buscar</button>
          </div>
          <div class="list">
            ${draft.verses.map((v, i) => `<div class="item">
              <div class="item-head"><span class="num">${i + 1}</span><input data-bind="verses.${i}.ref" value="${esc(v.ref)}" style="flex:1;font-weight:800">
              <input data-bind="verses.${i}.version" value="${esc(v.version || '')}" style="width:90px" placeholder="Versión">
              <button class="btn icon ghost" data-act="move" data-list="verses" data-i="${i}" data-dir="-1" title="Subir">${I.up}</button>
              <button class="btn icon ghost" data-act="del" data-list="verses" data-i="${i}" title="Eliminar">${I.trash}</button></div>
              <textarea data-bind="verses.${i}.text" placeholder="Texto del versículo">${esc(v.text)}</textarea>
            </div>`).join('') || '<div class="empty">Sin versículos todavía.</div>'}
          </div>
          <button class="btn" style="margin-top:12px" data-act="add" data-list="verses">${I.plus}Agregar a mano</button>
        </div>

        <div class="card">
          <h3>${I.flag}Avisos</h3>
          <p class="hint">Donaciones, eventos, anuncios. Se muestran con ícono animado.</p>
          <div class="list">
            ${draft.announcements.map((a, i) => `<div class="item">
              <div class="item-head"><span class="num">${i + 1}</span><input data-bind="announcements.${i}.title" value="${esc(a.title)}" style="flex:1;font-weight:800" placeholder="Título">
              <button class="btn icon ghost" data-act="move" data-list="announcements" data-i="${i}" data-dir="-1">${I.up}</button>
              <button class="btn icon ghost" data-act="del" data-list="announcements" data-i="${i}">${I.trash}</button></div>
              <textarea data-bind="announcements.${i}.text" placeholder="Detalle (ej. Banco, cuenta, enlace)" style="min-height:60px">${esc(a.text)}</textarea>
              <div class="row" style="margin-top:10px;gap:6px">${iconNames.map((n) => `<button class="btn icon sm ${a.icon === n ? 'on' : ''}" data-act="icon" data-i="${i}" data-icon="${n}" title="${n}">${ICONS[n]}</button>`).join('')}</div>
            </div>`).join('') || '<div class="empty">Sin avisos.</div>'}
          </div>
          <button class="btn" style="margin-top:12px" data-act="add" data-list="announcements">${I.plus}Nuevo aviso</button>
        </div>
      </div>
    </div>`;
  },

  intro() {
    const media = S.media;
    return `
    <div class="grid two">
      <div>
        ${backgroundCard(media)}
        <div class="card">
          <h3>${I.intro}Intro antes de comenzar</h3>
          <p class="hint">Pantallas que se repiten en bucle mientras la gente se conecta. Al pulsar <b>Cámaras</b> la intro se va con una transición.</p>
          <div class="fields">${input('intro.startTime', 'Hora de inicio del culto', 'type="time"', 'Muestra una cuenta regresiva en vivo')}</div>
          ${playlistEditor('intro.items', media)}
          ${musicEditor('intro.music', media)}
        </div>

        <div class="card">
          <h3>${I.flag}Cierre</h3>
          <p class="hint">Se reproduce <b>una sola vez</b> al finalizar: logo con fondo animado, videos, redes, mensajes… Cuando termina la última pantalla, EKKO corta la transmisión en todas las plataformas.</p>
          ${playlistEditor('outro.items', media)}
          ${musicEditor('outro.music', media)}
        </div>
        <div class="card">
          <h3>${I.image}Biblioteca de videos e imágenes <span class="tag"><label class="btn sm primary">${I.upload}Subir<input type="file" class="hidden" accept="image/*,video/*,audio/*" data-upload="library"></label></span></h3>
          <p class="hint">Comerciales, videos de anuncios, fondos. MP4 (H.264) funciona mejor.</p>
          <div class="media-grid">${media.map((m) => `<div class="media-tile">${m.type === 'video' ? `<video src="${esc(m.url)}#t=1" muted preload="metadata"></video>` : m.type === 'image' ? `<img src="${esc(m.url)}" loading="lazy">` : ''}<span class="nm">${esc(m.title || m.name)}</span><button class="btn danger del" data-act="media-del" data-name="${esc(m.name)}">${I.trash}</button></div>`).join('') || '<div class="empty" style="grid-column:1/-1">Vacía</div>'}</div>
        </div>
      </div>
      <div>
        <div class="card pv-sticky">
          <h3>${I.eye}Vista previa en vivo</h3>
          <p class="hint">Esto es exactamente lo que ve OBS.</p>
          <div class="preview-frame"><iframe src="/overlay.html?preview" title="Vista previa"></iframe></div>
          <div class="row" style="margin-top:12px">
            <button class="btn ${S.live.mode === 'intro' ? 'on' : ''}" data-act="test-mode" data-mode="intro">${I.play}Probar intro</button>
            <button class="btn ${S.live.mode === 'outro' ? 'on' : ''}" data-act="test-mode" data-mode="outro">${I.flag}Probar cierre</button>
            <button class="btn ghost" data-act="test-mode" data-mode="none">${I.eyeoff}Quitar</button>
          </div>
        </div>
      </div>
    </div>`;
  },

  design() {
    const d = draft.design;
    const THEMES = [['#0f172a', '#f5b301'], ['#111827', '#38bdf8'], ['#1e1b4b', '#a78bfa'], ['#0b3b2e', '#34d399'], ['#3b0a0a', '#f59e0b'], ['#0a0a0a', '#ffffff'], ['#102a43', '#ff6b6b'], ['#2b1a12', '#e9c46a']];
    const FONTS = ['Montserrat', 'Poppins', 'Raleway', 'Inter', 'Playfair Display', 'Bebas Neue', 'Oswald', 'Nunito', 'Lato', 'Merriweather'];
    return `
    <div class="grid two">
      <div>
        <div class="card">
          <h3>${I.image}Iglesia</h3>
          <div class="row" style="align-items:flex-start;gap:16px;margin:10px 0 6px">
            <div class="logo-prev">${draft.church.logo ? `<img src="${esc(draft.church.logo)}">` : `<span style="color:var(--dim);font-size:12px">Sin logo</span>`}</div>
            <div style="flex:1;min-width:180px">
              <p class="hint" style="margin-bottom:10px">PNG con fondo transparente, idealmente cuadrado.</p>
              <div class="row"><label class="btn primary">${I.upload}Subir logo<input type="file" class="hidden" accept="image/*" data-upload="church.logo"></label>${draft.church.logo ? `<button class="btn ghost" data-act="logo-remove">Quitar</button>` : ''}</div>
            </div>
          </div>
          <div class="fields" style="margin-top:12px">${input('church.name', 'Nombre de la iglesia')}${input('church.slogan', 'Frase / lema')}</div>
        </div>

        <div class="card">
          <h3>${I.design}Colores y estilo</h3>
          <div class="themes" style="margin-top:12px">${THEMES.map(([p, a]) => `<button class="theme" style="background:${p}" data-act="theme" data-p="${p}" data-a="${a}" title="Tema"><i style="background:${a}"></i></button>`).join('')}</div>
          <div class="fields">
            <label class="field"><span>Color principal</span><input type="color" data-bind="design.primary" value="${esc(d.primary)}"></label>
            <label class="field"><span>Color de acento</span><input type="color" data-bind="design.accent" value="${esc(d.accent)}"></label>
            <label class="field"><span>Texto</span><input type="color" data-bind="design.text" value="${esc(d.text)}"></label>
          </div>
          <div class="fields">${select('design.titleFont', 'Letra de los títulos', FONTS.map((f) => [f, f]))}${select('design.font', 'Letra de los textos', FONTS.map((f) => [f, f]))}</div>
          <div class="field"><span>Estilo de los gráficos</span>${seg('design.style', [['glass', 'Elegante'], ['solid', 'Sólido'], ['minimal', 'Minimalista'], ['diagonal', 'Moderno']])}</div>
        </div>

        ${lyricsDesignCard()}
        ${projectorDesignCard()}

        <div class="card">
          <h3>${I.screen}Posiciones</h3>
          <div class="grid" style="grid-template-columns:auto 1fr;gap:16px 20px;align-items:center;margin-top:12px">
            <div>${corner('design.logoCorner')}</div><div><b>Logo</b><div style="margin-top:8px">${toggle('design.logoVisible', 'Mostrar logo en cámaras')}</div></div>
            <div>${corner('design.socialsCorner')}</div><div><b>Redes sociales</b><div style="color:var(--muted);font-size:13px">Esquina donde aparece la tarjeta de redes</div></div>
          </div>
          <div class="field" style="margin-top:16px"><span>Cómo salen las redes</span>${seg('design.socialsMode', [['all', 'Todas, una debajo de otra'], ['row', 'Todas en fila'], ['one', 'De a una'], ['two', 'De a dos']])}</div>
          ${['one', 'two'].includes(draft.design.socialsMode) ? range('design.socialsEach', draft.design.socialsMode === 'one' ? 'Cada una dura' : 'Cada par dura', 3, 12, 1, (v) => v + ' s') : ''}
          <div class="fields" style="margin-top:16px">${range('design.logoSize', 'Tamaño del logo', 60, 260, 5, FMT.px)}${range('design.logoOpacity', 'Opacidad', 0.3, 1, 0.05, FMT.pct)}</div>
          <div class="field"><span>Lower third</span>${seg('design.lowerThirdAlign', [['left', 'Izquierda'], ['center', 'Centrado']])}</div>
          <div class="item" style="margin-top:6px">${toggle('design.verticalSafe', '<b>Modo seguro para vertical</b>')}<div style="color:var(--muted);font-size:12.5px;margin:6px 0 0 54px">Mantiene todos los gráficos en la franja central, para que se vean completos en TikTok, Instagram y Shorts.</div></div>
          <div class="field" style="margin-top:14px"><span>Transición entre cámaras</span><div class="row">${seg('design.transition', [['Fade', 'Disolver'], ['Cut', 'Corte']])}${d.transition !== 'Cut' ? `<div style="flex:1;min-width:160px">${range('design.transitionMs', 'Duración', 100, 1500, 50, FMT.ms)}</div>` : ''}</div></div>
        </div>
        <div class="card">
          <h3>${I.share}Redes sociales</h3>
          <p class="hint">Se usan en la intro, la pantalla final y la tarjeta automática.</p>
          <div class="list">
            ${draft.socials.map((s, i) => `<div class="item"><div class="row">
              ${netChip(s.network)}
              <select data-bind="socials.${i}.network" data-rerender style="width:140px">${Object.entries(NETWORKS).map(([k, n]) => `<option value="${k}" ${s.network === k ? 'selected' : ''}>${n.label}</option>`).join('')}</select>
              <input data-bind="socials.${i}.handle" value="${esc(s.handle)}" placeholder="@usuario o enlace" style="flex:1;min-width:140px">
              <label class="switch" title="Mostrar"><input type="checkbox" data-bind="socials.${i}.enabled" ${s.enabled ? 'checked' : ''}></label>
              <button class="btn icon ghost" data-act="move" data-list="socials" data-i="${i}" data-dir="-1">${I.up}</button>
              <button class="btn icon ghost" data-act="del" data-list="socials" data-i="${i}">${I.trash}</button>
            </div></div>`).join('') || '<div class="empty">Sin redes.</div>'}
          </div>
          <button class="btn" style="margin-top:12px" data-act="add" data-list="socials">${I.plus}Agregar red</button>
        </div>
      </div>

      <div>
        <div class="card pv-sticky">
          <h3>${I.eye}Vista previa</h3>
          <div class="preview-frame" style="margin-top:10px"><iframe src="/overlay.html?preview" title="Vista previa"></iframe></div>
          <div class="row" style="margin-top:12px">
            <button class="btn sm" data-act="lower" data-kind="preacher">Predicador</button>
            <button class="btn sm" data-act="lower" data-kind="sermon">Prédica</button>
            ${draft.verses[0] ? `<button class="btn sm" data-act="lower" data-kind="verse" data-id="${draft.verses[0].id}">Versículo</button>` : ''}
            ${draft.announcements[0] ? `<button class="btn sm" data-act="lower" data-kind="announcement" data-id="${draft.announcements[0].id}">Aviso</button>` : ''}
            <button class="btn sm" data-act="socials">Redes</button>
            <button class="btn sm ghost" data-act="clear">${I.eyeoff}Ocultar</button>
          </div>
        </div>
      </div>
    </div>`;
  },

  cameras() {
    const o = S.obs;
    const sources = obsSources || [];
    const fs = o.filters || {};
    const opts = (cur) => {
      const list = sources.map((s) => s.name);
      if (cur && !list.includes(cur)) list.unshift(cur);
      return list.map((n) => `<option value="${esc(n)}" ${n === cur ? 'selected' : ''}>${esc(n)}</option>`).join('');
    };
    const PRESETS = [['Completa', 1, 0.5, 0.5], ['Izquierda 2x', 2, 0, 0.5], ['Centro 2x', 2, 0.5, 0.5], ['Derecha 2x', 2, 1, 0.5], ['Centro 1.5x', 1.5, 0.5, 0.4]];
    return `
    ${!o.connected ? `<div class="notice"><b>OBS no está conectado.</b> Ábrelo y conéctalo en Ajustes para elegir fuentes y aplicar cambios.</div>` : ''}
    <div class="card">
      <div class="row between">
        <div style="flex:1;min-width:240px"><h3>${I.cams}Cámaras de la transmisión</h3>
        <p class="hint" style="margin:4px 0 0">Cada cámara es una escena en OBS con los gráficos encima. Puedes recortar una sola cámara para crear varias tomas (plano general, púlpito, músicos…).</p></div>
        <div class="row">
          <button class="btn" data-act="new-device" ${o.connected ? '' : 'disabled'}>${I.plus}Cámara conectada</button>
          <button class="btn" data-act="cam-add">${I.plus}Desde fuente de OBS</button>
          <button class="btn ${camsDirty ? 'primary' : ''}" id="sync-btn" data-act="sync" ${o.connected ? '' : 'disabled'}>${I.refresh}Aplicar en OBS</button>
        </div>
      </div>
    </div>
    ${o.connected && !fs.denoise ? `<div class="notice info" style="margin-top:16px">Reducción de ruido de video: requiere GPU NVIDIA RTX o el plugin <b>obs-shaderfilter</b>.</div>` : ''}
    <div style="margin-top:18px">${profilesCard()}</div>
    <div class="grid two" style="margin-top:18px">
      ${draft.cameras.map((c, i) => `<div class="card">
        <div class="item-head"><span class="num">${i + 1}</span><input data-bind="cameras.${i}.name" value="${esc(c.name)}" style="flex:1;font-weight:800">
          <button class="btn icon ghost" data-act="move" data-list="cameras" data-i="${i}" data-dir="-1" title="Subir">${I.up}</button>
          <button class="btn icon ghost" data-act="cam-del" data-i="${i}" title="Eliminar">${I.trash}</button></div>
        <label class="field"><span>Fuente de OBS</span><div class="row"><select data-bind="cameras.${i}.source" data-rerender style="flex:1">${opts(c.source)}${!sources.length ? '<option value="">(conecta OBS para ver fuentes)</option>' : ''}</select><button class="btn icon" data-act="cam-shot" data-source="${esc(c.source)}" title="Actualizar imagen">${I.refresh}</button></div></label>
        <div class="crop-view"><img data-thumb="src:${esc(c.source)}" class="hidden" alt=""><div class="ph">Sin imagen</div>
          <div class="box" id="crop-${i}" style="left:${c.crop.left * 100}%;right:${c.crop.right * 100}%;top:${c.crop.top * 100}%;bottom:${c.crop.bottom * 100}%"></div></div>
        <div class="row" style="margin:12px 0 8px;gap:6px">${PRESETS.map(([l, z, x, y]) => `<button class="btn sm ${c.view?.zoom == z && c.view?.x == x && c.view?.y == y ? 'on' : ''}" data-act="cam-preset" data-i="${i}" data-z="${z}" data-x="${x}" data-y="${y}">${l}</button>`).join('')}</div>
        ${range(`cameras.${i}.view.zoom`, 'Zoom', 1, 4, 0.05, FMT.x)}
        <div class="fields">${range(`cameras.${i}.view.x`, 'Horizontal', 0, 1, 0.01, FMT.pct)}${range(`cameras.${i}.view.y`, 'Vertical', 0, 1, 0.01, FMT.pct)}</div>
        <div class="fields" style="margin-top:4px">${select(`cameras.${i}.profileId`, 'Perfil de imagen', draft.profiles.map((p) => [p.id, p.name]))}</div>
        ${focusRow(c)}
        ${(c.view?.zoom || 1) > 1.05 ? `<small style="color:var(--muted)">Recorte ${Number(c.view.zoom).toFixed(1)}x: EKKO suma nitidez y reducción de ruido automáticamente para compensar.</small>` : ''}
        <div class="row" style="margin-top:14px">
          <button class="btn sm" data-act="cam-split" data-i="${i}">${I.split}Dividir en 2 cámaras</button>
          <button class="btn sm ghost" data-act="cam-dup" data-i="${i}">${I.copy}Duplicar</button>
        </div>
      </div>`).join('') || `<div class="empty" style="grid-column:1/-1">Agrega tu primera cámara. Si ya la tienes en OBS, usa <b>Desde fuente de OBS</b>.</div>`}
    </div>
    ${layoutsCard()}`;
  },

  stream() {
    const st = draft.stream;
    const P = S.meta.platforms;
    const HELP = {
      youtube: 'YouTube Studio → Emitir en vivo → Clave de transmisión.',
      facebook: 'Facebook → Video en vivo → Usar clave de transmisión.',
      instagram: 'Instagram (computador) → Crear → Video en vivo → copia URL y clave. Se emite en vertical.',
      tiktok: 'TikTok LIVE Studio / Centro LIVE → Clave de transmisión (requiere acceso). Copia URL del servidor y clave.',
      twitch: 'Panel de creador → Configuración → Transmisión → Clave principal.',
      kick: 'Kick → Configuración → Stream Key: copia URL y clave.',
      custom: 'Cualquier servidor RTMP/RTMPS (Vimeo, Restream, Castr, servidor propio…).',
    };
    return `
    <div class="grid two">
      <div>
        ${broadcastCard()}
        <div class="card">
          <h3>${I.stream}Modo de transmisión</h3>
          <div style="margin:12px 0">${seg('stream.mode', [['multistream', 'Multistream (varias plataformas)'], ['direct', 'Directo (1 plataforma)']])}</div>
          ${st.mode === 'multistream'
            ? `<p class="hint">OBS envía una sola señal a EKKO y EKKO la reenvía a todas las plataformas al mismo tiempo. Las verticales se recortan a 9:16 automáticamente${S.ms.encoder ? ` usando <b>${esc(S.ms.encoder)}</b>` : ''}.</p>`
            : `<p class="hint">OBS transmite directo al primer destino activo. Úsalo si tu internet es limitado.</p>`}
          <div class="notice info" style="margin:0">Ajuste recomendado en OBS (Ajustes → Salida, modo Avanzado): <b>1920×1080, 30 fps, 6000 kbps CBR, intervalo de fotogramas clave 2 s</b>. Tu internet de subida debe ser de al menos <b>${Math.max(8, Math.ceil((6 + st.destinations.filter((d) => d.enabled && !d.vertical).length * 6 + st.destinations.filter((d) => d.enabled && d.vertical).length * (st.verticalBitrate / 1000)) * 1.3 - (st.mode === 'multistream' ? 6 * 1.3 : 0)))} Mbps</b> para lo que tienes activo.</div>
          ${st.mode === 'multistream' ? `<div class="fields" style="margin-top:14px">${input('stream.verticalBitrate', 'Bitrate vertical (kbps)', 'type="number" min="1500" max="9000" step="500" data-type="number"')}</div>` : ''}
          <div class="light-box"><div><b>¿El computador no tiene tarjeta de video?</b><small>Baja la salida a 720p a 30 cuadros, usa el codificador del equipo en vez del procesador y deja la vertical liviana. En Facebook y YouTube se sigue viendo bien.</small></div>
            <button class="btn" data-act="light-mode" ${S.obs.connected ? '' : 'disabled'}>${I.wand}Equipo sin tarjeta de video</button></div>
        </div>
        <div class="card">
          <h3>${I.plus}Agregar plataforma</h3>
          <div class="row" style="margin-top:12px">${Object.entries(P).map(([k, p]) => `<button class="btn" data-act="dest-add" data-platform="${k}">${NETWORKS[k] ? netChip(k).replace('net-chip', 'net-chip" style="width:24px;height:24px;border-radius:7px;background:' + NETWORKS[k].color) : I.link}${p.label}</button>`).join('')}</div>
        </div>
      </div>
      <div>
        <div class="list">
        ${st.destinations.map((d, i) => {
          const r = S.ms.relays.find((x) => x.id === d.id) || { state: 'off', message: '' };
          return `<div class="card" style="margin:0">
            <div class="item-head">${NETWORKS[d.platform] ? netChip(d.platform) : `<span class="net-chip" style="background:var(--card2)">${I.link}</span>`}
              <input data-bind="stream.destinations.${i}.name" value="${esc(d.name)}" style="flex:1;font-weight:800">
              <label class="switch" title="Activa">${''}<input type="checkbox" data-bind="stream.destinations.${i}.enabled" data-rerender ${d.enabled ? 'checked' : ''}></label>
              <button class="btn icon ghost" data-act="del" data-list="stream.destinations" data-i="${i}" data-confirm="Se eliminará ${esc(d.name)}">${I.trash}</button></div>
            ${st.mode === 'multistream' && d.enabled ? `<div class="row" style="margin-bottom:12px;font-size:13px"><span class="state-dot ${r.state}"></span><b>${STATE_LABEL[r.state] || r.state}</b>${r.message ? `<span style="color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1" title="${esc(r.message)}">${esc(r.message)}</span>` : ''}</div>` : ''}
            ${d.managed && d.platform === 'youtube' && !d.vertical
              ? `<div class="yt-managed">${S.yt?.connected ? `Con la cuenta <b>${esc(S.yt.channel?.title || 'de YouTube')}</b>: EKKO pone la clave y crea la transmisión de cada culto.` : 'Conecta YouTube en “Título de la transmisión” para que EKKO ponga la clave.'}
                <button class="btn sm ghost" data-act="yt-manual" data-i="${i}">Usar clave a mano</button></div>`
              : `<p class="hint keep" style="margin-bottom:12px">${HELP[d.platform] || ''}</p>
            ${d.platform === 'youtube' && !d.vertical && S.yt?.connected ? `<button class="btn sm" style="margin-bottom:12px" data-act="yt-use-account" data-i="${i}">Usar la cuenta conectada (sin clave)</button>` : ''}
            ${input(`stream.destinations.${i}.url`, 'URL del servidor', `placeholder="${esc(P[d.platform]?.url || 'rtmp://…')}"`)}
            <label class="field"><span>Clave de transmisión</span><div class="row"><input type="password" id="key-${i}" data-bind="stream.destinations.${i}.key" value="${esc(d.key)}" style="flex:1" autocomplete="off"><button class="btn icon" data-act="key-toggle" data-i="${i}" title="Ver">${I.eye}</button></div></label>`}
            ${st.mode === 'multistream' ? `<div class="item">${toggle(`stream.destinations.${i}.vertical`, '<b>Vertical 9:16</b> (recortar del centro)').replace('data-bind', 'data-rerender data-bind')}
              ${d.vertical ? `<div style="margin-top:12px">${range(`stream.destinations.${i}.verticalPosition`, 'Posición del recorte', 0, 1, 0.05, FMT.pos)}<div class="row">${seg(`stream.destinations.${i}.verticalQuality`, [['720', '720p (liviano)'], ['1080', '1080p']])}</div>
              ${!draft.design.verticalSafe ? `<small style="color:var(--warn);display:block;margin-top:10px">Tip: activa “Modo seguro para vertical” en Diseño para que los gráficos no se corten.</small>` : ''}</div>` : ''}</div>` : ''}
          </div>`;
        }).join('') || `<div class="empty">Agrega YouTube, Facebook, Instagram, TikTok…</div>`}
        </div>
      </div>
    </div>`;
  },

  settings() {
    const o = S.obs, sv = S.server;
    return `
    <div class="grid two">
      <div>
        <div class="card">
          <h3>${I.link}Conexión con OBS <span class="tag pill ${o.connected ? 'ok' : 'err'}"><span class="dot"></span>${o.connected ? 'Conectado' : 'Desconectado'}</span></h3>
          <p class="hint keep">En OBS: <b>Herramientas → Ajustes del servidor WebSocket</b> → activa el servidor y copia la contraseña.</p>
          ${o.error && !o.connected ? `<div class="notice">${esc(o.error)}</div>` : ''}
          ${input('obs.url', 'Dirección', 'placeholder="ws://127.0.0.1:4455"', 'Si OBS está en otro computador usa su IP, ej. ws://192.168.1.20:4455')}
          <label class="field"><span>Contraseña</span><input type="password" data-bind="obs.password" value="${val('obs.password')}" autocomplete="off"></label>
          <div class="row" style="margin-bottom:14px">${toggle('obs.autoConnect', 'Conectar automáticamente')}</div>
          <div class="row">${o.connected ? `<button class="btn" data-act="obs-disconnect">Desconectar</button>` : ''}<button class="btn primary" data-act="obs-connect">${I.refresh}${o.connected ? 'Reconectar' : 'Conectar'}</button></div>
          ${o.version ? `<p class="hint" style="margin:14px 0 0">${esc(o.version)} · Lienzo ${o.canvas.w}×${o.canvas.h}</p>` : ''}
        </div>
        <div class="card">
          <h3>${I.screen}Gráficos en OBS</h3>
          <p class="hint">EKKO crea la fuente “EKKO · Gráficos” automáticamente al aplicar las cámaras. Si la quieres agregar a mano en otra escena, usa una fuente de Navegador con esta dirección (1920×1080):</p>
          <div class="row"><code class="url">${esc(sv.overlayUrl)}</code><button class="btn sm" data-act="copy" data-text="${esc(sv.overlayUrl)}">${I.copy}Copiar</button></div>
        </div>
      </div>
      <div>
        ${updatePending() ? updateCard() : ''}
        <div class="card">
          <h3>${I.live}Controlar desde el celular</h3>
          <p class="hint keep">Conecta el celular a la <b>misma red Wi-Fi</b> que este computador y escanea el código.</p>
          <div class="row" style="align-items:flex-start;gap:20px">
            ${sv.qr ? `<div class="qr"><img src="${sv.qr}" alt="QR"></div>` : ''}
            <div style="flex:1;min-width:180px">
              ${sv.urls.map((u) => `<div style="margin-bottom:8px"><code class="url">${esc(u)}</code></div>`).join('') || '<div class="notice">No se detectó una red local.</div>'}
              <div style="margin-top:14px;color:var(--muted);font-size:13px;font-weight:700">PIN de acceso</div>
              <div style="font-size:38px;font-weight:800;letter-spacing:.3em;margin:4px 0 10px">${esc(draft.security.pin)}</div>
              <button class="btn sm" data-act="pin-new">${I.refresh}Cambiar PIN</button>
            </div>
          </div>
          ${phoneHelpBox()}
          <div class="notice info" style="margin:18px 0 0"><b>Instalar como app en Android:</b> abre la dirección en Chrome → menú ⋮ → <b>Agregar a pantalla principal</b>. Quedará el ícono de EKKO como una app.</div>
        </div>
        ${tunnelCard()}
        ${autoCard()}
        ${bibleOfflineCard()}
        ${backupCard()}
        ${updatePending() ? '' : updateCard()}
        <div class="card">
          <h3>Configuración inicial</h3>
          <button class="btn" data-act="wizard">${I.wand}Abrir el asistente</button>
        </div>
      </div>
    </div>`;
  },
};

// ================================================================== que funcione solo + copia de seguridad (Ajustes)
let sysAsked = false;
function autoCard() {
  const y = S.sys || {};
  if (!sysAsked) { sysAsked = true; setTimeout(() => send('system.info').catch(() => {})); }
  return `<div class="card">
    <h3>${I.wand}Que funcione solo</h3>
    <div class="list">
      <div class="item">${toggle('system.openObs', '<b>Abrir OBS al abrir EKKO</b>')}
        <div class="hint keep" style="margin:6px 0 0 54px">${y.obsPath ? (y.obsRunning ? 'OBS está abierto.' : 'OBS está cerrado.') : 'No encontré OBS instalado en este computador.'}
        ${y.obsPath && !y.obsRunning ? '<button class="btn sm" data-act="sys-obs" style="margin-left:8px">Abrir OBS ahora</button>' : ''}</div></div>
      <div class="item">${toggle('system.recover', '<b>Si OBS se cierra en pleno culto, volver a abrirlo</b>')}
        <div class="hint keep" style="margin:6px 0 0 54px">La transmisión sigue sola cuando OBS vuelve.</div></div>
      <div class="item"><label class="switch"><input type="checkbox" data-act="sys-startup" ${y.startup ? 'checked' : ''}><b>Abrir EKKO al encender el computador</b></label></div>
    </div>
    <div class="row" style="margin-top:14px">
      <button class="btn" data-act="sys-desktop">${I.screen}${y.desktop ? 'Volver a crear el acceso en el escritorio' : 'Crear acceso directo en el escritorio'}</button>
      ${y.supervised ? `<button class="btn ghost" data-act="sys-restart">${I.refresh}Reiniciar EKKO</button>` : ''}
      <button class="btn ghost" data-act="sys-quit">Cerrar EKKO</button>
    </div>
    ${y.supervised ? '<p class="hint" style="margin:12px 0 0">Si EKKO se cierra por un error, se vuelve a abrir solo.</p>' : '<div class="notice info" style="margin:14px 0 0">EKKO se abrió sin el vigilante. Ábrelo con el acceso directo del escritorio para que se vuelva a abrir solo si algo falla.</div>'}
  </div>`;
}
// ================================================================== actualizaciones (Ajustes)
const updatePending = () => !!(S.update?.available || S.update?.step);
function updateCard() {
  const u = S.update || {}, v = esc(S.meta?.appVersion || ''), nv = esc(u.latest || '');
  const credit = `<p class="hint keep" style="margin:0">Hecho por <a class="panca strong" href="https://panca.studio" target="_blank" rel="noopener">PANCA STUDIO</a> · Programa gratuito y de software libre, bajo la licencia GPL versión 3. Puedes usarlo, compartirlo y modificarlo; si lo compartes modificado, también debe ser libre.</p>`;
  const err = u.error ? `<p class="yt-last err">${esc(u.error)}</p>` : '';
  if (u.step) return `<div class="card"><h3>${I.refresh}Actualizando EKKO</h3>
    <div class="notice info" style="margin:0"><b>${u.step === 'download' ? `Descargando EKKO ${nv}… ${u.pct || 0}%` : `Instalando EKKO ${nv}…`}</b><br>
    EKKO se cierra y se vuelve a abrir solo en uno o dos minutos. No apagues el computador.</div></div>`;
  if (u.available) {
    const live = S.meta?.isLive || S.obs?.recording;
    const notes = String(u.notes || '').split('\n').filter(Boolean);
    return `<div class="card"><h3>${I.refresh}Hay una versión nueva de EKKO</h3>
      <p class="hint keep">Tienes la ${v}. La nueva es la <b>${nv}</b>.</p>
      ${notes.length ? `<ul class="hint keep" style="margin:0 0 12px;padding-left:20px">${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      <button class="btn primary" data-act="up-install" ${live ? 'disabled' : ''}>${I.refresh}Actualizar EKKO</button>
      <p class="hint keep" style="margin:12px 0 0">${live ? 'Podrás actualizar cuando termine la transmisión o la grabación.' : 'Tarda uno o dos minutos. EKKO se cierra y se vuelve a abrir solo. No se borra nada de lo guardado.'}</p>
      ${err}</div>`;
  }
  return `<div class="card"><h3>Acerca de EKKO</h3>
    <p class="hint keep">EKKO ${v}${u.enabled ? (u.latest ? ' · Estás al día.' : '') : ''}</p>
    ${credit}
    ${u.enabled ? `<button class="btn sm ghost" style="margin-top:12px" data-act="up-check">${I.refresh}Buscar versión nueva</button>` : ''}
    ${err}</div>`;
}
Actions['up-check'] = () => run('update.check', {}).then((u) => toast(u?.available ? 'Hay una versión nueva de EKKO.' : 'EKKO está al día.', 'ok')).catch(() => {});
Actions['up-install'] = async () => {
  if (!(await confirmBox('Actualizar EKKO', `Se descarga e instala EKKO ${S.update?.latest || ''}. EKKO se cierra y se vuelve a abrir solo en uno o dos minutos. No se borra nada de lo guardado.`, 'Actualizar', false))) return;
  run('update.install', {}).catch(() => {});
};

function bibleOfflineCard() {
  const b = S.bibleOffline || { versions: [] };
  const names = S.meta.versionNames || {}, own = new Map((S.meta.ownBibles || []).map((x) => [x.abbr, x]));
  return `<div class="card">
    <h3>${I.service}Biblias</h3>
    <p class="hint keep">La Reina-Valera 1909 y la Versión Biblia Libre vienen incluidas y funcionan sin internet. Si tu iglesia usa otra, súbela desde un archivo.</p>
    <div class="list">${(S.meta.versions || []).map((v) => {
      const done = b.versions.includes(v), busy = b.busy === v, o = own.get(v);
      return `<div class="item"><div class="row" style="flex-wrap:nowrap"><span style="flex:1;min-width:0"><b>${esc(v)}</b> <small style="color:var(--dim)">${esc(names[v] || '')}${o ? ` · ${o.books === 66 ? 'completa' : o.books + ' libros'}` : ''}</small></span>
        ${o ? `<button class="btn icon ghost" data-act="bible-del" data-v="${esc(v)}" title="Quitar" aria-label="Quitar ${esc(v)}">${I.trash}</button>` : done ? '<span class="lv-pill on">Lista sin internet</span>' : busy ? `<span class="lv-pill">Descargando… ${b.pct || 0}%</span>` : `<button class="btn sm" data-act="bible-dl" data-v="${esc(v)}" ${b.busy ? 'disabled' : ''}>Descargar</button>`}</div></div>`;
    }).join('')}</div>
    ${b.error ? `<p class="yt-last err">${esc(b.error)}</p>` : ''}
    <button class="btn" style="margin-top:12px" data-act="bible-up">${I.upload}Subir una Biblia</button>
    <p class="hint keep" style="margin-top:12px">Versión Biblia Libre © 2025 Jonathan Gallagher, licencia <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener">CC BY-SA 4.0</a>.</p>
  </div>`;
}
Actions['bible-dl'] = (d) => run('bible.download', { version: d.v }, 'Descargando la Biblia ' + d.v + '…');
Actions['bible-del'] = async (d) => {
  if (!(await confirmBox('Quitar la Biblia', `Se quita “${S.meta.versionNames[d.v] || d.v}” de EKKO. Los versículos que ya agregaste a los cultos no se borran.`, 'Quitar'))) return;
  run('bible.remove', { version: d.v }, 'Biblia quitada').catch(() => {});
};
Actions['bible-up'] = () => modal(`<h3>Subir una Biblia</h3>
    <p class="hint keep">Sirven las Biblias de MyBible, MySword y e-Sword, y los archivos XML, USFM, JSON, CSV o de texto, también en .zip. No sirven PDF ni Word.</p>
    <label class="field"><span>Archivo</span><input type="file" id="bb-file"></label>
    <div class="fields"><label class="field"><span>Nombre</span><input id="bb-name" placeholder="Nombre de la versión" maxlength="80"></label>
      <label class="field"><span>Sigla</span><input id="bb-abbr" placeholder="Ej.: RV60" maxlength="10" autocomplete="off"></label></div>
    <p class="hint keep">Se guarda solo en el computador de la iglesia. Sube textos que tu iglesia tenga permiso de usar.</p>
    <div class="notice" id="bb-err" role="alert" hidden></div>
    <div class="row end"><button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="bb-ok">Subir</button></div>`, (el, close) => {
  const q = (x) => el.querySelector(x), ok = q('#bb-ok'), err = (t) => { q('#bb-err').textContent = t; q('#bb-err').hidden = !t; };
  ok.onclick = async () => {
    const f = q('#bb-file').files[0];
    if (!f) return err('Elige el archivo de la Biblia.');
    if (!q('#bb-abbr').value.trim()) { err('Escribe una sigla corta, por ejemplo: RV60.'); return q('#bb-abbr').focus(); }
    err(''); ok.disabled = true; ok.textContent = 'Leyendo la Biblia…';
    const fd = new FormData(); fd.append('name', q('#bb-name').value); fd.append('abbr', q('#bb-abbr').value); fd.append('file', f);
    try {
      const r = await fetch('/api/bible', { method: 'POST', body: fd, headers: { 'x-ekko-token': ls.get('token') || '' } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'No se pudo subir el archivo.');
      for (const k of Object.keys(bibleCache)) delete bibleCache[k];
      if (j.part === 'completa') { ls.set('bibleVer', j.abbr); bible.version = j.abbr; ls.set('bible', bible); }
      if (el.isConnected || document.body.contains(ok)) close();
      toast(`${j.name} quedó lista: ${j.books} libros y ${j.verses.toLocaleString('es')} versículos.${j.part === 'incompleta' ? ' Le faltan libros.' : ''}`, 'ok');
    } catch (e) { err(e.message); ok.disabled = false; ok.textContent = 'Subir'; }
  };
});
function backupCard() {
  return `<div class="card">
    <h3>${I.save}Copia de seguridad</h3>
    <p class="hint keep">Todo en un solo archivo: configuración, logo, cámaras, canciones, cultos guardados, videos y fotos. Sirve para pasar EKKO a otro computador.</p>
    <div class="row">
      <a class="btn primary" href="/api/backup?token=${esc(ls.get('token') || '')}" download>${I.save}Descargar copia</a>
      <button class="btn" data-act="sys-restore">${I.upload || I.refresh}Restaurar una copia</button>
    </div>
  </div>`;
}
Object.assign(Actions, {
  'sys-obs': async () => { const r = await run('system.openObs'); toast(r?.opened ? 'Abriendo OBS…' : 'OBS ya estaba abierto', 'ok'); },
  'sys-startup': async (d, el) => {
    try { await send('system.startup', { on: el.checked }); toast(el.checked ? 'EKKO se abrirá solo al encender el computador' : 'Listo, ya no se abrirá solo', 'ok'); }
    catch (e) { el.checked = !el.checked; toast(e.message, 'err'); }
  },
  'sys-desktop': () => run('system.desktop', {}, 'Acceso directo “EKKO” creado en el escritorio'),
  'sys-restart': async () => { if (!(await confirmBox('Reiniciar EKKO', 'EKKO se cierra y se vuelve a abrir en unos segundos.', 'Reiniciar', false))) return; run('system.restart', {}, 'Reiniciando…'); },
  'sys-quit': async () => {
    if (!(await confirmBox('Cerrar EKKO', S.sys?.supervised ? 'EKKO se cierra del todo. Para volver a usarlo, ábrelo con el acceso directo.' : 'EKKO se cierra del todo.', 'Cerrar EKKO'))) return;
    run('system.quit');
  },
  'sys-restore': () => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.zip';
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      if (!(await confirmBox('Restaurar copia de seguridad', `Se reemplaza toda la configuración actual por la de “${f.name}”. Lo de ahora queda guardado en la carpeta data-antes-de-restaurar.`, 'Restaurar'))) return;
      toast('Subiendo la copia…');
      const fd = new FormData(); fd.append('file', f);
      try {
        const r = await fetch('/api/restore', { method: 'POST', body: fd, headers: { 'x-ekko-token': ls.get('token') || '' } });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || 'No se pudo restaurar.');
        if (j.restart) toast('Copia lista. EKKO se reinicia en unos segundos…', 'ok');
        else modal(`<h3>Copia lista</h3><p>Cierra EKKO y vuelve a abrirlo para terminar de restaurar.</p><div class="row end"><button class="btn primary" data-close>Entendido</button></div>`);
      } catch (e) { toast(e.message, 'err'); }
    };
    inp.click();
  },
});

// ================================================================== audio, revisión, secuencia, cultos guardados
const ST_ICON = { ok: '✓', warn: '!', fail: '✕' };
let sessionsCache = null, outputInfo = null, checkResult = null, lightResult = null, gfxResult = null, recInfo = null;
let netRunning = false, checkRunning = false;

// ---------- niveles de audio en vivo
let meterEls = new Map();
function collectMeters() { meterEls = new Map([...document.querySelectorAll('[data-meter]')].map((e) => [e.dataset.meter, e])); }
function onLevels(lv) {
  for (const [name, el] of meterEls) {
    const db = lv[name] ?? -60;
    const pct = Math.max(0, Math.min(100, ((db + 60) / 60) * 100));
    el.style.width = 100 - pct + '%';
    const num = el.parentElement.parentElement.querySelector('.db');
    if (num) num.textContent = db <= -59.9 ? '—' : db.toFixed(0) + ' dB';
  }
}

// ---------- alertas (en la app, nunca en la transmisión)
let shownAlerts = new Set();
let alertsOpen = false;
Actions['alerts-toggle'] = () => { alertsOpen = !alertsOpen; renderAlerts(); };
document.addEventListener('pointerdown', (e) => { if (alertsOpen && !e.target.closest('#alerts-bar')) { alertsOpen = false; renderAlerts(); } });
function renderAlerts() {
  const bar = $('#alerts-bar');
  if (!bar || !S) return;
  const list = S.alerts || [];
  // los avisos van en una campana flotante (abajo a la derecha) que se abre al tocarla: nunca tapan la pantalla
  const errors = list.filter((a) => a.level === 'error').length;
  if (!list.length) alertsOpen = false;
  const fresh = list.some((a) => !shownAlerts.has(a.id));
  bar.innerHTML = !list.length ? '' : `
    ${alertsOpen ? `<div class="alerts-pop"><div class="alerts-pop-head"><b>Avisos</b><button type="button" class="btn ghost sm" data-act="alerts-toggle">Cerrar</button></div>${list.map((a) => `<div class="alert ${a.level}"><b>${a.level === 'error' ? '⚠' : 'ℹ'}</b><span>${esc(a.text)}</span></div>`).join('')}</div>` : ''}
    <button type="button" class="alerts-bell ${errors ? 'error' : 'warn'}${fresh && !alertsOpen ? ' new' : ''}" data-act="alerts-toggle" aria-label="${list.length} aviso${list.length > 1 ? 's' : ''}" title="Avisos">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg><b>${list.length}</b></button>`;
  for (const a of list) if (!shownAlerts.has(a.id)) { if (a.level === 'error') { try { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([120, 60, 120]); } catch {} } }
  shownAlerts = new Set(list.map((a) => a.id));
}

const audioMeta = (name) => draft.audio.inputs[name] || {};
function setAudioMeta(name, patch) {
  draft.audio.inputs[name] = { ...audioMeta(name), ...patch };
  save('audio', 300);
}
const ROLE = [['mic', 'Micrófono'], ['music', 'Música / instrumentos'], ['other', 'Otro'], ['hidden', 'Ocultar']];
const VOICE_LV = [['off', 'Apagado'], ['soft', 'Suave'], ['medium', 'Medio'], ['strong', 'Fuerte']];

function mixerStrip(a, compact = false) {
  const m = audioMeta(a.name);
  const label = m.label || a.name;
  const n = esc(a.name);
  if (compact) return `<div class="strip compact"><div class="row" style="flex-wrap:nowrap"><b class="strip-name">${esc(label)}</b><span class="db"></span>
    <button class="btn sm mute-btn ${a.muted ? 'is-off' : ''}" data-act="audio-mute" data-name="${n}" aria-label="${a.muted ? 'Encender' : 'Apagar'} ${esc(label)}">${a.muted ? I.mute + 'Apagado' : I.mic + 'Encendido'}</button></div>
    <div class="meter"><b data-meter="${n}" style="width:100%"></b></div></div>`;
  return `<div class="strip ${a.muted ? 'muted' : ''}">
    <div class="row" style="flex-wrap:nowrap">
      <input data-act="audio-label" data-name="${n}" value="${esc(label)}" placeholder="${n}" style="flex:1;font-weight:800">
    </div>
    <button class="btn mute-btn big ${a.muted ? 'is-off' : ''}" data-act="audio-mute" data-name="${n}">${a.muted ? `${I.mute}Apagado · toca para encender` : `${I.mic}Encendido · toca para apagar`}</button>
    <small class="src">Fuente en OBS: ${n}</small>
    <div class="row" style="flex-wrap:nowrap;margin-top:12px"><div class="meter" style="flex:1"><b data-meter="${n}" style="width:100%"></b></div><span class="db">—</span></div>
    <label class="field" style="margin:12px 0 6px"><span>Volumen · <b data-vol-out="${n}">${a.volumeDb > -99 ? a.volumeDb.toFixed(1) : '-∞'} dB</b></span>
      <input type="range" min="-30" max="12" step="0.5" value="${Math.max(-30, a.volumeDb)}" data-audio-vol="${n}"></label>
    <div class="field" style="margin-bottom:10px"><span>Tipo</span><div class="seg">${ROLE.map(([v, l]) => `<button data-act="audio-role" data-name="${n}" data-val="${v}" class="${(m.role || 'other') === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    ${(m.role || 'other') !== 'music' ? `<div class="field" style="margin:0"><span>Mejorar voz</span><div class="seg">${VOICE_LV.map(([v, l]) => `<button data-act="audio-voice" data-name="${n}" data-val="${v}" class="${(m.voice || (a.voice ? 'soft' : 'off')) === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>` : ''}
  </div>`;
}

Views.audio = function () {
  const o = S.obs;
  if (!o.connected) return `<div class="notice"><b>OBS no está conectado.</b> Conéctalo en Ajustes para ver el audio.</div>`;
  const list = [...(S.audio || [])];
  const order = { mic: 0, music: 1, other: 2, hidden: 3 };
  list.sort((x, y) => (order[audioMeta(x.name).role || 'other'] - order[audioMeta(y.name).role || 'other']));
  const visible = list.filter((a) => audioMeta(a.name).role !== 'hidden');
  const hidden = list.filter((a) => audioMeta(a.name).role === 'hidden');
  return `
  <div class="row" style="margin-bottom:16px"><button class="btn sm ghost" data-act="audio-refresh">${I.refresh}Actualizar</button></div>
  <div class="mixer">${visible.map((a) => mixerStrip(a)).join('') || '<div class="empty">OBS no tiene fuentes de audio.</div>'}</div>
  ${hidden.length ? `<div class="section-title">Ocultas</div><div class="row">${hidden.map((a) => `<button class="btn sm" data-act="audio-role" data-name="${esc(a.name)}" data-val="other">${esc(audioMeta(a.name).label || a.name)} · mostrar</button>`).join('')}</div>` : ''}
  <div class="card" style="margin-top:18px;max-width:640px">
    <h3>${I.audio}Voz e imagen al mismo tiempo</h3>
    <p class="hint keep">Mira la vista previa mientras alguien aplaude o habla. Si se oye <b>antes</b> de que se muevan las manos o la boca, sube el número hasta que coincidan. Casi siempre queda entre 100 y 300 ms.</p>
    ${range('audio.syncMs', 'Retraso de la voz', 0, 1000, 20, FMT.ms)}
    <p class="hint" style="margin:0">Se aplica a los micrófonos en OBS al instante.</p>
  </div>`;
};

// ---------- perfiles de imagen
let looksTimer = null;
function scheduleLooks() {
  clearTimeout(looksTimer);
  looksTimer = setTimeout(() => { if (S.obs.connected) send('obs.applyLooks').catch(() => {}); }, 900);
}
function profilesCard() {
  const P = draft.profiles;
  const used = (id) => draft.cameras.filter((c) => (c.profileId || P[0]?.id) === id).length;
  return `<div class="card">
    <h3>${I.wand}Perfiles de imagen</h3>
    <p class="hint">Todas las cámaras usan <b>General</b> para verse iguales. Si tienes cámaras de marcas distintas, crea un perfil para cada marca y asígnalo abajo. Los cambios se aplican en OBS al instante.</p>
    <div class="grid two">${P.map((p, i) => `<div class="item">
      <div class="item-head"><input data-bind="profiles.${i}.name" value="${esc(p.name)}" style="flex:1;font-weight:800"><span class="pill">${used(p.id)} cám.</span>
        ${i > 0 ? `<button class="btn icon ghost" data-act="profile-del" data-i="${i}" title="Eliminar">${I.trash}</button>` : ''}</div>
      <div class="fields">
        ${range(`profiles.${i}.temperature`, 'Balance de blancos', -1, 1, 0.05, FMT.temp)}
        ${range(`profiles.${i}.brightness`, 'Brillo', -1, 1, 0.05, FMT.sgn)}
        ${range(`profiles.${i}.gamma`, 'Exposición de medios tonos', -1, 1, 0.05, FMT.sgn)}
        ${range(`profiles.${i}.contrast`, 'Contraste', -1, 1, 0.05, FMT.sgn)}
        ${range(`profiles.${i}.saturation`, 'Saturación', -1, 1, 0.05, FMT.sgn)}
        ${range(`profiles.${i}.sharpen`, 'Nitidez', 0, 1, 0.05, FMT.pct)}
        ${S.obs.filters?.denoise ? range(`profiles.${i}.denoise`, 'Reducción de ruido', 0, 1, 0.05, FMT.pct) : `<div class="field"><span>Reducción de ruido</span><small>No disponible en este OBS. Más luz en el lugar es la mejor forma de bajar el ruido.</small></div>`}
      </div>
      <div class="row"><button class="btn sm ghost" data-act="profile-reset" data-i="${i}">${I.refresh}Restablecer</button></div>
    </div>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn" data-act="looks-compare" ${S.obs.connected ? '' : 'disabled'}>${I.eye}Ver antes / después</button><button class="btn" data-act="profile-add">${I.plus}Nuevo perfil (otra marca de cámara)</button></div>
  </div>`;
}

// ---------- análisis de imagen (iluminación y rostro) en el navegador
const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
async function analyzeImage(src) {
  const img = await loadImg(src);
  const W = img.naturalWidth, H = img.naturalHeight;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, W, H).data;
  const GS = 16, gw = Math.ceil(W / GS), gh = Math.ceil(H / GS);
  const skin = new Float32Array(gw * gh), cnt = new Float32Array(gw * gh), cellL = new Float32Array(gw * gh);
  let sum = 0, sum2 = 0, blown = 0, crushed = 0, rs = 0, bs = 0, gs = 0, nn = 0;
  const zebra = ctx.createImageData(W, H), z = zebra.data;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    sum += y; sum2 += y * y;
    const px = p % W, py = (p / W) | 0;
    const stripe = ((px + py) >> 2) & 1;
    if (y >= 245) { blown++; if (stripe) { z[i] = 255; z[i + 1] = 40; z[i + 2] = 80; z[i + 3] = 220; } }
    else if (y <= 14) { crushed++; if (stripe) { z[i] = 60; z[i + 1] = 140; z[i + 2] = 255; z[i + 3] = 180; } }
    const cell = ((py / GS) | 0) * gw + ((px / GS) | 0);
    cnt[cell]++; cellL[cell] += y;
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b, cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    if (cb >= 77 && cb <= 127 && cr >= 137 && cr <= 173 && y > 45) skin[cell]++;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (y > 50 && y < 225 && mx - mn < 45) { rs += r; gs += g; bs += b; nn++; }
  }
  const n = W * H, mean = sum / n, std = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
  // mayor zona de piel = posible rostro / persona
  const mask = Array.from({ length: gw * gh }, (_, k) => cnt[k] && skin[k] / cnt[k] > 0.35);
  const seen = new Uint8Array(gw * gh);
  let best = null;
  for (let k = 0; k < mask.length; k++) {
    if (!mask[k] || seen[k]) continue;
    const stack = [k], cells = []; seen[k] = 1;
    while (stack.length) {
      const q = stack.pop(); cells.push(q);
      const qx = q % gw, qy = (q / gw) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = qx + dx, ny = qy + dy, nk = ny * gw + nx;
        if (nx >= 0 && ny >= 0 && nx < gw && ny < gh && mask[nk] && !seen[nk]) { seen[nk] = 1; stack.push(nk); }
      }
    }
    if (cells.length >= 3 && cells.length < mask.length * 0.35 && (!best || cells.length > best.length)) best = cells;
  }
  let face = null;
  if (best) {
    const xs = best.map((q) => q % gw), ys = best.map((q) => (q / gw) | 0);
    const fx = Math.min(...xs) * GS, fy = Math.min(...ys) * GS, fw = (Math.max(...xs) + 1) * GS - fx, fh = (Math.max(...ys) + 1) * GS - fy;
    const fmean = best.reduce((s, q) => s + cellL[q] / cnt[q], 0) / best.length;
    let fb = 0, ft = 0;
    for (let yy = fy; yy < Math.min(H, fy + fh); yy++) for (let xx = fx; xx < Math.min(W, fx + fw); xx++) {
      const i = (yy * W + xx) * 4; ft++;
      if (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] >= 245) fb++;
    }
    face = { x: fx / W, y: fy / H, w: fw / W, h: fh / H, mean: fmean, blown: fb / Math.max(1, ft) };
  }
  ctx.putImageData(zebra, 0, 0);
  return { src, zebra: c.toDataURL('image/png'), mean, std, blown: blown / n, crushed: crushed / n, rb: nn > n * 0.02 ? rs / Math.max(1, bs) : 1, gAvg: nn ? gs / nn : 0, face };
}

function lightAdvice(r) {
  const tips = [];
  const pct = (v) => (v * 100).toFixed(1) + '%';
  if (r.mean < 25) tips.push(['fail', 'La imagen está negra o casi negra', 'Revisa que la cámara esté encendida, sin tapa, y conectada.']);
  else if (r.mean < 70) tips.push(['warn', 'Imagen oscura', 'Aumenta la luz general o frontal. En la cámara sube la exposición/ISO poco a poco (el ISO alto agrega ruido).']);
  else if (r.mean > 185) tips.push(['warn', 'Imagen muy clara', 'Baja la exposición de la cámara o la intensidad de las luces.']);
  if (r.blown > 0.03) tips.push(['warn', `Zonas quemadas (${pct(r.blown)} en rojo)`, 'Baja la exposición o atenúa luces de fondo, ventanas o pantallas LED que se ven blancas.']);
  if (r.crushed > 0.15) tips.push(['warn', `Sombras muy profundas (${pct(r.crushed)} en azul)`, 'Agrega luz de relleno desde el lado opuesto a la luz principal o sube “Exposición de medios tonos” en el perfil.']);
  if (r.face) {
    if (r.face.blown > 0.06 || r.face.mean > 205) tips.push(['warn', 'Rostro sobreexpuesto', 'Baja la luz frontal, aléjala o difumínala (softbox, tela difusora). Evita luz directa dura.']);
    else if (r.face.mean < 85) tips.push(['warn', 'Rostro oscuro', 'Agrega una luz frontal a unos 45° del predicador, un poco por encima de los ojos.']);
    if (r.mean - r.face.mean > 45) tips.push(['warn', 'Contraluz', 'El fondo está más iluminado que el rostro: sube la luz frontal o baja la del fondo.']);
  } else tips.push(['info', 'No detecté un rostro', 'Si hay alguien en cámara, la luz puede ser muy baja o muy coloreada. La detección es aproximada.']);
  if (r.rb > 1.18) tips.push(['warn', 'Imagen amarillenta / cálida', 'Ajusta el balance de blancos en la cámara (preset tungsteno/3200K) o mueve “Balance de blancos” del perfil hacia frío.']);
  else if (r.rb < 0.85) tips.push(['warn', 'Imagen azulada / fría', 'Ajusta el balance de blancos en la cámara (preset luz día/5600K) o mueve “Balance de blancos” del perfil hacia cálido.']);
  if (r.std < 32 && r.mean > 40) tips.push(['warn', 'Imagen plana o lavada', 'Sube un poco el contraste en el perfil o agrega una luz de contra (detrás del predicador) para separarlo del fondo.']);
  if (!tips.some((t) => t[0] === 'warn' || t[0] === 'fail')) tips.unshift(['ok', 'La iluminación se ve bien', 'Exposición, color y contraste dentro de rangos recomendados.']);
  return tips;
}

const shotOf = async (source, width = 640) => 'data:image/jpeg;base64,' + (await send('obs.shot', { source, width })).split(',').pop();
const innerOf = (cam) => 'EKKO ▸ ' + cam.name;

// ---------- verificador de gráficos
function boxesIntersect(a, b) {
  const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)), y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  return x * y;
}
function gfxAdvice(res) {
  const out = [];
  const T = { x: 96, y: 54, w: 1728, h: 972 }; // zona segura de títulos (90%)
  const vertical = draft.stream.destinations.some((d) => d.enabled && d.vertical);
  const V = { x: 656, y: 0, w: 608, h: 1080 };
  for (const b of res.boxes) {
    const inside = b.x >= T.x && b.y >= T.y && b.x + b.w <= T.x + T.w && b.y + b.h <= T.y + T.h;
    if (!inside) out.push(['warn', `${b.name}: fuera de la zona segura`, 'Puede cortarse en televisores o en algunas apps. Acércalo al centro o reduce su tamaño.']);
    if (vertical) {
      const vin = b.x >= V.x && b.x + b.w <= V.x + V.w;
      if (!vin) out.push(['warn', `${b.name}: se corta en vertical`, 'Tienes plataformas verticales activas. Activa “Modo seguro para vertical” en Diseño.']);
    }
    if (res.face) {
      const f = res.face, fb = { x: f.x * 1920, y: f.y * 1080, w: f.w * 1920, h: f.h * 1080 };
      const inter = boxesIntersect(b, fb);
      if (inter > fb.w * fb.h * 0.12) out.push(['fail', `${b.name}: tapa el rostro`, 'Cambia la posición en Diseño (centrado / otra esquina) o ajusta el encuadre de esta cámara.']);
    }
  }
  if (!out.length) out.push(['ok', 'Todos los gráficos están en zonas seguras', res.face ? 'Y ninguno tapa el rostro detectado.' : 'No se detectó rostro para comparar.']);
  return out;
}

const tipList = (tips) => `<div class="tips">${tips.map(([s, t, d]) => `<div class="tip ${s}"><span class="ic">${s === 'ok' ? '✓' : s === 'fail' ? '✕' : s === 'info' ? 'i' : '!'}</span><div><b>${esc(t)}</b><small>${esc(d)}</small></div></div>`).join('')}</div>`;

function healthHtml() {
  const o = S.obs, s = o.stats || {}, sys = S.sys || {};
  const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) : '0.0');
  const cell = (v, l, bad) => `<div class="${bad ? 'bad' : ''}"><b>${v}</b><span>${l}</span></div>`;
  const relays = draft.stream.mode === 'multistream' ? S.ms.relays.filter((r) => r.state !== 'off') : [];
  return `<div class="health">
    ${cell(o.connected ? `${s.fps ?? '—'}<small>/${s.fpsTarget ?? 30}</small>` : '—', 'FPS reales / esperados', s.fps && s.fps < s.fpsTarget * 0.9)}
    ${cell(pct(s.renderSkipped, s.renderTotal) + '%', 'Descartados (render)', s.renderTotal && s.renderSkipped / s.renderTotal > 0.01)}
    ${cell(pct(s.encodeSkipped, s.encodeTotal) + '%', 'Descartados (codificador)', s.encodeTotal && s.encodeSkipped / s.encodeTotal > 0.01)}
    ${cell(o.streaming ? pct(s.netDropped, s.netTotal) + '%' : '—', 'Perdidos (red)', s.netTotal && s.netDropped / s.netTotal > 0.01)}
    ${cell((s.cpu ?? '—') + '%', 'CPU de OBS', s.cpu > 80)}
    ${cell(sys.gpu ? sys.gpu.util + '%' : '—', sys.gpu ? `GPU · ${sys.gpu.temp}°C` : 'GPU (solo NVIDIA)', sys.gpu && sys.gpu.util > 90)}
    ${cell((sys.memUsedPct ?? '—') + '%', `Memoria del PC (${sys.memTotalGB ?? '?'} GB)`, sys.memUsedPct > 90)}
    ${cell(o.streaming ? (s.kbps ? s.kbps + '<small> kbps</small>' : '…') : '—', s.reconnecting ? 'RECONECTANDO' : 'Bitrate enviado', s.reconnecting)}
  </div>
  ${relays.length ? `<div class="dest-mini" style="margin-top:14px">${relays.map((r) => { const d = draft.stream.destinations.find((x) => x.id === r.id) || {}; return `<div class="d"><span class="state-dot ${r.state}"></span>${esc(d.name || '')}${d.vertical ? ' <small style="color:var(--muted)">· vertical</small>' : ''}<span class="st">${STATE_LABEL[r.state]}${r.kbps ? ` · ${r.kbps} kbps` : ''}${r.retries ? ` · ${r.retries} reintento(s)` : ''}</span></div>`; }).join('')}</div>` : ''}
  <p class="hint" style="margin:12px 0 0">Si una plataforma se cae, EKKO reintenta solo cada pocos segundos. OBS también reconecta automáticamente.</p>`;
}

Views.review = function () {
  const o = S.obs, net = S.net;
  if (!sessionsCache) {}
  const camOpts = draft.cameras.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join('');
  const groups = checkResult ? [...new Set(checkResult.map((x) => x.group))] : [];
  return `
  <div class="grid two">
    <div>
      <div class="card">
        <h3>${I.check}Antes de salir en vivo <span class="tag"><button class="btn sm primary" data-act="check-run" ${checkRunning ? 'disabled' : ''}>${checkRunning ? 'Revisando…' : 'Revisar todo'}</button></span></h3>
        <p class="hint">Comprueba OBS, cámaras, audio, escenas, espacio, claves, conexión y grabación.</p>
        ${checkResult ? groups.map((g) => `<div class="section-title">${esc(g)}</div><div class="checks">${checkResult.filter((x) => x.group === g).map((x) => `<div class="check ${x.status}"><span class="ic">${ST_ICON[x.status]}</span><div><b>${esc(x.label)}</b><small>${esc(x.detail || '')}</small></div>${x.status !== 'ok' && x.fix ? `<button class="btn sm ghost" data-view="${x.fix}">Revisar</button>` : ''}</div>`).join('')}</div>`).join('') : '<div class="empty">Pulsa “Revisar todo” unos minutos antes del culto.</div>'}
      </div>

      <div class="card">
        <h3>${I.live}Salud de la transmisión</h3>
        <div id="health"></div>
      </div>

      <div class="card">
        <h3>${I.rec}Grabación local <span class="tag"><button class="btn sm ${o.recording ? 'danger' : ''}" data-act="rec" ${o.connected ? '' : 'disabled'}>${o.recording ? `${I.stop}Detener <span id="rec-time"></span>` : `${I.rec}Grabar`}</button></span></h3>
        <p class="hint">Guarda una copia del culto en este computador (formato de OBS, recomendado MKV o MP4 híbrido).</p>
        ${recInfo ? `<div class="row" style="margin-bottom:10px"><code class="url" style="flex:1">${esc(recInfo.dir || '—')}</code><span class="pill ${recInfo.freeGB != null && recInfo.freeGB < 20 ? 'warn' : 'ok'}"><span class="dot"></span>${recInfo.freeGB ?? '?'} GB libres</span></div>` : ''}
        <div class="row">
          <button class="btn" data-act="rec-pick" ${o.connected ? '' : 'disabled'}>${I.folder}Elegir carpeta…</button>
          <input id="rec-dir" placeholder="o escribe la ruta, ej. D:\\Grabaciones" style="flex:1;min-width:160px">
          <button class="btn" data-act="rec-set" ${o.connected ? '' : 'disabled'}>Usar</button>
        </div>
        <small style="color:var(--muted);display:block;margin-top:8px">“Elegir carpeta” abre la ventana en el computador donde corre EKKO.</small>
      </div>
    </div>

    <div>
      <div class="card">
        <h3>${I.stream}Prueba de red <span class="tag"><button class="btn sm primary" data-act="net-test" ${netRunning ? 'disabled' : ''}>${netRunning ? 'Probando… (≈15 s)' : 'Probar ahora'}</button></span></h3>
        <p class="hint">Mide tu internet de subida y estabilidad (solo cuando la pulsas) y recomienda resolución y bitrate según las plataformas activas.</p>
        ${net ? `<div class="health">
            <div><b>${net.upload}<small> Mbps</small></b><span>Subida</span></div>
            <div class="${net.stability < 70 ? 'bad' : ''}"><b>${net.stability}%</b><span>Estabilidad</span></div>
            <div class="${net.ping > 120 ? 'bad' : ''}"><b>${net.ping}<small> ms</small></b><span>Latencia (±${net.jitter})</span></div>
            <div class="${net.loss ? 'bad' : ''}"><b>${net.loss}%</b><span>Pérdida</span></div>
          </div>
          ${net.reach.length ? `<div class="dest-mini" style="margin-top:12px">${net.reach.map((r) => `<div class="d"><span class="state-dot ${r.ok ? 'live' : 'error'}"></span>${esc(r.name)}<span class="st">${r.ok ? `responde · ${r.ms} ms` : esc(r.error)}</span></div>`).join('')}</div>` : ''}
          <div class="reco ${net.rec.pick ? '' : 'bad'}">
            ${net.rec.pick ? `<div><small>Recomendado</small><b>${net.rec.pick.label} · ${net.rec.pick.kbps} kbps</b><small>${net.rec.horiz + net.rec.vert ? `Necesitas ~${net.rec.neededMbps} Mbps de ${net.upload} Mbps` : `Para 1 plataforma; activa tus destinos y vuelve a probar`}</small></div>
              <button class="btn sm primary" data-act="net-apply" data-w="${net.rec.pick.w}" data-h="${net.rec.pick.h}" data-k="${net.rec.pick.kbps}" ${o.connected ? '' : 'disabled'}>Aplicar en OBS</button>` : `<div><b>Tu internet no alcanza para todo lo activo</b></div>`}
          </div>
          ${net.rec.notes.length ? `<ul class="notes">${net.rec.notes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
          <small style="color:var(--muted)">Prueba hecha a las ${new Date(net.at).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}</small>`
        : '<div class="empty">Aún no has hecho una prueba.</div>'}
        ${outputInfo ? `<p class="hint" style="margin:12px 0 0">OBS ahora: salida ${outputInfo.outW}×${outputInfo.outH} a ${Math.round(outputInfo.fps)} fps${outputInfo.bitrate ? `, ${outputInfo.bitrate} kbps` : ' (modo Avanzado)'}.</p>` : ''}
      </div>

      <div class="card">
        <h3>${I.sun}Asistente de iluminación</h3>
        <p class="hint">Analiza la imagen y te dice qué ajustar. No cambia nada solo: tú decides.</p>
        <div class="row">${draft.cameras.length ? `<select id="light-cam" style="flex:1">${camOpts}</select>` : '<span style="color:var(--muted)">Agrega cámaras primero</span>'}<button class="btn primary" data-act="light-run" ${o.connected && draft.cameras.length ? '' : 'disabled'}>${I.search}Analizar</button></div>
        ${lightResult ? `<div class="analysis"><img src="${lightResult.src}"><img src="${lightResult.zebra}" class="zebra">${lightResult.face ? `<i class="facebox" style="left:${lightResult.face.x * 100}%;top:${lightResult.face.y * 100}%;width:${lightResult.face.w * 100}%;height:${lightResult.face.h * 100}%"></i>` : ''}</div>
          <div class="health" style="margin-top:10px"><div><b>${Math.round((lightResult.mean / 255) * 100)}%</b><span>Brillo general</span></div><div><b>${lightResult.face ? Math.round((lightResult.face.mean / 255) * 100) + '%' : '—'}</b><span>Brillo del rostro</span></div><div><b>${(lightResult.blown * 100).toFixed(1)}%</b><span>Quemado</span></div><div><b>${Math.round(lightResult.std)}</b><span>Contraste</span></div></div>
          ${tipList(lightAdvice(lightResult))}
          <div class="row" style="margin-top:12px"><button class="btn sm" data-view="cameras">${I.wand}Ajustar perfiles de imagen</button></div>` : ''}
      </div>

      <div class="card">
        <h3>${I.screen}Verificador de gráficos</h3>
        <p class="hint">Comprueba que logo, títulos y lowers estén en zonas seguras y no tapen el rostro.</p>
        <div class="row">${draft.cameras.length ? `<select id="gfx-cam" style="flex:1">${camOpts}</select>` : ''}<button class="btn primary" data-act="gfx-check" ${o.connected && draft.cameras.length ? '' : 'disabled'}>${I.search}Verificar</button></div>
        ${gfxResult ? `<div class="analysis safe"><img src="${gfxResult.src}">
            <i class="zone title"></i>${draft.stream.destinations.some((d) => d.enabled && d.vertical) ? '<i class="zone vert"></i>' : ''}
            ${gfxResult.face ? `<i class="facebox" style="left:${gfxResult.face.x * 100}%;top:${gfxResult.face.y * 100}%;width:${gfxResult.face.w * 100}%;height:${gfxResult.face.h * 100}%"></i>` : ''}
            ${gfxResult.boxes.map((b) => `<i class="gbox" style="left:${(b.x / 1920) * 100}%;top:${(b.y / 1080) * 100}%;width:${(b.w / 1920) * 100}%;height:${(b.h / 1080) * 100}%"><em>${esc(b.name)}</em></i>`).join('')}</div>
          ${tipList(gfxAdvice(gfxResult))}` : ''}
      </div>
    </div>
  </div>`;
};

// ---------- secuencia del culto
const SHOW_OPTS = [['preacher', 'Predicador'], ['sermon', 'Prédica'], ['custom', 'Texto'], ['announcements', 'Aviso'], ['socials', 'Redes']];
function sequenceEditor() {
  const steps = draft.sequence.steps;
  return `<div class="list">${steps.map((s, i) => `<div class="item">
    <div class="item-head"><span class="num">${i + 1}</span><input data-bind="sequence.steps.${i}.name" value="${esc(s.name)}" style="flex:1;font-weight:800">
      <button class="btn icon ghost" data-act="move" data-list="sequence.steps" data-i="${i}" data-dir="-1">${I.up}</button>
      <button class="btn icon ghost" data-act="move" data-list="sequence.steps" data-i="${i}" data-dir="1">${I.down}</button>
      <button class="btn icon ghost" data-act="del" data-list="sequence.steps" data-i="${i}">${I.trash}</button></div>
    <div class="row" style="margin-bottom:10px">${seg(`sequence.steps.${i}.type`, [['intro', 'Intro'], ['camera', 'Cámara'], ['moment', 'Video'], ['outro', 'Cierre']])}
      ${s.type === 'moment' ? `<select data-bind="sequence.steps.${i}.moment" style="flex:1;min-width:140px"><option value="">— Elige un video —</option>${draft.moments.map((m) => `<option value="${m.id}" ${s.moment === m.id ? 'selected' : ''}>${esc(m.title || m.name)}</option>`).join('')}</select>` : ''}
      ${s.type === 'camera' ? `<select data-bind="sequence.steps.${i}.camera" style="flex:1;min-width:140px"><option value="">Primera cámara</option>${draft.cameras.map((c) => `<option value="${c.id}" ${s.camera === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>` : ''}</div>
    ${s.type === 'camera' ? `<div class="field" style="margin-bottom:8px"><span>Mostrar al entrar (en orden)</span><div class="row" style="gap:6px">${SHOW_OPTS.map(([v, l]) => `<button class="btn sm ${(s.show || []).includes(v) ? 'on' : ''}" data-act="seq-show" data-i="${i}" data-val="${v}">${l}</button>`).join('')}</div></div>
      ${(s.show || []).includes('custom') ? input(`sequence.steps.${i}.text`, 'Texto', 'placeholder="¡Bienvenidos!"') : ''}` : ''}
    ${s.type !== 'outro' ? `<div class="fields">${input(`sequence.steps.${i}.minutes`, 'Pasar solo al siguiente después de (min, 0 = manual)', 'type="number" min="0" data-type="number"')}</div>` : '<small style="color:var(--muted)">Pregunta si quieres poner el cierre y luego termina la transmisión.</small>'}
  </div>`).join('')}</div>
  <button class="btn" style="margin-top:12px" data-act="seq-add">${I.plus}Agregar momento</button>`;
}

function sequenceRunner() {
  const steps = draft.sequence.steps, cur = S.live.step ?? -1;
  if (!steps.length) return '';
  const next = steps[cur + 1];
  return `<div class="card seq-card">
    <h3>${I.list}Orden del culto</h3>
    <div class="seq">${steps.map((s, i) => `<button class="seq-step ${i === cur ? 'on' : ''} ${i < cur ? 'done' : ''}" data-act="seq-go" data-i="${i}"><span class="num">${i + 1}</span>${esc(s.name)}${s.minutes ? `<small>${s.minutes}′</small>` : ''}</button>`).join('')}</div>
    ${next ? `<button class="btn primary go-live" style="margin-top:12px" data-act="seq-go" data-i="${cur + 1}">${I.play}Siguiente: ${esc(next.name)}</button>` : `<button class="btn ghost block" style="margin-top:12px" data-act="seq-reset">Reiniciar orden</button>`}
  </div>`;
}

function sessionsCard() {
  if (!sessionsCache) setTimeout(() => send('session.list').then((l) => { sessionsCache = l; lastViewHtml = ''; renderView(true); }).catch(() => {}));
  return `<div class="card">
    <h3>${I.folder}Cultos guardados</h3>
    <p class="hint">Prepara la prédica con anticipación (título, predicador, versículos, avisos y orden del culto) y guárdala en este computador para usarla o repetirla después.</p>
    <div class="row"><input id="session-name" placeholder="Ej. Domingo 19 oct · Fe que mueve montañas" style="flex:1;min-width:180px" value="${esc(draft.service.title !== 'Título de la prédica' ? draft.service.title : '')}"><button class="btn primary" data-act="session-save">${I.save}Guardar culto</button></div>
    ${(sessionsCache || []).length ? `<button class="btn block" style="margin-top:12px" data-act="sessions-open">${I.folder}Abrir un culto guardado · ${sessionsCache.length}</button>` : sessionsCache ? '<div class="empty" style="margin-top:12px">Aún no hay cultos guardados.</div>' : ''}
  </div>`;
}

// cultos guardados: en una ventana con buscador, para que no llenen la pantalla cuando haya muchos
function sessionsList(q = '') {
  const n = plain(q).trim();
  const list = [...(sessionsCache || [])].sort((x, y) => String(y.savedAt).localeCompare(String(x.savedAt)))
    .filter((s) => !n || plain([s.name, s.title, s.preacher].join(' ')).includes(n));
  return list.map((s) => `<div class="item"><div class="row" style="flex-wrap:nowrap">
      <div style="flex:1;min-width:0"><b>${esc(s.name)}</b><div style="color:var(--muted);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(s.preacher || '')} · ${s.verses} versículo(s) · ${new Date(s.savedAt).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })}</div></div>
      <button class="btn sm" data-act="session-load" data-file="${esc(s.file)}" data-name="${esc(s.name)}">Abrir</button>
      <button class="btn icon ghost" data-act="session-del" data-file="${esc(s.file)}" data-name="${esc(s.name)}">${I.trash}</button></div></div>`).join('') || '<div class="empty">No encontré ese culto.</div>';
}
function refreshSessionsList() { const box = document.getElementById('sess-list'); if (box) box.innerHTML = sessionsList(document.getElementById('sess-q')?.value || ''); }
Actions['sessions-open'] = () => sheet('Cultos guardados', `<input id="sess-q" placeholder="Buscar por nombre, prédica o predicador…" autocomplete="off" style="width:100%;margin-bottom:12px"><div class="list" id="sess-list" style="max-height:60vh;overflow:auto">${sessionsList()}</div>`, (el, close) => {
  el.querySelector('#sess-q').addEventListener('input', refreshSessionsList);
  el.addEventListener('click', (e) => { if (e.target.closest('[data-act="session-load"]')) setTimeout(close, 50); });
  setTimeout(() => el.querySelector('#sess-q')?.focus(), 50);
});

// ---------- acciones nuevas
Object.assign(Actions, {
  'audio-refresh': () => run('audio.refresh'),
  'audio-mute': (d) => { const a = S.audio.find((x) => x.name === d.name); run('audio.mute', { name: d.name, muted: !a?.muted }); },
  'audio-label': (d, el) => setAudioMeta(d.name, { label: el.value.trim() }),
  'audio-role': (d) => { setAudioMeta(d.name, { role: d.val }); lastViewHtml = ''; renderView(true); },
  'audio-voice': async (d) => {
    setAudioMeta(d.name, { voice: d.val });
    lastViewHtml = ''; renderView(true);
    await run('audio.voice', { name: d.name, level: d.val }, d.val === 'off' ? 'Mejora de voz apagada' : 'Mejora de voz aplicada en OBS');
  },
  'profile-add': () => { draft.profiles.push({ id: uid(), name: `Perfil ${draft.profiles.length + 1}`, brightness: 0, contrast: 0, saturation: 0, gamma: 0, temperature: 0, sharpen: 0.2, denoise: 0 }); save('profiles', 0); lastViewHtml = ''; renderView(true); },
  'profile-del': async (d) => {
    const p = draft.profiles[+d.i];
    if (!(await confirmBox('Eliminar perfil', `Las cámaras con "${p.name}" pasarán a usar "${draft.profiles[0].name}".`, 'Eliminar'))) return;
    draft.profiles.splice(+d.i, 1);
    draft.cameras.forEach((c) => { if (c.profileId === p.id) c.profileId = draft.profiles[0].id; });
    save('profiles', 0); save('cameras', 0); scheduleLooks(); lastViewHtml = ''; renderView(true);
  },
  'profile-reset': (d) => { Object.assign(draft.profiles[+d.i], { brightness: 0, contrast: 0, saturation: 0, gamma: 0, temperature: 0, sharpen: 0.2, denoise: 0 }); save('profiles', 0); scheduleLooks(); lastViewHtml = ''; renderView(true); },

  'check-run': async () => {
    checkRunning = true; lastViewHtml = ''; renderView(true);
    try { checkResult = await runChecklist(); } catch (e) { toast(e.message, 'err'); }
    checkRunning = false; lastViewHtml = ''; renderView(true);
  },
  'net-test': async () => {
    netRunning = true; lastViewHtml = ''; renderView(true);
    try { await send('net.test'); toast('Prueba de red lista', 'ok'); } catch (e) { toast(e.message, 'err'); }
    netRunning = false;
    outputInfo = await send('obs.outputInfo').catch(() => outputInfo);
    lastViewHtml = ''; renderView(true);
  },
  'net-apply': async (d) => {
    try {
      const res = await send('obs.applyOutput', { width: +d.w, height: +d.h, bitrate: +d.k });
      modal(`<h3>Ajustes aplicados</h3><div class="log">${res.map(esc).join('\n')}</div><div class="row end" style="margin-top:16px"><button class="btn primary" data-close>Listo</button></div>`);
      outputInfo = await send('obs.outputInfo').catch(() => outputInfo); lastViewHtml = ''; renderView(true);
    } catch (e) { toast(e.message, 'err'); }
  },
  'rec-pick': async () => { toast('Se abrió la ventana de carpetas en el computador de EKKO'); try { const r = await send('rec.pickDir'); if (r) { recInfo = r; toast('Carpeta de grabación actualizada', 'ok'); lastViewHtml = ''; renderView(true); } } catch (e) { toast(e.message, 'err'); } },
  'rec-set': async () => { const dir = $('#rec-dir').value.trim(); if (!dir) return; try { recInfo = await send('rec.setDir', { dir }); toast('Carpeta de grabación actualizada', 'ok'); lastViewHtml = ''; renderView(true); } catch (e) { toast(e.message, 'err'); } },
  'light-run': async () => {
    const cam = draft.cameras[+$('#light-cam').value];
    try { lightResult = await analyzeImage(await shotOf(innerOf(cam), 960)); lastViewHtml = ''; renderView(true); }
    catch (e) { toast(e.message.includes('OBS') ? e.message : 'No se pudo capturar la cámara. ¿Pulsaste “Aplicar en OBS”?', 'err'); }
  },
  'gfx-check': async () => {
    const cam = draft.cameras[+$('#gfx-cam').value];
    try {
      const [m, src] = await Promise.all([send('gfx.measure'), shotOf(innerOf(cam), 960)]);
      const a = await analyzeImage(src);
      gfxResult = { ...m, src, face: a.face };
      lastViewHtml = ''; renderView(true);
    } catch (e) { toast(e.message, 'err'); }
  },

  'seq-show': (d) => {
    const s = draft.sequence.steps[+d.i];
    s.show = s.show || [];
    s.show = s.show.includes(d.val) ? s.show.filter((x) => x !== d.val) : [...s.show, d.val];
    save('sequence', 0); lastViewHtml = ''; renderView(true);
  },
  'seq-add': () => { draft.sequence.steps.splice(Math.max(0, draft.sequence.steps.length - 1), 0, { id: uid(), name: 'Nuevo momento', type: 'camera', camera: '', show: [], text: '', minutes: 0 }); save('sequence', 0); lastViewHtml = ''; renderView(true); },
  'seq-go': (d) => {
    const i = +d.i, st = draft.sequence.steps[i];
    if (st?.type === 'outro' && S.obs.streaming) return endFlow(() => run('seq.go', { index: i }));
    run('seq.go', { index: i });
  },
  'seq-reset': () => run('seq.reset'),

  'session-save': async () => {
    const name = $('#session-name').value.trim();
    try { await send('session.save', { name }); sessionsCache = await send('session.list'); toast('Culto guardado en este computador', 'ok'); lastViewHtml = ''; renderView(true); } catch (e) { toast(e.message, 'err'); }
  },
  'session-load': async (d) => {
    if (!(await confirmBox('Abrir culto guardado', `Se cargará "${d.name}": prédica, predicador, versículos, avisos y orden del culto actuales se reemplazan.`, 'Abrir', false))) return;
    try { for (const k of ['service', 'verses', 'announcements', 'sequence']) dirty.delete(k); await send('session.load', { file: d.file }); toast(`"${d.name}" cargado`, 'ok'); } catch (e) { toast(e.message, 'err'); }
  },
  'session-del': async (d) => { const fromList = !!document.getElementById('sess-list'); if (!(await confirmBox('Eliminar culto guardado', d.name, 'Eliminar'))) return; await run('session.delete', { file: d.file }); sessionsCache = await send('session.list'); lastViewHtml = ''; renderView(true); if (fromList && sessionsCache.length) Actions['sessions-open'](); },
});

// Lista de comprobación: servidor + revisión de imagen de cada cámara en el navegador
async function runChecklist() {
  const items = await send('check.run', { record: ls.get('rec', false) });
  if (S.obs.connected) {
    for (const cam of draft.cameras) {
      if (!S.obs.scenes.includes(innerOf(cam))) continue;
      try {
        const r = await analyzeImage(await shotOf(innerOf(cam), 320));
        const st = r.mean < 25 ? 'fail' : r.mean < 60 || r.blown > 0.06 ? 'warn' : 'ok';
        items.push({ group: 'Cámaras', label: cam.name, status: st, detail: r.mean < 25 ? 'Sin imagen (negra)' : r.mean < 60 ? 'Muy oscura' : r.blown > 0.06 ? 'Zonas quemadas' : 'Imagen correcta', fix: 'review' });
      } catch { items.push({ group: 'Cámaras', label: cam.name, status: 'fail', detail: 'No se pudo capturar', fix: 'cameras' }); }
    }
  }
  return items;
}

// el refresco liviano de indicadores también actualiza la salud
const _renderStatus = renderStatus;
renderStatus = function () { _renderStatus(); renderAlerts(); };

// datos que se cargan al entrar a una pestaña
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-view]');
  if (!b) return;
  const v = b.dataset.view;
  if (v === 'review' && S?.obs.connected) {
    send('obs.outputInfo').then((r) => { outputInfo = r; lastViewHtml = ''; renderView(true); }).catch(() => {});
    send('rec.getDir').then((r) => { recInfo = r; lastViewHtml = ''; renderView(true); }).catch(() => {});
  }
  if (v === 'service') sessionsCache = null;
});

// volumen en vivo (con freno para no saturar OBS)
let volTimer = null;
$('#view').addEventListener('input', (e) => {
  const n = e.target.dataset.audioVol;
  if (!n) return;
  const v = Number(e.target.value);
  const out = document.querySelector(`[data-vol-out="${CSS.escape(n)}"]`);
  if (out) out.textContent = v.toFixed(1) + ' dB';
  clearTimeout(volTimer);
  volTimer = setTimeout(() => send('audio.volume', { name: n, db: v }).catch(() => {}), 80);
});

// ================================================================== modo sencillo (pantalla principal)
const isSimple = () => ls.get('mode', 'simple') === 'simple';

// Una sola indicación clara de qué hacer ahora
function simpleInstruction() {
  const o = S.obs;
  if (S._offline) return ['err', 'Se perdió la conexión. Revisa que EKKO siga abierto en el computador.'];
  if (!o.connected) return ['err', o.error && /contraseña/i.test(o.error) ? o.error : 'Abre el programa OBS en el computador y espera unos segundos.'];
  if (!draft.cameras.length) return ['warn', 'Falta configurar las cámaras. Toca “Modo técnico” y luego “Cámaras”.'];
  if (draft.cameras.some((c) => !o.scenes.includes('EKKO · ' + c.name))) return ['warn', 'Falta preparar las cámaras. Toca “Modo técnico”, luego “Cámaras” y “Aplicar en OBS”.'];
  if (!draft.stream.destinations.some((d) => d.enabled && d.key)) return ['warn', 'Falta decir a dónde transmitir. Toca “Modo técnico” y luego “Transmisión”.'];
  const err = (S.alerts || []).find((a) => a.level === 'error') || (S.alerts || [])[0];
  if (err) return [err.level === 'error' ? 'err' : 'warn', err.text];
  if (S.live.testSignal && o.streaming) return ['warn', 'Señal de prueba: revisa la vista previa en YouTube o Facebook. Cuando esté bien, toca “Salir en vivo”.'];
  if (S.live.ending) return ['ok', 'Se está mostrando el cierre. La transmisión terminará sola.'];
  if (S.live.mode === 'moment') return ['ok', 'Se está mostrando un video. Cuando termine, vuelve sola a la cámara.'];
  if (o.streaming) {
    const next = draft.sequence.steps[(S.live.step ?? -1) + 1];
    return ['ok', next ? `Estás en vivo. Cuando sigas, toca “${next.name}”.` : 'Estás en vivo. Cuando acabe el culto, toca “Terminar”.'];
  }
  return ['ok', 'Todo listo. Cuando quieras, toca “Empezar”.'];
}

Views.simple = function () {
  const o = S.obs, L = S.live, streaming = o.streaming;
  const steps = draft.sequence.steps, si = L.step ?? -1;
  const nextName = steps[si + 1]?.name || (steps.length ? 'Terminar' : 'Cámaras');
  const [kind, text] = simpleInstruction();
  const onScreen = L.lower ? L.lower.title : L.socials ? 'Redes sociales' : null;
  return `${lvRibbons()}
  <div class="simple lv-simple">
    <div class="lv-simple-head">
      <span class="brand"><img class="brand-mark" src="icons/icon.svg" alt="">EKKO</span>
      ${streaming ? `<span class="lv-live"><i></i>En vivo <span id="badge-time"></span></span>` : `<span class="lv-off">Fuera del aire</span>`}
    </div>
    <p class="lv-say ${kind}">${esc(text)}</p>
    ${!streaming && (S.profiles?.list || []).some((p) => !p.draft) ? `<button class="lv-profile" data-act="sheet" data-sheet="profiles"><span>Evento de hoy</span><b>${esc(activeProfile()?.name || 'Elegir')}</b><em>Cambiar</em></button>` : ''}
    <div class="monitor lv-monitor">
      <img id="monitor-img" class="hidden" alt="">
      <div class="ph" id="monitor-ph">${o.connected ? '' : 'Sin imagen'}</div>
      <span class="lv-monitor-label">Esto ve la gente</span>
      ${o.connected ? photoBtn() : ''}
    </div>
    ${testSignalBanner(true)}
    ${momentBanner(true)}
    ${L.mode === 'moment' || L.testSignal ? '' : `
      <div class="lv-now-s">
        <span class="lv-kicker">${streaming ? 'Ahora' : 'Listo para empezar'}</span>
        <h1 class="lv-title">${esc(streaming ? lvNow() : draft.church.name)}</h1>
      </div>
      ${!streaming
        ? `<button type="button" class="lv-next lv-next-start" data-act="service-start" ${o.connected ? '' : 'disabled'}><span><small>TOCA PARA</small>Empezar</span><span class="lv-next-play">${I.playRound}</span></button>`
        : `<button type="button" class="lv-next" data-act="simple-next"><span><small>SIGUIENTE</small>${esc(nextName)}</span><span class="lv-next-play">${I.playRound}</span></button>`}`}
    ${onScreen ? `<div class="lv-onscreen on"><span>En pantalla: <em>${esc(onScreen)}</em></span><button class="btn ghost" data-act="clear">Quitar</button></div>` : ''}
    ${verseStepper(true)}
    ${projBar(true)}
    <div class="lv-tiles">
      <button type="button" class="lv-tile" data-act="sheet" data-sheet="cams">${I.cams}Cámaras</button>
      <button type="button" class="lv-tile" data-act="sheet" data-sheet="verses">${I.service}Versículos</button>
      <button type="button" class="lv-tile" data-act="sheet" data-sheet="texts">${I.title}Textos</button>
      <button type="button" class="lv-tile" data-act="sheet" data-sheet="songs">${ICONS.music}Alabanzas</button>
      <button type="button" class="lv-tile" data-act="sheet" data-sheet="moments">${I.intro}Videos</button>
      <button type="button" class="lv-tile" data-act="sheet" data-sheet="projector">${I.screen}Proyector</button>
      ${S.yt?.connected ? `<button type="button" class="lv-tile" data-act="chat-sheet">${ICONS.users}Comentarios${(S.chat?.messages || []).some((m) => m.prayer) ? ' 🙏' : ''}</button>` : ''}
    </div>
    ${(streaming && !L.testSignal) || o.recording ? `<button type="button" class="lv-share-big" data-act="clip-mark">${I.mark}Marcar este momento</button>` : ''}
    ${streaming && !L.testSignal ? `<button type="button" class="lv-share-big" data-act="share-live">${I.share}Compartir el enlace del en vivo</button><button type="button" class="lv-end lv-end-big" data-act="service-stop">Terminar transmisión</button>` : ''}
    ${!streaming && o.connected ? `<button class="s-tech" data-act="test-start" style="color:var(--blue-text)">${I.eye}Probar primero en YouTube o Facebook</button>` : ''}
    <button class="s-tech" data-act="mode" data-mode="tech">${I.settings}Modo técnico</button>
    <div class="panca-foot"><a class="panca" href="https://panca.studio" target="_blank" rel="noopener">Hecho por PANCA STUDIO</a></div>
  </div>`;
};

// ------------------------------------------------------------------ piezas del diseño "En vivo"
// Momento actual del culto (o la cámara al aire si no hay orden)
function lvNow() {
  const steps = draft.sequence.steps, st = steps[S.live.step ?? -1];
  if (S.live.mode === 'intro') return st?.name || 'Antes de comenzar';
  if (S.live.mode === 'outro') return 'Cierre';
  if (st) return st.name;
  const cur = S.obs.currentScene || '';
  return cur.startsWith('EKKO · ') ? cur.slice(7) : cur || 'En espera';
}
function lvOnAir() {
  if (S.obs.streaming && S.live.testSignal) return `<div class="lv-onair test"><i></i><b>Señal de prueba</b><span>no publicada</span></div>`;
  return S.obs.streaming
    ? `<div class="lv-onair"><i></i><b>Transmitiendo</b><span id="badge-time"></span></div>`
    : `<div class="lv-onair off"><i></i><b>Fuera del aire</b></div>`;
}
const joinNames = (a) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]);
function lvHealth() {
  const [kind, text] = simpleInstruction();
  const A = S.alerts || [];
  const has = (re) => A.some((a) => re.test(a.id));
  const on = draft.stream.destinations.filter((d) => d.enabled);
  const names = on.map((d) => d.name);
  const dots = [
    ['Internet', !has(/^(net|reconnect)$/)],
    ['Sonido', !has(/^mic-/)],
    [names.length ? joinNames(names) : 'Sin plataformas', names.length > 0 && on.every((d) => d.key) && !has(/^relay-/)],
  ];
  const say = isSimple() ? text : text.replace(/Toca “Modo técnico”,? luego /, 'Ve a ').replace(/Toca “Modo técnico” y luego /, 'Ve a ');
  return `<p class="lv-health"><span class="lv-say-inline ${kind}">${esc(say)}</span>${dots.map(([l, ok]) => `<span class="lv-dot ${ok ? 'ok' : 'bad'}"><i></i>${esc(l)}</span>`).join('')}</p>`;
}
// Pasaje de varios versículos: se pasan uno a uno mientras el pastor lee
Object.assign(I, {
  left: sv('<path d="M15 5l-7 7 7 7"/>'),
  right: sv('<path d="M9 5l7 7-7 7"/>'),
});
// canción que está en el proyector (id) o null
function projSongId() {
  const P = S.proj, lp = P?.livePayload || {};
  if (!P?.live || lp.kind !== 'song') return null;
  return P.data.lists.flatMap((l) => l.items).find((x) => x.id === lp.itemId)?.ref || null;
}
// misma canción en el proyector y en la transmisión: van juntas con un solo control (el del proyector)
const songLinked = () => (S.live.lower?.kind === 'lyric' && !!S.live.lower.songId && projSongId() === S.live.lower.songId) || (S.live.lower?.kind === 'verse' && !!S.verseLinked);
function verseStepper(big = false) {
  const L = S.live.lower;
  if (!L || !['verse', 'lyric'].includes(L.kind) || !(L.parts > 1) || songLinked()) return '';
  return `<div class="vstep ${big ? 'big' : ''}">
    <button class="btn" data-act="verse-step" data-dir="-1" ${L.part <= 0 ? 'disabled' : ''}>${I.left}Anterior</button>
    <span>${L.part + 1} de ${L.parts}</span>
    <button class="btn primary" data-act="verse-step" data-dir="1" ${L.part >= L.parts - 1 ? 'disabled' : ''}>Siguiente${I.right}</button>
  </div>${L.kind === 'lyric' ? `<button class="btn ghost block" data-act="stanzas-lyric" style="margin-top:8px">${I.list}Ver todas las estrofas</button>` : ''}`;
}
Actions['verse-step'] = (d) => run('gfx.verseStep', { dir: Number(d.dir) || 1 });
// proyectar una alabanza desde En vivo: la abre y muestra la primera diapositiva (el proyector se abre solo si hace falta)
Actions['pj-song-project'] = async (d) => {
  try {
    const itemId = await send('proj.openItem', { kind: 'song', ref: d.id });
    await projShow({ itemId, slide: 0 });
  } catch (e) { toast(e.message, 'err'); }
};
// desde En vivo una alabanza sale en las dos partes a la vez: proyector y transmisión (van juntas)
Actions['song-show'] = async (d) => {
  const L = S.live.lower;
  const onStream = L?.kind === 'lyric' && L.songId === d.id, onProj = projSongId() === d.id;
  try {
    if (onStream || onProj) { await send(onStream ? 'gfx.hideLower' : 'proj.clear'); return; } // tocarla otra vez la quita de las dos
    const itemId = await send('proj.openItem', { kind: 'song', ref: d.id });
    await projShow({ itemId, slide: 0 });
    await send('gfx.lower', { kind: 'lyric', data: { songId: d.id, part: 0 }, seconds: null });
  } catch (e) { toast(e.message, 'err'); }
};
Actions['lyric-show'] = (d) => {
  const L = S.live.lower;
  if (L?.kind === 'lyric' && L.songId === d.id) return run('gfx.hideLower');
  run('gfx.lower', { kind: 'lyric', data: { songId: d.id, part: 0 }, seconds: null });
};

// las cintas de luz ahora son el fondo de toda la app (index.html)
function lvRibbons() { return ""; }

function lvCross() {
  return `<svg class="lv-cross" aria-hidden="true" viewBox="0 0 200 260">
    <defs><linearGradient id="lvcv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4aa8ff" stop-opacity="0"></stop><stop offset=".35" stop-color="#4aa8ff" stop-opacity=".2"></stop><stop offset="1" stop-color="#1a3cff" stop-opacity="0"></stop></linearGradient><linearGradient id="lvch" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4aa8ff" stop-opacity="0"></stop><stop offset=".5" stop-color="#4aa8ff" stop-opacity=".18"></stop><stop offset="1" stop-color="#4aa8ff" stop-opacity="0"></stop></linearGradient></defs>
    <rect x="92" y="0" width="16" height="260" rx="8" fill="url(#lvcv)"></rect><rect x="20" y="78" width="160" height="16" rx="8" fill="url(#lvch)"></rect></svg>`;
}
I.playRound = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5c0-1 1.1-1.6 2-1.1l9 5.6c.8.5.8 1.6 0 2.1l-9 5.6c-.9.5-2-.1-2-1.1z" fill="currentColor"></path></svg>';

// Hojas grandes: se abren, tocas una opción y se cierran solas
function sheet(title, body, onMount) {
  return modal(`<div class="sheet-head"><h3>${esc(title)}</h3><button class="btn ghost" data-close>Cerrar</button></div>${body}`, (el, close) => { el.querySelector('.modal').classList.add('sheet'); onMount?.(el, close); });
}
function bindSheet(el, close, fn) {
  el.querySelectorAll('[data-pick]').forEach((b) => (b.onclick = () => { close(); fn(b.dataset.pick); }));
}
const SHEETS = {
  cams() {
    const cur = S.obs.currentScene;
    const all = [...draft.cameras, ...(draft.layouts || [])];
    sheet('Cámaras', `<div class="s-list">${all.map((c, i) => `<button class="s-option ${cur === 'EKKO · ' + c.name ? 'on' : ''}" data-pick="${i}"><span class="num">${i + 1}</span>${esc(c.name)}</button>`).join('') || '<div class="empty">No hay cámaras configuradas.</div>'}</div>`,
      (el, close) => bindSheet(el, close, (i) => { const c = all[+i]; run('obs.scene', { scene: 'EKKO · ' + c.name }); }));
  },
  verses() {
    const L = S.live.lower;
    // primero buscar en la Biblia (grande y arriba); debajo, los versículos preparados para hoy
    sheet('Versículos', `
      ${L && L.kind === 'verse' ? `<button class="s-option danger" data-pick="__hide">${I.eyeoff}Quitar el versículo de la pantalla</button>` : ''}
      <div class="s-search big"><label for="s-ref">Buscar en la Biblia</label><input id="s-ref" placeholder="Ej.: Juan 3:16" autocomplete="off" enterkeyhint="search">
        <div class="s-search-row"><select id="s-ver" aria-label="Versión de la Biblia">${S.meta.versions.map((v) => `<option value="${v}" ${bibleVer() === v ? 'selected' : ''}>${v}</option>`).join('')}</select><button class="btn primary" id="s-find">Mostrar</button></div></div>
      ${draft.verses.length ? '<h4 class="s-sub">Preparados para hoy</h4>' : ''}
      <div class="s-list">${draft.verses.map((v) => `<button class="s-option ${L && L.kind === 'verse' && L.verseId === v.id ? 'on' : ''}" data-pick="${v.id}"><b>${esc(v.ref)}</b><small>${esc(v.text)}</small></button>`).join('')}</div>`,
      (el, close) => {
        bindSheet(el, close, (id) => (id === '__hide' ? run('gfx.hideLower') : run('gfx.lower', { kind: 'verse', data: { id }, seconds: ls.get('verseHide', 0) || null, proj: true })));
        const find = async () => {
          const ref = el.querySelector('#s-ref').value.trim();
          if (!ref) return;
          try {
            const version = el.querySelector('#s-ver').value;
            ls.set('bibleVer', version);
            const v = await send('bible.lookup', { ref, version });
            close();
            run('gfx.lower', { kind: 'verse', data: v, seconds: ls.get('verseHide', 0) || null, proj: true });
          } catch (e) { toast(e.message, 'err'); }
        };
        el.querySelector('#s-find').onclick = find;
        el.querySelector('#s-ref').onkeydown = (e) => { if (e.key === 'Enter') find(); };
      });
  },
  texts() {
    const s = draft.service;
    const opts = [
      ['preacher', 'Nombre del predicador', s.preacher],
      ['sermon', 'Título de la prédica', s.title],
      ...(draft.people || []).filter((p) => p.name).map((p) => ['p:' + p.id, p.name, p.role]),
      ['socials', 'Redes sociales', draft.socials.filter((x) => x.enabled).map((x) => x.handle).join(' · ')],
      ...draft.announcements.map((a) => ['a:' + a.id, a.title, a.text]),
    ];
    sheet('Textos en pantalla', `<div class="s-list">${opts.map(([k, t, d]) => `<button class="s-option" data-pick="${esc(k)}"><b>${esc(t)}</b>${d ? `<small>${esc(d)}</small>` : ''}</button>`).join('')}</div>`,
      (el, close) => bindSheet(el, close, (k) => {
        if (k === 'socials') return run('gfx.socials', { seconds: draft.automations.socials.duration });
        if (k.startsWith('a:')) return run('gfx.lower', { kind: 'announcement', data: { id: k.slice(2) }, seconds: hideSecs() || 12 });
        if (k.startsWith('p:')) return run('gfx.lower', { kind: 'person', data: { id: k.slice(2) }, seconds: hideSecs() || 12 });
        run('gfx.lower', { kind: k, seconds: hideSecs() || 12 });
      }));
  },
  // letras de alabanza en la transmisión (modo sencillo)
  songs() {
    const L = S.live.lower;
    const songs = S.proj?.data.songs || [];
    sheet('Alabanzas', `
      ${L?.kind === 'lyric' ? `<button class="s-option danger" data-pick="__hide">${I.eyeoff}Quitar la letra de la pantalla</button>` : ''}
      <div class="song-sheet">${songs.length ? liveSongsPanel() : '<div class="empty">Aún no hay canciones. Créalas en Modo técnico → Proyección.</div>'}</div>
      <p class="pj-note">“Mostrar” la pone en la pantalla de la iglesia y en el video a la vez. Luego pásala con los botones grandes.</p>`,
    (el, close) => {
      bindSheet(el, close, (id) => id === '__hide' && run('gfx.hideLower'));
      el.addEventListener('click', (e) => { if (e.target.closest('[data-act]')) setTimeout(close, 50); });
    });
  },
};

SHEETS.moments = () => {
  sheet('Videos y fotos', `<div class="s-list">${draft.moments.filter((m) => m.src).map((m) => `<button class="s-option" data-pick="${m.id}"><b>${esc(m.name)}</b><small>${m.type === 'image' ? 'Foto' : 'Video'}</small></button>`).join('') || '<div class="empty">No hay videos preparados. Agrégalos en Modo técnico → Culto.</div>'}</div>`,
    (el, close) => bindSheet(el, close, (id) => run('moment.play', { id })));
};

Object.assign(Actions, {
  sheet: (d) => SHEETS[d.sheet]?.(),
  mode: (d) => { ls.set('mode', d.mode); if (d.mode === 'tech') { view = 'live'; ls.set('view', 'live'); } lastViewHtml = ''; renderNav(); renderView(true); $('#view').scrollTop = 0; history.pushState({ ekko: 'view', view, mode: d.mode }, ''); },
  'simple-next': () => {
    const steps = draft.sequence.steps, i = (S.live.step ?? -1) + 1;
    if (!steps[i]) return run('service.live');
    Actions['seq-go']({ i });
  },
  wizard: () => openWizard(0),
});

// ================================================================== asistente de primera vez
let wiz = null;
const WIZ_PLATFORMS = ['youtube', 'facebook', 'instagram', 'tiktok'];
const isVideoKind = (k) => !/browser_source|text_|image_source|color_source|slideshow|wasapi|coreaudio|pulse|alsa|scene/.test(k);

const WIZ_STEPS = [
  {
    title: 'Bienvenido a EKKO',
    body: () => `<img src="brand/ekko-logo.png" class="wiz-logo" alt="EKKO"><p class="wiz-lead">Vamos a dejar todo listo para transmitir los cultos. Son unos pocos pasos.</p>`,
    next: 'Empezar',
  },
  {
    title: '¿Cómo se llama tu iglesia?',
    body: () => `<label class="field"><span>Nombre de la iglesia</span><input id="w-name" value="${esc(draft.church.name === 'Mi Iglesia' ? '' : draft.church.name)}" placeholder="Iglesia Cristiana Vida Nueva"></label>
      <div class="field"><span>Logo (opcional)</span><div class="row"><div class="logo-prev">${draft.church.logo ? `<img src="${esc(draft.church.logo)}">` : ''}</div><label class="btn">${I.upload}${draft.church.logo ? 'Cambiar logo' : 'Subir logo'}<input type="file" class="hidden" accept="image/*" id="w-logo"></label></div></div>`,
    mount: (el) => {
      el.querySelector('#w-logo').onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        const fd = new FormData(); fd.append('file', f);
        try {
          const r = await fetch('/api/upload', { method: 'POST', body: fd, headers: { 'x-ekko-token': ls.get('token') || '' } });
          const j = await r.json(); if (!r.ok) throw new Error(j.error);
          draft.church.name = el.querySelector('#w-name').value.trim() || draft.church.name;
          draft.church.logo = j.url; await send('config.save', { section: 'church', value: draft.church });
          renderWizard();
        } catch (err) { toast(err.message, 'err'); }
      };
    },
    save: async (el) => {
      const name = el.querySelector('#w-name').value.trim();
      if (!name) return 'Escribe el nombre de la iglesia.';
      draft.church.name = name;
      await send('config.save', { section: 'church', value: draft.church });
    },
  },
  {
    title: 'Elige un PIN',
    body: () => `<p class="wiz-lead">Con este PIN los celulares podrán controlar la transmisión. Usa de 4 a 8 números que la iglesia recuerde.</p>
      <input id="w-pin" inputmode="numeric" maxlength="8" class="wiz-pin" value="${esc(draft.security.pin)}">`,
    save: async (el) => {
      const pin = el.querySelector('#w-pin').value.trim();
      if (!/^\d{4,8}$/.test(pin)) return 'Escribe un PIN de 4 a 8 números.';
      draft.security.pin = pin;
      await send('config.save', { section: 'security', value: draft.security });
    },
  },
  {
    title: 'Conectar con OBS',
    body: () => S.obs.connected
      ? `<div class="wiz-ok">${I.check}OBS está conectado.</div>`
      : `<ol class="wiz-steps"><li>Abre el programa <b>OBS</b> en este computador.</li><li>En OBS ve a <b>Herramientas → Ajustes del servidor WebSocket</b>.</li><li>Marca <b>Habilitar servidor WebSocket</b>, toca <b>Mostrar información de conexión</b> y copia la contraseña.</li></ol>
         <label class="field"><span>Contraseña de OBS</span><input id="w-obs" type="password" value="${esc(draft.obs.password)}" autocomplete="off"></label>
         <button class="btn primary" id="w-connect">Conectar</button><div id="w-obs-msg" class="wiz-msg"></div>`,
    mount: (el) => {
      const b = el.querySelector('#w-connect'); if (!b) return;
      b.onclick = async () => {
        const msg = el.querySelector('#w-obs-msg');
        msg.textContent = 'Conectando…';
        draft.obs.password = el.querySelector('#w-obs').value;
        try { await send('obs.connect', { url: draft.obs.url, password: draft.obs.password }); renderWizard(); }
        catch (e) { msg.textContent = e.message; }
      };
    },
    skip: 'Lo haré después',
  },
  {
    title: '¿Qué cámaras usas?',
    load: async () => {
      if (!S.obs.connected) return;
      const [sources, devices] = await Promise.all([send('obs.sources').catch(() => []), send('obs.devices').catch(() => [])]);
      const used = new Set(draft.cameras.map((c) => c.source));
      const srcNames = new Set(sources.map((s) => s.name));
      wiz.cams = [
        ...sources.filter((s) => isVideoKind(s.kind) && !s.name.startsWith('EKKO')).map((s) => ({ label: s.name, source: s.name, on: used.has(s.name) || (!draft.cameras.length && s.kind === 'dshow_input') })),
        ...devices.filter((d) => !srcNames.has(`Cámara · ${d.name}`)).map((d) => ({ label: d.name, device: d, on: false })),
      ];
    },
    body: () => !S.obs.connected
      ? `<p class="wiz-lead">Primero hay que conectar OBS. Podrás configurar las cámaras después en <b>Modo técnico → Cámaras</b>.</p>`
      : `<p class="wiz-lead">Marca las cámaras que vas a usar.</p><div class="s-list">${(wiz.cams || []).map((c, i) => `<label class="s-option check-opt"><input type="checkbox" data-cam="${i}" ${c.on ? 'checked' : ''}><span>${esc(c.label)}</span></label>`).join('') || '<div class="empty">OBS no tiene cámaras. Conecta una cámara y vuelve a abrir el asistente.</div>'}</div>`,
    save: async (el) => {
      if (!S.obs.connected || !wiz.cams) return;
      const picked = wiz.cams.filter((c, i) => el.querySelector(`[data-cam="${i}"]`)?.checked);
      for (const c of picked) {
        let source = c.source;
        if (c.device) source = await send('obs.createCamera', { name: c.device.name, id: c.device.id });
        if (draft.cameras.some((x) => x.source === source)) continue;
        draft.cameras.push({ id: uid(), name: (c.label.replace(/^Cámara · /, '').replace(/\s*\(.*\)$/, '').slice(0, 28)) || `Cámara ${draft.cameras.length + 1}`, source, view: { zoom: 1, x: 0.5, y: 0.5 }, crop: { left: 0, right: 0, top: 0, bottom: 0 }, profileId: draft.profiles[0]?.id });
      }
      await send('config.save', { section: 'cameras', value: draft.cameras });
      if (draft.cameras.length) await send('obs.sync').catch(() => {});
    },
  },
  {
    title: '¿Cuál es el micrófono del pastor?',
    body: () => !S.obs.connected
      ? `<p class="wiz-lead">Primero hay que conectar OBS. Podrás elegirlo después en <b>Modo técnico → Audio</b>.</p>`
      : `<p class="wiz-lead">Habla al micrófono: la barra que se mueve es la correcta. EKKO lo vigilará y mejorará la voz.</p>
         <div class="s-list">${(S.audio || []).map((a, i) => `<label class="s-option check-opt"><input type="radio" name="w-mic" data-mic="${i}" ${(draft.audio.inputs[a.name] || {}).role === 'mic' ? 'checked' : ''}><span style="flex:1">${esc((draft.audio.inputs[a.name] || {}).label || a.name)}<div class="meter" style="margin-top:8px"><b data-meter="${esc(a.name)}" style="width:100%"></b></div></span></label>`).join('') || '<div class="empty">OBS no tiene micrófonos.</div>'}</div>`,
    save: async (el) => {
      if (!S.obs.connected) return;
      const i = [...el.querySelectorAll('[data-mic]')].findIndex((r) => r.checked);
      if (i < 0) return;
      const a = S.audio[i];
      draft.audio.inputs[a.name] = { ...(draft.audio.inputs[a.name] || {}), label: 'Micrófono del pastor', role: 'mic', voice: 'soft' };
      await send('config.save', { section: 'audio', value: draft.audio });
      await send('audio.voice', { name: a.name, level: 'soft' }).catch(() => {});
    },
  },
  {
    title: '¿Dónde van a transmitir?',
    body: () => {
      const P = S.meta.platforms;
      return `<p class="wiz-lead">Marca las plataformas y pega la clave de transmisión de cada una.</p>
      ${WIZ_PLATFORMS.map((k) => {
        const d = draft.stream.destinations.find((x) => x.platform === k);
        return `<div class="wiz-dest"><label class="s-option check-opt"><input type="checkbox" data-plat="${k}" ${d?.enabled ? 'checked' : ''}>${netChip(k)}<span>${P[k].label}</span></label>
          <div class="wiz-keys" data-keys="${k}" ${d?.enabled ? '' : 'hidden'}>
            ${!P[k].url ? `<input data-url="${k}" placeholder="Dirección del servidor (rtmp…)" value="${esc(d?.url || '')}">` : ''}
            <input data-key="${k}" type="password" placeholder="Clave de transmisión" value="${esc(d?.key || '')}" autocomplete="off">
          </div></div>`;
      }).join('')}`;
    },
    mount: (el) => el.querySelectorAll('[data-plat]').forEach((c) => (c.onchange = () => { el.querySelector(`[data-keys="${c.dataset.plat}"]`).hidden = !c.checked; })),
    save: async (el) => {
      const P = S.meta.platforms;
      for (const k of WIZ_PLATFORMS) {
        const on = el.querySelector(`[data-plat="${k}"]`).checked;
        let d = draft.stream.destinations.find((x) => x.platform === k);
        if (!on) { if (d) d.enabled = false; continue; }
        if (!d) { d = { id: uid(), platform: k, name: P[k].label, url: P[k].url, key: '', vertical: !!P[k].vertical, verticalPosition: 0.5, verticalQuality: '1080' }; draft.stream.destinations.push(d); }
        d.enabled = true;
        d.key = el.querySelector(`[data-key="${k}"]`).value.trim();
        const u = el.querySelector(`[data-url="${k}"]`); if (u) d.url = u.value.trim();
      }
      if (draft.stream.destinations.some((d) => d.enabled && d.vertical)) draft.design.verticalSafe = true;
      await send('config.save', { section: 'stream', value: draft.stream });
      await send('config.save', { section: 'design', value: draft.design });
    },
    skip: 'Lo haré después',
  },
  {
    title: '¡Listo!',
    body: () => `<div class="wiz-ok">${I.check}EKKO está configurado.</div><p class="wiz-lead">Desde ahora verás la pantalla sencilla: <b>Empezar</b>, <b>Siguiente</b> y <b>Terminar</b>. Si necesitas cambiar algo, toca <b>Modo técnico</b>.</p>`,
    next: 'Empezar a usar EKKO',
  },
];

async function openWizard(step = 0) {
  wiz = { step };
  let root = document.getElementById('wizard');
  if (!root) { root = document.createElement('div'); root.id = 'wizard'; document.body.appendChild(root); }
  await WIZ_STEPS[step].load?.().catch(() => {});
  renderWizard();
}
function closeWizard() { document.getElementById('wizard')?.remove(); wiz = null; collectMeters(); }
async function finishWizard() {
  draft.setup = { done: true };
  await send('config.save', { section: 'setup', value: draft.setup }).catch(() => {});
  ls.set('mode', 'simple');
  closeWizard(); lastViewHtml = ''; renderNav(); renderView(true);
}
function renderWizard() {
  const root = document.getElementById('wizard');
  if (!root || !wiz) return;
  const st = WIZ_STEPS[wiz.step], last = wiz.step === WIZ_STEPS.length - 1;
  root.innerHTML = `<div class="wiz">
    <div class="wiz-top"><div class="wiz-dots">${WIZ_STEPS.map((_, i) => `<i class="${i <= wiz.step ? 'on' : ''}"></i>`).join('')}</div><button class="btn ghost" id="w-close">${wiz.step === 0 ? 'Omitir' : 'Salir'}</button></div>
    <div class="wiz-body"><h2>${esc(st.title)}</h2>${st.body()}<div id="w-err" class="wiz-msg err"></div></div>
    <div class="wiz-foot">${wiz.step > 0 && !last ? `<button class="btn" id="w-back">Atrás</button>` : '<span></span>'}
      <div class="row">${st.skip ? `<button class="btn ghost" id="w-skip">${esc(st.skip)}</button>` : ''}<button class="btn primary s-wiz-next" id="w-next">${esc(st.next || 'Siguiente')}</button></div></div>
  </div>`;
  const el = root;
  st.mount?.(el);
  collectMeters();
  const go = async (d) => { wiz.step += d; await WIZ_STEPS[wiz.step].load?.().catch(() => {}); renderWizard(); };
  el.querySelector('#w-close').onclick = () => finishWizard();
  el.querySelector('#w-back')?.addEventListener('click', () => go(-1));
  el.querySelector('#w-skip')?.addEventListener('click', () => go(1));
  el.querySelector('#w-next').onclick = async (e) => {
    const btn = e.currentTarget; btn.disabled = true;
    try {
      const err = await st.save?.(el);
      if (err) { el.querySelector('#w-err').textContent = err; btn.disabled = false; return; }
      if (last) return finishWizard();
      await go(1);
    } catch (ex) { el.querySelector('#w-err').textContent = ex.message; btn.disabled = false; }
  };
}

// los medidores del asistente también se mueven
const _collect = collectMeters;
collectMeters = function () { _collect(); document.querySelectorAll('#wizard [data-meter]').forEach((e) => meterEls.set(e.dataset.meter, e)); };

// ================================================================== Proyección (segunda salida: videoproyector / TV)
// Todo lo de esta sección afecta SOLO al proyector. Nunca cambia escenas, gráficos ni la transmisión.
let pd = null; // copia editable de los datos de proyección
const pdDirty = new Set();
const pdTimers = {};
function pdSync() {
  if (!S?.proj) return;
  const next = clone(S.proj.data);
  if (pd) for (const k of pdDirty) next[k] = pd[k];
  pd = next;
}
function pdSave(section, delay = 400) {
  pdDirty.add(section);
  clearTimeout(pdTimers[section]);
  pdTimers[section] = setTimeout(async () => {
    try { await send('proj.save', { section, value: pd[section] }); } catch (e) { toast('No se guardó: ' + e.message, 'err'); }
    pdDirty.delete(section);
  }, delay);
}
const pjList = () => pd.lists.find((l) => l.id === pd.activeList) || pd.lists[0];
const KIND = { song: 'Canción', verse: 'Versículo', text: 'Texto', announcement: 'Anuncio', image: 'Imagen', video: 'Video', countdown: 'Cuenta regresiva', waiting: 'Espera' };
function itemTitle(it) {
  if (it.kind === 'song') return pd.songs.find((s) => s.id === it.ref)?.title || 'Canción eliminada';
  if (it.kind === 'verse') return draft.verses.find((v) => v.id === it.ref)?.ref || it.data?.ref || 'Versículo';
  if (it.kind === 'announcement') return draft.announcements.find((a) => a.id === it.ref)?.title || 'Aviso';
  if (it.kind === 'image' || it.kind === 'video') return it.title || it.ref.split('/').pop();
  if (it.kind === 'countdown') return `Cuenta regresiva ${it.time || ''}`.trim();
  if (it.kind === 'waiting') return 'Pantalla de espera';
  return it.title || (it.text || '').split('\n')[0].slice(0, 40) || 'Texto';
}
function addToList(item) {
  const l = pjList();
  l.items.push({ id: uid(), ...item });
  pdSave('lists', 0);
  toast(`“${itemTitle(item)}” agregado a la lista`, 'ok');
  lastViewHtml = ''; renderView(true);
}

Views.projection = function () {
  pdSync();
  const P = S.proj, w = P.window, list = pjList();
  const tab = ls.get('pjTab', 'songs');
  const screens = P.screens || [];
  const scr = screens.find((s) => s.id === (w.screen || pd.settings.screen));
  const status = !w.open ? ['off', 'Proyector cerrado'] : P.hidden ? ['warn', 'Pantalla en negro'] : P.live ? ['on', 'Proyectando'] : ['on', 'Proyector listo · sin contenido'];
  const liveId = P.live?.itemId, prepId = P.preview?.itemId;
  const q = ls.get('pjQ', '').toLowerCase();
  const songs = pd.songs.filter((s) => (!q || (s.title + ' ' + (s.author || '') + ' ' + s.sections.map((x) => x.text).join(' ')).toLowerCase().includes(q)) && (!ls.get('pjFav', false) || s.favorite) && (!ls.get('pjCat', '') || s.category === ls.get('pjCat', '')));
  const cats = [...new Set(pd.songs.map((s) => s.category).filter(Boolean))];
  const lib = {
    songs: `<div class="pj-search"><input id="pj-q" placeholder="Buscar por título o letra…" value="${esc(ls.get('pjQ', ''))}">
        ${cats.length ? `<select data-act="pj-cat"><option value="">Todas</option>${cats.map((c) => `<option ${ls.get('pjCat', '') === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>` : ''}
        <button class="btn sm ${ls.get('pjFav', false) ? 'on' : ''}" data-act="pj-favs">★ Favoritas</button></div>
      <ul class="lv-list">${songs.map((s) => `<li><div class="pj-row">
          <button class="pj-star ${s.favorite ? 'on' : ''}" data-act="pj-star" data-id="${s.id}" aria-label="Favorita">★</button>
          <button class="lv-row-txt pj-open" data-act="pj-lib-open" data-kind="song" data-ref="${s.id}"><b>${esc(s.title)}</b><small>${esc([s.author, s.category, `${s.sections.length} secciones`].filter(Boolean).join(' · '))}</small></button>
          <button class="btn sm ghost" data-act="pj-song-edit" data-id="${s.id}">Editar</button>
          <button class="btn sm" data-act="pj-lib-open" data-kind="song" data-ref="${s.id}">Abrir</button></div></li>`).join('') || `<div class="empty">${pd.songs.length ? 'Ninguna canción coincide.' : 'Aún no hay canciones. Crea una o importa un archivo de texto.'}</div>`}</ul>
      <div class="row" style="margin-top:12px"><button class="btn primary" data-act="pj-song-new">${I.plus}Nueva canción</button>
        <label class="btn">${I.upload}Importar canciones<input type="file" class="hidden" multiple accept=".txt,.xml,.usr,.sng,text/plain,application/xml" id="pj-import"></label></div>
      <p class="pj-note">Importa desde OpenLP u OpenLyrics (.xml), OpenSong, CCLI SongSelect (.usr o .txt) o texto simple. Solo canciones que la iglesia tenga derecho a usar.</p>`,
    verses: `<div class="pj-search"><input id="pj-ref" placeholder="Cita, ej. Juan 3:16-18"><select id="pj-ver">${S.meta.versions.map((v) => `<option ${bibleVer() === v ? 'selected' : ''}>${v}</option>`).join('')}</select><button class="btn" data-act="pj-verse-find">${I.search}Buscar</button></div>
      <ul class="lv-list">${draft.verses.map((v) => `<li><div class="pj-row"><button class="lv-row-txt pj-open" data-act="pj-lib-open" data-kind="verse" data-ref="${v.id}"><b>${esc(v.ref)}</b><small>${esc(v.text)}</small></button><button class="btn sm" data-act="pj-lib-open" data-kind="verse" data-ref="${v.id}">Abrir</button></div></li>`).join('') || '<div class="empty">Busca una cita o prepárala en Culto.</div>'}</ul>
      <p class="pj-note">Los versículos son los mismos de Culto. También puedes escribir uno a mano en Culto → Versículos.</p>`,
    images: pjMediaGrid('image'),
    videos: pjMediaGrid('video'),
    other: `<div class="pj-other">
        <div><b>Diapositiva de texto</b><input id="pj-t-title" placeholder="Título (opcional)"><textarea id="pj-t-text" placeholder="Texto. Deja una línea en blanco para pasar a otra diapositiva."></textarea><button class="btn" data-act="pj-add-text">${I.plus}Agregar a la lista</button></div>
        <div><b>Anuncios</b>${draft.announcements.map((a) => `<div class="pj-row"><button class="lv-row-txt pj-open" data-act="pj-lib-open" data-kind="announcement" data-ref="${a.id}"><b>${esc(a.title)}</b><small>${esc(a.text)}</small></button><button class="btn sm" data-act="pj-lib-open" data-kind="announcement" data-ref="${a.id}">Abrir</button></div>`).join('') || '<small class="pj-note">Agrega anuncios en Culto → Avisos.</small>'}</div>
        <div><b>Cuenta regresiva</b><div class="row"><input id="pj-cd" type="time" value="${esc(draft.intro.startTime || '')}" style="flex:1"><button class="btn" data-act="pj-add-cd">${I.plus}Agregar</button></div></div>
        <div><b>Pantalla de espera</b><small class="pj-note">Nombre y logo de la iglesia.</small><button class="btn" data-act="pj-add" data-kind="waiting">${I.plus}Agregar</button></div>
      </div>`,
  };
  const prepSlides = P.previewSlides || [];
  const opened = list.items.find((x) => x.id === prepId);
  const clickShows = pd.settings.clickShows !== false;
  const liveSlide = P.live && prepId && P.live.itemId === prepId ? P.live.slide : -1;
  const listHtml = `<div class="pj-list-head">
      <select data-act="pj-list-pick" aria-label="Lista">${pd.lists.map((l) => `<option value="${l.id}" ${l.id === list.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select>
      <button class="btn ghost sm" data-act="pj-list-new" title="Nueva lista">${I.plus}Nueva lista</button>
    </div>
    <ol class="pj-items">${list.items.map((it, i) => `<li class="${it.id === liveId ? 'live' : ''} ${it.id === prepId ? 'prep' : ''}">
        <button class="pj-item" data-act="pj-prepare" data-id="${it.id}"><span class="pj-kind">${KIND[it.kind] || ''}</span><span class="pj-item-t">${esc(itemTitle(it))}</span>${it.id === liveId ? '<span class="lv-pill on">En el proyector</span>' : ''}</button>
        <button class="btn icon sm ghost" data-act="pj-item-move" data-i="${i}" data-dir="-1" title="Subir">${I.up}</button>
        <button class="btn icon sm ghost" data-act="pj-item-del" data-i="${i}" title="Quitar de la lista">${I.trash}</button></li>`).join('') || '<div class="empty">La lista está vacía. Abre una canción, versículo o imagen y se agrega sola.</div>'}</ol>`;
  return `<div class="pj">
    <div class="pj-head">
      <div class="pj-status ${status[0]}"><i></i><b>${status[1]}</b>${w.open && scr ? `<span>${esc(scr.label)}${w.windowed ? ' · ventana de prueba' : ''}</span>` : ''}${w.open && !w.clients ? '<span>· conectando…</span>' : ''}</div>
      <div class="pj-head-actions">
        <select data-act="pj-screen" aria-label="Pantalla del proyector">${screens.map((s) => `<option value="${esc(s.id)}" ${s.id === (w.screen || pd.settings.screen || screens.find((x) => !x.primary)?.id) ? 'selected' : ''}>${esc(s.label)}</option>`).join('') || '<option>Buscando pantallas…</option>'}</select>
        <button class="btn ghost sm" data-act="pj-screens" title="Buscar pantallas">${I.refresh}</button>
        ${w.open ? `<button class="btn" data-act="pj-close">Cerrar proyector</button>` : `<button class="btn primary" data-act="pj-open">${I.screen}Abrir proyector</button><button class="btn ghost sm" data-act="pj-open" data-windowed="1">Ventana de prueba</button>`}
        <button class="btn ghost sm" data-act="pj-base">${I.image}Fondo base</button>
        <button class="btn ghost sm" data-act="pj-templates">${I.design}Diseño del proyector</button>
      </div>
    </div>
    ${w.error ? `<div class="notice">${esc(w.error)}</div>` : ''}
    ${P.mediaError ? `<div class="notice">${esc(P.mediaError)}</div>` : ''}

    <div class="pj-grid">
      <section class="pj-col">
        <div class="lv-tabs" role="tablist">${[['list', 'Lista del culto'], ['songs', 'Canciones'], ['verses', 'Versículos'], ['images', 'Imágenes'], ['videos', 'Videos'], ['other', 'Otros']].map(([k, l]) => `<button role="tab" class="${tab === k ? 'on' : ''}" data-act="pj-tab" data-tab="${k}">${l}</button>`).join('')}</div>
        <div class="pj-lib">${tab === 'list' ? listHtml : lib[tab] || lib.songs}</div>
      </section>

      <section class="pj-col pj-center">
        ${opened ? `<div class="pj-open-head">
            <div><span class="pj-kind">${KIND[opened.kind] || ''}</span><h2 class="pj-h">${esc(itemTitle(opened))}</h2></div>
            <div class="row" style="gap:6px">
              <button class="btn sm" data-act="pj-item-bg" data-id="${opened.id}">${I.image}Fondo${opened.bg || (opened.kind === 'song' && pd.songs.find((s) => s.id === opened.ref)?.bg) ? ' propio' : ''}</button>
              <select class="pj-tpl" data-act="pj-item-tpl" data-id="${opened.id}" aria-label="Plantilla"><option value="">Plantilla automática</option>${pd.templates.map((t) => `<option value="${t.id}" ${opened.template === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
              ${opened.kind === 'song' ? `<button class="btn sm ghost" data-act="pj-song-edit" data-id="${opened.ref}">Editar letra</button>` : ''}
              ${opened.kind === 'video' ? `<button class="btn sm ghost" data-act="pj-item-sound" data-id="${opened.id}">${opened.sound === false ? I.mute + 'Sin sonido' : I.mic + 'Con sonido'}</button>` : ''}
            </div>
          </div>
          <div class="pj-click"><span>Al tocar una diapositiva:</span><div class="seg"><button class="${clickShows ? 'on' : ''}" data-act="pj-clickmode" data-v="1">Sale en el proyector</button><button class="${!clickShows ? 'on' : ''}" data-act="pj-clickmode" data-v="0">Solo preparar</button></div></div>
          <div class="pj-slides-grid">${prepSlides.map((s, i) => `<button class="pj-card ${liveSlide === i ? 'live' : ''} ${!clickShows && P.preview?.slide === i ? 'on' : ''}" data-act="pj-slide" data-i="${i}">
              <small>${esc(s.label || s.ref || (prepSlides.length > 1 ? 'Diapositiva ' + (i + 1) : ''))}${liveSlide === i ? ' · <b>en el proyector</b>' : ''}</small>
              <span>${esc(s.text || (s.media ? (s.media === 'video' ? 'Video' : 'Imagen') : s.countdown ? 'Cuenta regresiva' : ''))}</span></button>`).join('')}</div>`
          : `<div class="pj-howto"><h2 class="pj-h">Cómo proyectar</h2>
              <ol><li>Toca una <b>canción</b>, un <b>versículo</b> o una <b>imagen</b> a la izquierda.</li><li>Aquí aparecen todas sus diapositivas.</li><li>Toca una diapositiva y <b>sale en el proyector</b>. Luego usa <b>Siguiente</b>.</li></ol></div>`}
      </section>

      <section class="pj-col pj-stage">
        <div class="pj-mon-label"><span>En el proyector ahora</span></div>
        <div class="pj-mon"><iframe src="/projection.html?preview=live" title="En el proyector" tabindex="-1"></iframe></div>
        <div class="pj-ctrl" style="margin-top:12px">
          <button class="btn big-ctl" data-act="pj-go" data-dir="-1">${I.left}Anterior</button>
          <button class="btn primary big-ctl" data-act="pj-go" data-dir="1">Siguiente${I.right}</button>
        </div>
        ${!clickShows ? `<button class="lv-next pj-show" data-act="pj-show" ${P.preview ? '' : 'disabled'}><span><small>MOSTRAR LO PREPARADO</small>${P.preview && opened ? esc(itemTitle(opened)) + ' · ' + ((P.preview.slide || 0) + 1) : 'Elige una diapositiva'}</span><span class="lv-next-play">${I.playRound}</span></button>
          <div class="pj-mon-label"><span>Preparado <small>(no se ve todavía)</small></span></div>
          <div class="pj-mon small"><iframe src="/projection.html?preview=prepare" title="Preparado" tabindex="-1"></iframe></div>` : ''}
        <div class="pj-ctrl">
          ${P.hidden ? `<button class="btn" data-act="pj-restore">${I.eye}Volver a mostrar</button>` : `<button class="btn" data-act="pj-hide">${I.eyeoff}Pantalla negra</button>`}
          <button class="btn ghost" data-act="pj-to-base">${I.image}Solo el fondo</button>
        </div>
        <button class="btn ghost block" data-act="pj-restore-last">${I.refresh}Recuperar la última diapositiva</button>
      </section>
    </div>
  </div>`;
};

function pjMediaGrid(type) {
  const m = S.media.filter((x) => x.type === type);
  return `<div class="pj-media">${m.map((x) => `<button class="pj-tile" data-act="pj-lib-open" data-kind="${type}" data-ref="${esc(x.url)}" data-title="${esc(x.name)}">${type === 'image' ? `<img src="${esc(x.url)}" loading="lazy" alt="">` : `<video src="${esc(x.url)}#t=1" muted preload="metadata"></video>`}<span>${esc(x.name)}</span><em>Abrir</em></button>`).join('') || `<div class="empty" style="grid-column:1/-1">No hay ${type === 'image' ? 'imágenes' : 'videos'}.</div>`}</div>
    <div class="row" style="margin-top:12px"><label class="btn">${I.upload}Subir ${type === 'image' ? 'imagen' : 'video'}<input type="file" class="hidden" accept="${type}/*" data-upload="library"></label></div>
    <p class="pj-note">${type === 'video' ? 'Formatos: MP4 (H.264) o WebM. ' : 'Formatos: JPG, PNG, WebP. '}Son los mismos archivos de la biblioteca de EKKO (no se copian).</p>`;
}

// ---------------------------------------------------------------- editor de canciones
function songEditor(song) {
  const s = clone(song);
  const render = (el) => {
    el.querySelector('#se-sections').innerHTML = s.sections.map((sec, i) => `<div class="se-sec">
        <div class="row" style="flex-wrap:nowrap"><input data-sec="${i}" data-f="label" value="${esc(sec.label)}" style="flex:1;font-weight:600">
          <button class="btn icon sm ghost" data-secmove="${i}" title="Subir">${I.up}</button><button class="btn icon sm ghost" data-secdel="${i}" title="Quitar">${I.trash}</button></div>
        <textarea data-sec="${i}" data-f="text" rows="5" placeholder="Letra. Una línea en blanco = nueva diapositiva.">${esc(sec.text)}</textarea></div>`).join('');
    // orden automático (el de las secciones) o personalizado (para repetir el coro, por ejemplo)
    const custom = s.order.length > 0;
    const seq = (custom ? s.order.map((id) => s.sections.find((x) => x.id === id)).filter(Boolean) : s.sections).map((x) => esc(x.label)).join(' → ');
    el.querySelector('#se-order').innerHTML = custom
      ? s.order.map((id, i) => { const sec = s.sections.find((x) => x.id === id); return sec ? `<button class="chip" data-orderdel="${i}" title="Quitar del orden">${esc(sec.label)} ✕</button>` : ''; }).join('')
      : `<small class="pj-note" style="margin:0">Automático: en el mismo orden de las secciones de arriba.</small><button class="btn sm" data-ordercustom="1">Personalizar orden (repetir coros…)</button>`;
    el.querySelector('#se-addorder').innerHTML = custom
      ? s.sections.map((sec) => `<button class="chip ghost" data-orderadd="${sec.id}">+ ${esc(sec.label)}</button>`).join('') + '<button class="btn sm ghost" data-orderauto="1">Volver a automático</button>'
      : '';
    el.querySelector('#se-seq').innerHTML = s.sections.length ? `Así se proyecta: <b>${seq}</b>` : '';
  };
  modal(`<div class="sheet-head"><h3>${song.title ? 'Editar canción' : 'Nueva canción'}</h3><button class="btn ghost" data-close>Cerrar</button></div>
    <div class="fields"><label class="field"><span>Título</span><input id="se-title" value="${esc(s.title)}"></label><label class="field"><span>Autor</span><input id="se-author" value="${esc(s.author || '')}"></label><label class="field"><span>Categoría</span><input id="se-cat" value="${esc(s.category || '')}" placeholder="Alabanza, Adoración…"></label></div>
    <div class="section-title">Secciones</div><div id="se-sections" class="list"></div>
    <div class="row" style="margin-top:10px">${['Estrofa', 'Coro', 'Pre-coro', 'Puente', 'Final'].map((l) => `<button class="btn sm" data-secadd="${l}">${I.plus}${l}</button>`).join('')}</div>
    <div class="section-title">Orden al proyectar</div><div id="se-order" class="row" style="gap:6px"></div><div id="se-addorder" class="row" style="gap:6px;margin-top:8px"></div>
    <p class="pj-note" id="se-seq"></p>
    <div class="row end" style="margin-top:18px">${song.id && pd.songs.some((x) => x.id === song.id) ? '<button class="btn danger" id="se-del">Eliminar canción</button><span class="spacer"></span>' : ''}<button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="se-save">Guardar</button></div>`,
  (el, close) => {
    el.querySelector('.modal').classList.add('sheet', 'wide');
    render(el);
    el.addEventListener('input', (e) => { const i = e.target.dataset.sec; if (i !== undefined) s.sections[+i][e.target.dataset.f] = e.target.value; });
    el.addEventListener('click', (e) => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.secadd) { const n = s.sections.filter((x) => x.label.startsWith(t.dataset.secadd)).length; const sec = { id: uid(), label: t.dataset.secadd === 'Estrofa' ? `Estrofa ${n + 1}` : t.dataset.secadd + (n ? ' ' + (n + 1) : ''), text: '' }; s.sections.push(sec); if (s.order.length) s.order.push(sec.id); render(el); }
      else if (t.dataset.secdel !== undefined) { const id = s.sections[+t.dataset.secdel].id; s.sections.splice(+t.dataset.secdel, 1); s.order = s.order.filter((x) => x !== id); render(el); }
      else if (t.dataset.secmove !== undefined) { const i = +t.dataset.secmove; if (i > 0) { [s.sections[i - 1], s.sections[i]] = [s.sections[i], s.sections[i - 1]]; render(el); } }
      else if (t.dataset.orderdel !== undefined) { s.order.splice(+t.dataset.orderdel, 1); render(el); }
      else if (t.dataset.orderadd) { s.order.push(t.dataset.orderadd); render(el); }
      else if (t.dataset.ordercustom) { s.order = s.sections.map((x) => x.id); render(el); }
      else if (t.dataset.orderauto) { s.order = []; render(el); }
    });
    el.querySelector('#se-save').onclick = () => {
      s.title = el.querySelector('#se-title').value.trim(); s.author = el.querySelector('#se-author').value.trim(); s.category = el.querySelector('#se-cat').value.trim();
      if (!s.title) return toast('Escribe el título de la canción.', 'err');
      s.sections = s.sections.filter((x) => x.text.trim()); s.order = s.order.filter((id) => s.sections.some((x) => x.id === id));
      if (!s.sections.length) return toast('Escribe al menos una sección con letra.', 'err');
      const i = pd.songs.findIndex((x) => x.id === s.id);
      if (i >= 0) pd.songs[i] = s; else pd.songs.push(s);
      pdSave('songs', 0); close(); toast('Canción guardada', 'ok'); lastViewHtml = ''; renderView(true);
    };
    el.querySelector('#se-del')?.addEventListener('click', async () => {
      close();
      if (!(await confirmBox('Eliminar canción', `“${s.title}” se borrará de la biblioteca.`, 'Eliminar'))) return;
      pd.songs = pd.songs.filter((x) => x.id !== s.id); pdSave('songs', 0); lastViewHtml = ''; renderView(true);
    });
  });
}

// ---------------------------------------------------------------- editor de plantillas (independientes de la transmisión)
const PJ_FONTS = ['Montserrat', 'Fraunces', 'Outfit', 'Poppins', 'Lato', 'Merriweather', 'Playfair Display', 'Bebas Neue', 'Oswald', 'Nunito', 'Raleway', 'Open Sans'];
// Diseño y redes → Proyector: cómo se ven en la pantalla de la iglesia las alabanzas, los versículos y lo demás
function projectorDesignCard() {
  if (!S.proj) return '';
  pdSync();
  const KIND = { song: 'Alabanzas', verse: 'Versículos', text: 'Predicación y textos', announcement: 'Avisos', countdown: 'Cuenta regresiva', waiting: 'Espera' };
  const main = ['t-song', 't-verse', 't-sermon', 't-announcement', 't-countdown', 't-waiting'].map((id) => pd.templates.find((x) => x.id === id)).filter(Boolean);
  const fonts = `https://fonts.googleapis.com/css2?${[...new Set(main.flatMap((t) => [t.font, t.titleFont]))].map((f) => `family=${encodeURIComponent(f)}:wght@400;600`).join('&')}&display=swap`;
  return `<div class="card">
    <link rel="stylesheet" href="${fonts}">
    <h3>${I.screen}Proyector (pantalla de la iglesia)</h3>
    <p class="hint keep">Así se ven en el proyector. Toca una para cambiar fondo (foto, video, degradado animado), letra, tamaño, colores y posición. No cambia la transmisión.</p>
    <div class="pj-design-grid">${main.map((t) => `<button type="button" class="pj-design" data-act="pj-tpl-edit" data-id="${t.id}">${tplPreview(t)}<span>${esc(KIND[t.kind] || t.name)}</span></button>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn sm" data-act="pj-tpl-brand">${I.wand}Usar los colores y letras de la iglesia</button></div>
  </div>`;
}
Object.assign(Actions, {
  'pj-tpl-edit': (d) => { templatesEditor(d.id); },
  // copia los colores y las letras del diseño a todas las plantillas (fondo degradado con el color principal)
  'pj-tpl-brand': async () => {
    if (!(await confirmBox('Usar el diseño de la iglesia', 'Las plantillas del proyector toman los colores y las letras de “Colores y estilo”. Las fotos y videos de fondo se mantienen.', 'Aplicar', false))) return;
    pdSync();
    const D = draft.design;
    for (const t of pd.templates) {
      if (PJ_FONTS.includes(D.font)) t.font = D.font;
      if (PJ_FONTS.includes(D.titleFont)) t.titleFont = D.titleFont;
      t.color = D.text || '#ffffff';
      t.refColor = D.accent;
      if (!['image', 'video'].includes(t.bg.type)) { t.bg.type = t.bg.type === 'color' ? 'gradient' : t.bg.type; t.bg.color = D.primary; t.bg.color2 = '#03050b'; }
    }
    pdSave('templates', 0); lastViewHtml = ''; renderView(true);
    toast('Listo: el proyector usa el diseño de la iglesia', 'ok');
  },
});
function tplPreview(t) {
  const bg = ['gradient', 'animated'].includes(t.bg.type) ? `linear-gradient(160deg, ${t.bg.color}, ${t.bg.color2})` : t.bg.type === 'color' ? t.bg.color : '#000';
  const img = t.bg.type === 'image' && t.bg.image ? `<img src="${esc(t.bg.image)}" alt=""><i style="opacity:${t.bg.dim}"></i>` : t.bg.type === 'video' && t.bg.video ? `<video src="${esc(t.bg.video)}" muted autoplay loop></video><i style="opacity:${t.bg.dim}"></i>` : '';
  const sample = t.kind === 'verse' ? ['Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito…', 'Juan 3:16'] : t.kind === 'countdown' ? ['05:00', ''] : t.kind === 'waiting' ? [t.showName !== false ? draft.church.name : '', ''] : ['Línea de ejemplo para la letra\nsegunda línea de la diapositiva', ''];
  const jc = { top: 'flex-start', center: 'center', bottom: 'flex-end' }[t.valign], ai = { left: 'flex-start', center: 'center', right: 'flex-end' }[t.align];
  const sh = t.shadow ? 'text-shadow:0 .25cqh .6cqh rgba(0,0,0,.65);' : '';
  return `<div class="tp-prev" style="background:${bg}">${img}<div class="tp-box" style="justify-content:${jc};align-items:${ai};text-align:${t.align};padding:${t.margin}cqh ${t.margin * 1.4}cqh;color:${t.color};font-family:'${t.font}';${sh}${t.uppercase ? 'text-transform:uppercase;' : ''}">
    <div style="font-size:${(t.size / 1080) * 100}cqh;font-weight:600;white-space:pre-line;line-height:1.2">${esc(sample[0])}</div>${sample[1] ? `<div style="font-size:${(t.size / 2 / 1080) * 100}cqh;color:${t.refColor};font-family:'${t.titleFont}';margin-top:1.5cqh">${sample[1]}</div>` : ''}</div></div>`;
}
function templatesEditor(startId) {
  let cur = startId || pd.templates[0].id;
  const media = (type) => S.media.filter((x) => x.type === type);
  const fieldsHtml = (t) => `
    <div class="fields"><label class="field"><span>Nombre</span><input data-k="name" value="${esc(t.name)}"></label></div>
    <div class="field"><span>Fondo</span><div class="seg">${[['color', 'Color'], ['gradient', 'Degradado'], ['animated', 'Animado'], ['image', 'Imagen'], ['video', 'Video']].map(([v, l]) => `<button data-bgtype="${v}" class="${t.bg.type === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    ${['color', 'gradient', 'animated'].includes(t.bg.type) ? `<div class="fields"><label class="field"><span>Color</span><input type="color" data-bg="color" value="${esc(t.bg.color)}"></label>${t.bg.type !== 'color' ? `<label class="field"><span>Color 2</span><input type="color" data-bg="color2" value="${esc(t.bg.color2)}"></label>` : ''}</div>` : `
      <label class="field"><span>${t.bg.type === 'image' ? 'Imagen' : 'Video'} de fondo</span><select data-bg="${t.bg.type}">${mediaOpts(t.bg.type, t.bg[t.bg.type])}</select></label>${upBtn(t.bg.type, `select[data-bg="${t.bg.type}"]`)}
      <label class="field"><span>Oscurecer · ${Math.round((t.bg.dim ?? 0.45) * 100)}%</span><input type="range" min="0" max="0.85" step="0.05" data-bg="dim" value="${t.bg.dim ?? 0.45}"></label>`}
    <div class="fields"><label class="field"><span>Letra</span><select data-k="font">${PJ_FONTS.map((f) => `<option ${t.font === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
      <label class="field"><span>Letra de títulos y citas</span><select data-k="titleFont">${PJ_FONTS.map((f) => `<option ${t.titleFont === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label></div>
    <label class="field"><span>Tamaño del texto · ${t.size}</span><input type="range" min="28" max="180" step="2" data-k="size" value="${t.size}"></label>
    <div class="fields"><div class="field"><span>Alineación</span><div class="seg">${[['left', 'Izquierda'], ['center', 'Centro'], ['right', 'Derecha']].map(([v, l]) => `<button data-set="align" data-v="${v}" class="${t.align === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      <div class="field"><span>Posición</span><div class="seg">${[['top', 'Arriba'], ['center', 'Centro'], ['bottom', 'Abajo']].map(([v, l]) => `<button data-set="valign" data-v="${v}" class="${t.valign === v ? 'on' : ''}">${l}</button>`).join('')}</div></div></div>
    <div class="fields"><label class="field"><span>Color del texto</span><input type="color" data-k="color" value="${esc(t.color)}"></label><label class="field"><span>Color de la cita</span><input type="color" data-k="refColor" value="${esc(t.refColor)}"></label></div>
    <label class="field"><span>Márgenes (zona segura) · ${t.margin}%</span><input type="range" min="2" max="16" step="1" data-k="margin" value="${t.margin}"></label>
    ${t.kind === 'waiting' ? `<div class="row" style="gap:16px;margin-bottom:12px">${[['showName', 'Mostrar el nombre de la iglesia'], ['showLogo', 'Mostrar el logo']].map(([k, l]) => `<label class="switch"><input type="checkbox" data-chk="${k}" ${t[k] !== false ? 'checked' : ''}>${l}</label>`).join('')}</div>` : ''}
    <div class="row" style="gap:16px;margin-bottom:12px">${[['shadow', 'Sombra'], ['outline', 'Contorno'], ['uppercase', 'Mayúsculas']].map(([k, l]) => `<label class="switch"><input type="checkbox" data-chk="${k}" ${t[k] ? 'checked' : ''}>${l}</label>`).join('')}</div>
    <div class="field"><span>Transición</span><div class="seg">${[['fade', 'Suave'], ['none', 'Corte']].map(([v, l]) => `<button data-set="transition" data-v="${v}" class="${t.transition === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>`;
  const previewHtml = tplPreview;
  const fontsLink = () => `https://fonts.googleapis.com/css2?${PJ_FONTS.map((f) => `family=${encodeURIComponent(f)}:wght@400;600`).join('&')}&display=swap`;
  modal(`<link rel="stylesheet" href="${fontsLink()}"><div class="sheet-head"><h3>Plantillas de proyección</h3><button class="btn ghost" data-close>Listo</button></div>
    <p class="pj-note" style="margin-top:-6px">Solo cambian cómo se ve el proyector. La transmisión no se toca.</p>
    <div class="tp"><div class="tp-list"></div><div class="tp-edit"><div class="tp-prev-wrap"></div><div class="tp-fields"></div></div></div>`,
  (el) => {
    el.querySelector('.modal').classList.add('sheet', 'wide');
    const t = () => pd.templates.find((x) => x.id === cur);
    const draw = (fields = true) => {
      el.querySelector('.tp-list').innerHTML = pd.templates.map((x) => `<button class="${x.id === cur ? 'on' : ''}" data-tpl="${x.id}">${esc(x.name)}<small>${{ song: 'Alabanzas', verse: 'Versículos', text: 'Predicación', announcement: 'Anuncios', countdown: 'Cuenta regresiva', waiting: 'Espera' }[x.kind] || ''}</small></button>`).join('') + `<button class="ghost" data-tpladd="1">${I.plus}Nueva plantilla</button>`;
      el.querySelector('.tp-prev-wrap').innerHTML = previewHtml(t());
      if (fields) el.querySelector('.tp-fields').innerHTML = fieldsHtml(t());
    };
    const changed = (refields) => { pdSave('templates', 250); draw(refields); };
    draw();
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tpl) { cur = b.dataset.tpl; draw(); }
      else if (b.dataset.tpladd) { const n = { ...clone(t()), id: uid(), name: t().name + ' (copia)' }; pd.templates.push(n); cur = n.id; changed(true); }
      else if (b.dataset.bgtype) { t().bg.type = b.dataset.bgtype; changed(true); }
      else if (b.dataset.set) { t()[b.dataset.set] = b.dataset.v; changed(true); }
    });
    el.addEventListener('input', (e) => {
      const x = e.target, tt = t();
      if (x.dataset.k) tt[x.dataset.k] = x.type === 'range' ? Number(x.value) : x.value;
      else if (x.dataset.bg) tt.bg[x.dataset.bg] = x.type === 'range' ? Number(x.value) : x.value;
      else if (x.dataset.chk) tt[x.dataset.chk] = x.checked;
      else return;
      changed(x.tagName === 'SELECT' || x.type === 'checkbox');
    });
  });
}

// ---------------------------------------------------------------- barra del proyector (en En vivo y modo sencillo)
// Para pasar las estrofas sin ir a la pantalla Proyección.
function projBar(big = false) {
  const P = S.proj;
  if (!P || (!P.window.open && !P.live)) return '';
  const lp = P.livePayload || {};
  const kindName = { song: 'Alabanza', verse: 'Versículo', text: 'Texto', announcement: 'Anuncio', image: 'Imagen', video: 'Video', countdown: 'Cuenta regresiva', waiting: 'Espera' }[lp.kind] || '';
  const title = P.hidden ? 'Pantalla en negro' : lp.empty || !P.live ? 'Solo el fondo' : (lp.slide?.title || lp.slide?.ref || kindName);
  const sub = !P.hidden && P.live && lp.total ? `${lp.slide?.label ? lp.slide.label + ' · ' : ''}${(lp.index || 0) + 1} de ${lp.total}` : P.window.open ? 'Proyector abierto' : '';
  return `<div class="proj-bar ${big ? 'big' : ''}">
    <div class="proj-bar-info">${I.screen}<span><small>${songLinked() ? 'Proyector y transmisión' : 'Proyector'}</small><b>${esc(title)}</b>${sub ? `<em>${esc(sub)}</em>` : ''}</span></div>
    <div class="proj-bar-btns">
      <button class="btn" data-act="pj-go" data-dir="-1" aria-label="Diapositiva anterior">${I.left}${big ? 'Anterior' : ''}</button>
      <button class="btn primary" data-act="pj-go" data-dir="1" aria-label="Diapositiva siguiente">${big ? 'Siguiente' : ''}${I.right}</button>
      ${P.hidden ? `<button class="btn" data-act="pj-restore" title="Volver a mostrar">${I.eye}</button>` : `<button class="btn" data-act="pj-hide" title="Pantalla negra">${I.eyeoff}</button>`}
      ${P.live && (P.liveSlides || []).length > 1 ? `<button class="btn" data-act="stanzas-proj">${I.list}${big ? 'Estrofas' : ''}</button>` : ''}
    </div></div>`;
}

// fila de una canción en la pestaña Alabanzas: al proyector y/o a la transmisión
function songRow(so) {
  const L = S.live.lower, P = S.proj;
  const lp = P?.livePayload || {};
  const onProj = !!P?.live && lp.kind === 'song' && (P.data.lists.flatMap((l) => l.items).find((x) => x.id === lp.itemId)?.ref === so.id);
  const onStream = L?.kind === 'lyric' && L.songId === so.id;
  return `<li><div class="pj-row">
    <span class="lv-row-txt"><b>${esc(so.title)}</b><small>${esc([so.author, so.category].filter(Boolean).join(' · ') || so.sections.map((x) => x.label).join(' · '))}</small></span>
    <button class="lv-pill ${onProj || onStream ? 'on' : ''}" data-act="song-show" data-id="${so.id}">${onProj || onStream ? 'En pantalla' : 'Mostrar'}</button>
  </div></li>`;
}

// ---------------------------------------------------------------- fondo base del proyector (cuando no hay nada proyectado)
function mediaOpts(type, cur) {
  const list = S.media.filter((m) => m.type === type);
  const extra = cur && !list.some((m) => m.url === cur) ? `<option value="${esc(cur)}" selected>${esc(cur.split('/').pop())}</option>` : '';
  return '<option value="">— Elige —</option>' + extra + list.map((m) => `<option value="${esc(m.url)}" ${cur === m.url ? 'selected' : ''}>${esc(m.title || m.name)}</option>`).join('');
}
// botón "Subir" para ventanas: lo subido queda elegido en el selector indicado
const upBtn = (kind, into, label) => `<label class="btn sm">${I.upload}${label || (kind === 'video' ? 'Subir video' : 'Subir foto')}<input type="file" class="hidden" accept="${kind}/*" data-upload-into='${into}'></label>`;
function baseEditor() {
  pdSync();
  let b = pd.settings.base;
  const fresh = () => (b = pd.settings.base);
  const imgs = () => S.media.filter((x) => x.type === 'image');
  const body = () => { fresh(); return `
    <div class="field"><span>Tipo de fondo</span><div class="seg">${[['animated', 'Degradado animado'], ['gradient', 'Degradado'], ['color', 'Color'], ['image', 'Una foto'], ['slideshow', 'Fotos en secuencia'], ['video', 'Un video en bucle']].map(([v, l]) => `<button data-bt="${v}" class="${b.type === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    ${['animated', 'gradient', 'color'].includes(b.type) ? `<div class="fields"><label class="field"><span>Color</span><input type="color" data-bc="color" value="${esc(b.color)}"></label>${b.type !== 'color' ? `<label class="field"><span>Color 2</span><input type="color" data-bc="color2" value="${esc(b.color2)}"></label>` : ''}</div>` : ''}
    ${b.type === 'image' ? `<div class="row" style="align-items:flex-end"><label class="field" style="flex:1"><span>Foto</span><select data-bc="image">${mediaOpts('image', b.image)}</select></label>${upBtn('image', 'select[data-bc="image"]')}</div>` : ''}
    ${b.type === 'video' ? `<div class="row" style="align-items:flex-end"><label class="field" style="flex:1"><span>Video (se repite sin parar, sin sonido)</span><select data-bc="video">${mediaOpts('video', b.video)}</select></label>${upBtn('video', 'select[data-bc="video"]')}</div>` : ''}
    ${b.type === 'slideshow' ? `<div class="field"><span>Fotos (se pasan en este orden)</span>
        <div class="pj-media">${imgs().map((m) => { const on = b.images.includes(m.url); return `<button class="pj-tile ${on ? 'sel' : ''}" data-bimg="${esc(m.url)}"><img src="${esc(m.url)}" alt=""><span>${esc(m.name)}</span><em>${on ? '✓ ' + (b.images.indexOf(m.url) + 1) : '+ Agregar'}</em></button>`; }).join('') || '<div class="empty" style="grid-column:1/-1">Sube fotos a la biblioteca.</div>'}</div></div>
      <div class="row" style="margin:-4px 0 10px">${upBtn('image', 'slideshow', 'Subir fotos')}</div>
      <label class="field"><span>Cambiar de foto cada ${b.interval} segundos</span><input type="range" min="3" max="30" step="1" data-bn="interval" value="${b.interval}"></label>` : ''}
    ${['image', 'slideshow', 'video'].includes(b.type) ? `<label class="field"><span>Oscurecer · ${Math.round(b.dim * 100)}%</span><input type="range" min="0" max="0.8" step="0.05" data-bn="dim" value="${b.dim}"></label>` : ''}
    <div class="row" style="margin-top:6px"><label class="switch"><input type="checkbox" data-blogo ${b.logo ? 'checked' : ''}>Mostrar el logo de la iglesia encima</label></div>`; };
  modal(`<div class="sheet-head"><h3>Fondo base del proyector</h3><button class="btn ghost" data-close>Listo</button></div>
    <p class="pj-note" style="margin-top:-6px">Es lo que se ve cuando no hay nada proyectado, en lugar de negro. La pantalla negra sigue disponible cuando la pidas.</p>
    <div class="pj-mon" style="margin:12px 0 16px"><iframe src="/projection.html?preview=live" title="Proyector" tabindex="-1"></iframe></div>
    <div id="be-body">${body()}</div>`, (el) => {
    el.querySelector('.modal').classList.add('sheet', 'wide');
    const redraw = () => { el.querySelector('#be-body').innerHTML = body(); };
    const changed = (re) => { pdSave('settings', 200); if (re) redraw(); };
    el.addEventListener('click', (e) => {
      const t = e.target.closest('button'); if (!t) return;
      fresh();
      if (t.dataset.bt) { b.type = t.dataset.bt; changed(true); }
      else if (t.dataset.bimg) { const u = t.dataset.bimg; b.images = b.images.includes(u) ? b.images.filter((x) => x !== u) : [...b.images, u]; changed(true); }
    });
    el.addEventListener('ekko-uploaded', (e) => { fresh(); if (e.target.dataset.uploadInto === 'slideshow') { b.images = [...b.images, e.detail.url]; changed(true); } });
    el.addEventListener('input', (e) => {
      const x = e.target;
      fresh();
      if (x.dataset.bc) b[x.dataset.bc] = x.value;
      else if (x.dataset.bn) b[x.dataset.bn] = Number(x.value);
      else if (x.dataset.blogo !== undefined) b.logo = x.checked;
      else return;
      changed(x.tagName === 'SELECT' || x.type === 'checkbox' || x.type === 'range');
    });
  });
}

async function flushProj() {
  for (const k of [...pdDirty]) { clearTimeout(pdTimers[k]); try { await send('proj.save', { section: k, value: pd[k] }); } catch {} pdDirty.delete(k); }
}
async function projShow(args) {
  await flushProj();
  try {
    const r = await send('proj.show', args || {});
    if (r?.opened) toast('El proyector estaba cerrado: se abrió solo', 'ok');
    if (r && r.opened === false) toast(r.reason, 'err');
  } catch (e) { toast(e.message, 'err'); }
}

// selector de fondo (para una canción o un elemento): usa el de la plantilla, o uno propio
function bgPicker(title, current, onChange) {
  const b = current ? clone(current) : { type: 'template', color: '#0b1230', color2: '#020308', image: '', video: '', dim: 0.45 };
  const body = () => `
    <div class="field"><span>Fondo</span><div class="seg">${[['template', 'El de la plantilla'], ['animated', 'Degradado animado'], ['gradient', 'Degradado'], ['color', 'Color'], ['image', 'Imagen'], ['video', 'Video']].map(([v, l]) => `<button data-bt="${v}" class="${b.type === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    ${['animated', 'gradient', 'color'].includes(b.type) ? `<div class="fields"><label class="field"><span>Color</span><input type="color" data-bc="color" value="${esc(b.color)}"></label>${b.type !== 'color' ? `<label class="field"><span>Color 2</span><input type="color" data-bc="color2" value="${esc(b.color2)}"></label>` : ''}</div>` : ''}
    ${['image', 'video'].includes(b.type) ? `<label class="field"><span>${b.type === 'image' ? 'Imagen' : 'Video'}</span><select data-bc="${b.type}">${mediaOpts(b.type, b[b.type])}</select></label>
      <label class="field"><span>Oscurecer · ${Math.round((b.dim ?? 0.45) * 100)}%</span><input type="range" min="0" max="0.85" step="0.05" data-bn="dim" value="${b.dim ?? 0.45}"></label>
      ${upBtn(b.type, `select[data-bc="${b.type}"]`, b.type === 'image' ? 'Subir imagen' : 'Subir video')}` : ''}`;
  modal(`<div class="sheet-head"><h3>${esc(title)}</h3><button class="btn ghost" data-close>Listo</button></div><p class="pj-note" style="margin-top:-6px">Se ve en el proyector al instante si esto está proyectado.</p><div id="bp-body">${body()}</div>`, (el) => {
    el.querySelector('.modal').classList.add('sheet');
    const apply = (re) => { onChange(b.type === 'template' ? null : clone(b)); if (re) el.querySelector('#bp-body').innerHTML = body(); };
    el.addEventListener('click', (e) => { const t = e.target.closest('button[data-bt]'); if (t) { b.type = t.dataset.bt; apply(true); } });
    el.addEventListener('input', (e) => {
      const x = e.target;
      if (x.dataset.bc) b[x.dataset.bc] = x.value; else if (x.dataset.bn) b[x.dataset.bn] = Number(x.value); else return;
      apply(x.tagName === 'SELECT' || x.type === 'range');
    });
  });
}

// ---------------------------------------------------------------- acciones de proyección
Object.assign(Actions, {
  'pj-tab': (d) => { ls.set('pjTab', d.tab); lastViewHtml = ''; renderView(true); },
  'pj-favs': () => { ls.set('pjFav', !ls.get('pjFav', false)); lastViewHtml = ''; renderView(true); },
  'pj-cat': (d, el) => { ls.set('pjCat', el.value); lastViewHtml = ''; renderView(true); },
  'pj-star': (d) => { const s = pd.songs.find((x) => x.id === d.id); s.favorite = !s.favorite; pdSave('songs', 0); lastViewHtml = ''; renderView(true); },
  'pj-song-new': () => songEditor({ id: uid(), title: '', author: '', category: '', favorite: false, sections: [{ id: uid(), label: 'Estrofa 1', text: '' }, { id: 'c' + uid(), label: 'Coro', text: '' }], order: [] }),
  'pj-song-edit': (d) => songEditor(pd.songs.find((x) => x.id === d.id)),
  'pj-add': (d) => addToList({ kind: d.kind, ref: d.ref || '', title: d.title || '' }),
  'pj-add-text': () => {
    const text = $('#pj-t-text').value.trim(), title = $('#pj-t-title').value.trim();
    if (!text && !title) return toast('Escribe el texto de la diapositiva.', 'err');
    addToList({ kind: 'text', title, text });
  },
  'pj-add-cd': () => { const time = $('#pj-cd').value; if (!time) return toast('Elige la hora en que empieza.', 'err'); addToList({ kind: 'countdown', time, title: 'Comenzamos en' }); },
  'pj-verse-find': async () => {
    const ref = $('#pj-ref').value.trim(); if (!ref) return;
    try {
      const v = await send('bible.lookup', { ref, version: $('#pj-ver').value });
      const nv = { id: uid(), ...v };
      draft.verses.push(nv); save('verses', 0);
      addToList({ kind: 'verse', ref: nv.id });
    } catch (e) { toast(e.message, 'err'); }
  },
  'pj-list-pick': (d, el) => { pd.activeList = el.value; pdSave('activeList', 0); lastViewHtml = ''; renderView(true); },
  'pj-list-new': () => {
    modal(`<h3>Nueva lista</h3><input id="nl-name" placeholder="Ej. Domingo en la mañana" style="margin-top:12px"><div class="row end" style="margin-top:16px"><button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="nl-ok">Crear</button></div>`, (el, close) => {
      el.querySelector('#nl-ok').onclick = () => { const name = el.querySelector('#nl-name').value.trim() || 'Culto'; const l = { id: uid(), name, items: [] }; pd.lists.push(l); pd.activeList = l.id; pdSave('lists', 0); pdSave('activeList', 0); close(); lastViewHtml = ''; renderView(true); };
    });
  },
  'pj-item-tpl': (d, el) => { const it = pjList().items.find((x) => x.id === d.id) || pjList().items[+d.i]; it.template = el.value || undefined; pdSave('lists', 0); },
  'pj-item-sound': (d) => { const it = pjList().items.find((x) => x.id === d.id) || pjList().items[+d.i]; it.sound = it.sound === false; pdSave('lists', 0); lastViewHtml = ''; renderView(true); },
  'pj-item-move': (d) => { listMove(pjList().items, +d.i, +d.dir); pdSave('lists', 0); lastViewHtml = ''; renderView(true); },
  'pj-item-del': (d) => { pjList().items.splice(+d.i, 1); pdSave('lists', 0); lastViewHtml = ''; renderView(true); },
  'pj-prepare': async (d) => { if (pdDirty.has('lists')) { clearTimeout(pdTimers.lists); await send('proj.save', { section: 'lists', value: pd.lists }).catch(() => {}); pdDirty.delete('lists'); } run('proj.prepare', { itemId: d.id, slide: 0 }); },
  'pj-prep-slide': (d) => run('proj.prepare', { itemId: S.proj.preview.itemId, slide: +d.i }),
  'pj-show': () => projShow(),
  // abrir desde la biblioteca: se agrega a la lista (si no está) y muestra sus diapositivas
  'pj-lib-open': async (d) => {
    await flushProj();
    try { await send('proj.openItem', { kind: d.kind, ref: d.ref, title: d.title || '' }); } catch (e) { toast(e.message, 'err'); }
  },
  // tocar una diapositiva: sale en el proyector (o solo se prepara, según la opción)
  'pj-slide': (d) => {
    const itemId = S.proj.preview?.itemId;
    if (!itemId) return;
    if (pd.settings.clickShows !== false) projShow({ itemId, slide: +d.i });
    else run('proj.prepare', { itemId, slide: +d.i });
  },
  'pj-clickmode': (d) => { pd.settings.clickShows = d.v === '1'; pdSave('settings', 0); lastViewHtml = ''; renderView(true); },
  'pj-item-bg': (d) => {
    const it = pjList().items.find((x) => x.id === d.id);
    const song = it.kind === 'song' ? pd.songs.find((x) => x.id === it.ref) : null;
    bgPicker(song ? 'Fondo de esta canción' : 'Fondo de este elemento', it.bg || song?.bg || null, (bg) => {
      if (song) { song.bg = bg || undefined; delete it.bg; pdSave('songs', 0); } else it.bg = bg || undefined;
      pdSave('lists', 0);
    });
  },
  'pj-go': (d) => send('proj.go', { dir: +d.dir }).then((r) => { if (r?.end) toast('Es la última diapositiva de la lista.'); if (r?.start) toast('Es la primera diapositiva.'); }).catch((e) => toast(e.message, 'err')),
  'pj-hide': () => run('proj.hide'),
  'pj-restore': () => run('proj.restore'),
  'pj-restore-last': () => run('proj.restore'),
  'pj-screens': () => run('proj.screens', {}, 'Pantallas actualizadas'),
  'pj-screen': (d, el) => { pd.settings.screen = el.value; pdSave('settings', 0); },
  'pj-open': (d) => run('proj.open', { screen: $('[data-act="pj-screen"]')?.value || pd.settings.screen, windowed: !!d.windowed }, d.windowed ? 'Ventana de prueba abierta' : 'Proyector abierto'),
  'pj-close': () => run('proj.close', {}, 'Proyector cerrado'),
  'pj-templates': () => templatesEditor(),
  'pj-to-base': () => run('proj.base'),
  'pj-base': () => baseEditor(),
});

// búsqueda de canciones e importación de archivos de texto
$('#view').addEventListener('input', (e) => {
  if (e.target.id !== 'pj-q') return;
  ls.set('pjQ', e.target.value);
  clearTimeout(window.__pjq);
  window.__pjq = setTimeout(() => { lastViewHtml = ''; renderView(true); const i = $('#pj-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250);
});
$('#view').addEventListener('change', async (e) => {
  if (e.target.id !== 'pj-import') return;
  const files = [...e.target.files]; if (!files.length) return;
  let ok = 0; const fails = [];
  for (const f of files) {
    if (f.size > 5 * 1024 * 1024) { fails.push(f.name + ' (muy grande)'); continue; }
    try { ok += await send('proj.importSongs', { text: await f.text(), filename: f.name, category: '' }); }
    catch { fails.push(f.name); }
  }
  if (ok) toast(`${ok} canción(es) importada(s)`, 'ok');
  if (fails.length) toast('No se pudo leer: ' + fails.join(', '), 'err');
  e.target.value = '';
});

// atajos del proyector en el computador: Re Pág / Av Pág (o flechas con Shift) pasan diapositivas, B = pantalla negra
document.addEventListener('keydown', (e) => {
  if (!S || e.target.matches('input, textarea, select') || document.querySelector('.modal-back')) return;
  // Av Pág / Re Pág: pasan diapositivas del proyector desde cualquier pantalla
  if ((e.key === 'PageDown' || e.key === 'PageUp') && (S.proj?.live || S.proj?.preview)) { e.preventDefault(); return Actions['pj-go']({ dir: e.key === 'PageDown' ? 1 : -1 }); }
  if (view !== 'projection' || isSimple()) return;
  if ((e.shiftKey && e.key === 'ArrowRight') || e.key === ' ') { e.preventDefault(); Actions['pj-go']({ dir: 1 }); }
  if (e.shiftKey && e.key === 'ArrowLeft') { e.preventDefault(); Actions['pj-go']({ dir: -1 }); }
  if (e.key.toLowerCase() === 'b') S.proj.hidden ? Actions['pj-restore']() : Actions['pj-hide']();
  if (e.key === 'Enter' && S.proj.preview) Actions['pj-show']();
});

// modo sencillo: hoja grande para el proyector
SHEETS.projector = () => {
  pdSync();
  const P = S.proj, list = pjList();
  sheet('Proyector', `
    <p class="pj-note" style="margin:-4px 0 12px">${!P.window.open ? 'El proyector está cerrado. Ábrelo en Modo técnico → Proyección.' : P.hidden ? 'La pantalla está en negro.' : 'Toca lo que quieres proyectar.'}</p>
    <div class="s-list">${list.items.map((it) => `<button class="s-option ${it.id === P.live?.itemId ? 'on' : ''}" data-pick="${it.id}"><b>${esc(itemTitle(it))}</b><small>${KIND[it.kind]}</small></button>`).join('') || '<div class="empty">La lista del culto está vacía.</div>'}</div>
    <div class="vstep big" style="margin-top:14px"><button class="btn" id="pjs-prev">${I.left}Anterior</button><span></span><button class="btn primary" id="pjs-next">Siguiente${I.right}</button></div>
    <button class="btn block" id="pjs-black" style="margin-top:10px;min-height:52px">${P.hidden ? 'Volver a mostrar' : 'Pantalla negra'}</button>`,
  (el, close) => {
    bindSheet(el, close, (id) => run('proj.show', { itemId: id, slide: 0 }));
    el.querySelector('#pjs-prev').onclick = () => Actions['pj-go']({ dir: -1 });
    el.querySelector('#pjs-next').onclick = () => Actions['pj-go']({ dir: 1 });
    el.querySelector('#pjs-black').onclick = () => { close(); S.proj.hidden ? Actions['pj-restore']() : Actions['pj-hide'](); };
  });
};

// ================================================================== perfiles de evento (Culto dominical, Ayuno, Estudio bíblico…)
const PROFILE_SECTIONS = ['design', 'screen', 'intro', 'outro', 'sequence', 'automations', 'moments', 'broadcast'];
const activeProfile = () => (S.profiles?.list || []).find((p) => p.id === S.profiles?.active);

function eventProfilesCard() {
  const P = S.profiles || { list: [] };
  const act = activeProfile();
  const fmt = (t) => new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short' });
  return `<div class="card">
    <h3>${I.list}Perfil del evento ${act ? `<span class="tag pill ok"><span class="dot"></span>${esc(act.name)}</span>` : ''}</h3>
    <p class="hint keep">Guarda el estilo de cada tipo de evento: diseño, intro y cierre, orden del culto, automatizaciones, videos y el estilo del proyector. La prédica, el predicador y los versículos no se guardan aquí: esos cambian cada día.</p>
    <ul class="lv-list">${P.list.map((p) => `<li><div class="pj-row">
        <span class="lv-row-txt"><b>${esc(p.name)} ${p.draft ? '<span class="pf-draft">Borrador</span>' : ''}</b><small>${p.steps} momentos · guardado ${fmt(p.savedAt)}</small></span>
        ${p.id === P.active ? '<span class="lv-pill on">En uso</span>' : `<button class="btn sm primary" data-act="pf-apply" data-id="${p.id}" data-name="${esc(p.name)}">Usar</button>`}
        <button class="btn icon sm ghost" data-act="pf-menu" data-id="${p.id}" aria-label="Opciones de ${esc(p.name)}">⋯</button>
      </div></li>`).join('') || '<div class="empty">Aún no hay perfiles. Deja todo como te gusta para un tipo de evento y guárdalo.</div>'}</ul>
    <div class="row" style="margin-top:14px">
      ${act ? `<button class="btn" data-act="pf-update" data-id="${act.id}">${I.save}Guardar cambios en “${esc(act.name)}”</button>` : ''}
      <button class="btn ${act ? 'ghost' : 'primary'}" data-act="pf-new">${I.plus}Guardar como nuevo perfil</button>
    </div>
  </div>`;
}

function profileNameModal(title, initial, onOk, withDraft = true) {
  modal(`<h3>${esc(title)}</h3>
    <div class="row" style="gap:6px;margin:12px 0">${['Culto dominical', 'Culto de oración', 'Ayuno', 'Estudio bíblico', 'Jóvenes', 'Vigilia', 'Evento especial'].map((n) => `<button class="chip" data-sug="${n}">${n}</button>`).join('')}</div>
    <input id="pf-name" value="${esc(initial || '')}" placeholder="Nombre del perfil o del evento">
    ${withDraft ? '<label class="switch" style="margin-top:14px"><input type="checkbox" id="pf-draft">Guardar como borrador (todavía no lo uso)</label>' : ''}
    <div class="row end" style="margin-top:18px"><button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="pf-ok">Guardar</button></div>`,
  (el, close) => {
    const inp = el.querySelector('#pf-name');
    setTimeout(() => inp.focus(), 50);
    el.querySelectorAll('[data-sug]').forEach((b) => (b.onclick = () => { inp.value = b.dataset.sug; inp.focus(); }));
    const ok = () => { const name = inp.value.trim(); if (!name) return toast('Escribe el nombre del perfil.', 'err'); close(); onOk(name, !!el.querySelector('#pf-draft')?.checked); };
    el.querySelector('#pf-ok').onclick = ok;
    inp.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
  });
}

// antes de guardar un perfil se envían los cambios pendientes, para que quede lo que se ve en pantalla
async function flushSections() {
  for (const k of [...dirty]) { clearTimeout(saveTimers[k]); try { await send('config.save', { section: k, value: draft[k] }); } catch {} dirty.delete(k); }
  if (typeof pdDirty !== 'undefined') for (const k of [...pdDirty]) { clearTimeout(pdTimers[k]); try { await send('proj.save', { section: k, value: pd[k] }); } catch {} pdDirty.delete(k); }
}

Object.assign(Actions, {
  'pf-new': () => profileNameModal('Guardar como nuevo perfil', '', async (name, isDraft) => {
    await flushSections();
    run('profile.save', { name, draft: isDraft }, isDraft ? `Borrador “${name}” guardado` : `Perfil “${name}” guardado y en uso`);
  }),
  'pf-update': async (d) => {
    const p = S.profiles.list.find((x) => x.id === d.id);
    if (!(await confirmBox('Guardar cambios', `El perfil “${p.name}” quedará con el diseño, la intro, el cierre y el orden del culto que tienes ahora.`, 'Guardar', false))) return;
    await flushSections();
    run('profile.save', { id: d.id, draft: false }, 'Perfil actualizado');
  },
  'pf-apply': async (d) => {
    if (S.obs.streaming && !(await confirmBox('Cambiar de perfil en vivo', `Estás transmitiendo. Al usar “${d.name}” cambian el diseño y el orden del culto ahora mismo.`, 'Cambiar', false))) return;
    for (const k of PROFILE_SECTIONS) dirty.delete(k);
    if (typeof pdDirty !== 'undefined') { pdDirty.delete('templates'); pdDirty.delete('settings'); }
    run('profile.apply', { id: d.id }, `Usando “${d.name}”`);
  },
  'pf-menu': (d) => {
    const p = S.profiles.list.find((x) => x.id === d.id);
    sheet(p.name, `<div class="s-list pf-menu">
      ${p.draft ? '<button class="s-option" data-pick="publish"><b>Quitar de borradores</b><small>Queda listo para usar</small></button>' : ''}
      <button class="s-option" data-pick="rename"><b>Cambiar nombre</b></button>
      <button class="s-option" data-pick="dup"><b>Duplicar</b><small>Para crear otro parecido</small></button>
      <button class="s-option danger" data-pick="del">${I.trash}Eliminar perfil</button></div>`,
    (el, close) => bindSheet(el, close, async (k) => {
      if (k === 'publish') run('profile.publish', { id: p.id }, 'Listo para usar');
      if (k === 'rename') profileNameModal('Cambiar nombre', p.name, (name) => run('profile.rename', { id: p.id, name }, 'Nombre cambiado'), false);
      if (k === 'dup') run('profile.duplicate', { id: p.id }, 'Copia guardada como borrador');
      if (k === 'del' && (await confirmBox('Eliminar perfil', `“${p.name}” se borrará. El diseño actual no cambia.`, 'Eliminar'))) run('profile.delete', { id: p.id }, 'Perfil eliminado');
    }));
  },
});

// modo sencillo: elegir el perfil de hoy antes de empezar
SHEETS.profiles = () => {
  const list = (S.profiles?.list || []).filter((p) => !p.draft);
  sheet('¿Qué evento es hoy?', `<div class="s-list">${list.map((p) => `<button class="s-option ${p.id === S.profiles.active ? 'on' : ''}" data-pick="${p.id}"><b>${esc(p.name)}</b><small>${p.steps} momentos</small></button>`).join('') || '<div class="empty">No hay perfiles. Créalos en Modo técnico → Culto.</div>'}</div>`,
    (el, close) => bindSheet(el, close, (id) => { const p = list.find((x) => x.id === id); Actions['pf-apply']({ id, name: p.name }); }));
};

// ================================================================== título de la transmisión y vista previa en plataformas
// El título se arma con datos del día. Las plataformas no permiten cambiarlo por la clave de transmisión,
// así que EKKO lo deja listo para copiar (conectar cuentas de YouTube/Facebook queda en PENDIENTES.md).
function fillBroadcast(tpl) {
  const c = draft, act = typeof activeProfile === 'function' ? activeProfile() : null;
  const fecha = new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const map = { iglesia: c.church.name, 'prédica': c.service.title, predica: c.service.title, predicador: c.service.preacher, serie: c.service.series, fecha: fecha.charAt(0).toUpperCase() + fecha.slice(1), evento: act?.name || '' };
  return String(tpl || '').replace(/\{([^}]+)\}/g, (m, k) => map[k.trim().toLowerCase()] ?? m).replace(/\s*[·|]\s*(?=[·|]|$)/g, '').trim();
}
const broadcastTitle = () => fillBroadcast(draft.broadcast?.title);
const broadcastDesc = () => fillBroadcast(draft.broadcast?.description);

function broadcastCard() {
  return `<div class="card">
    <h3>${I.title}Título de la transmisión</h3>
    <p class="hint keep">Se arma solo con los datos del día. En YouTube se pone solo si conectas el canal; en las demás plataformas, tócalo para copiarlo y pegarlo.</p>
    ${input('broadcast.title', 'Formato del título', 'placeholder="{iglesia} · {prédica}"')}
    ${textarea('broadcast.description', 'Formato de la descripción', 'rows="3"')}
    <div class="row" style="gap:6px;margin:-4px 0 14px">${['{iglesia}', '{prédica}', '{predicador}', '{serie}', '{fecha}', '{evento}'].map((v) => `<button class="chip ghost" data-act="bc-var" data-v="${v}">${v}</button>`).join('')}</div>
    <div class="bc-prev"><small>Así queda hoy</small><button class="bc-copy" data-act="copy" data-text="${esc(broadcastTitle())}"><b>${esc(broadcastTitle()) || '—'}</b><em>${I.copy}Copiar</em></button>
      <button class="bc-copy" data-act="copy" data-text="${esc(broadcastDesc())}"><span>${esc(broadcastDesc()).replace(/\n/g, '<br>') || '—'}</span><em>${I.copy}Copiar</em></button></div>
    ${youtubeBox()}
  </div>`;
}
// YouTube: conectar el canal de la iglesia y poner el título solo al empezar
function youtubeBox() {
  const y = S.yt || {};
  if (!y.available) return '';
  const last = y.last ? `<p class="yt-last ${y.last.ok ? 'ok' : 'err'}">${esc(y.last.text)}</p>` : '';
  if (!y.connected) return `<div class="yt-box">
      <div class="yt-row"><span class="yt-ico">${NETWORKS.youtube.icon}</span><span class="yt-txt"><b>YouTube</b><small>${y.connecting ? 'Termina de entrar con tu cuenta en la ventana que se abrió en el computador.' : 'Conecta el canal y EKKO pondrá el título y la descripción solo.'}</small></span>
      <button class="btn ${y.connecting ? '' : 'primary'}" data-act="yt-connect">${y.connecting ? 'Abrir otra vez' : 'Conectar con YouTube'}</button></div>${last}</div>`;
  return `<div class="yt-box">
    <div class="yt-row"><span class="yt-ico">${y.channel?.thumb ? `<img src="${esc(y.channel.thumb)}" alt="">` : NETWORKS.youtube.icon}</span><span class="yt-txt"><b>${esc(y.channel?.title || 'YouTube conectado')}</b><small>Canal de YouTube conectado</small></span>
      <button class="btn sm ghost" data-act="yt-disconnect">Desconectar</button></div>
    ${ytManaged()
      ? `<div class="yt-opts">
          <p class="hint keep" style="margin:12px 0 10px">EKKO crea una transmisión por culto con este título, sin clave. YouTube pide decir si es para niños: EKKO responde que no.</p>
          <div class="field"><span>Quién la puede ver</span>${seg('broadcast.ytPrivacy', [['public', 'Pública'], ['unlisted', 'Con el enlace'], ['private', 'Privada']])}</div>
          <div class="field"><span>Retraso</span>${seg('broadcast.ytLatency', [['normal', 'Normal (mejor calidad)'], ['low', 'Bajo'], ['ultraLow', 'Mínimo']])}</div>
          ${y.studioUrl ? `<a class="btn sm" href="${esc(y.studioUrl)}" target="_blank" rel="noopener">${I.link}Ver en YouTube Studio</a>` : ''}
        </div>`
      : `<div class="row" style="margin-top:12px;justify-content:space-between">${toggle('broadcast.autoYoutube', 'Poner el título solo al iniciar la transmisión')}
      <button class="btn sm" data-act="yt-title">Ponerlo ahora</button></div>
      <button class="btn primary block" style="margin-top:12px" data-act="yt-use-account">Transmitir con la cuenta (sin copiar la clave)</button>`}
    ${thumbBox()}
    <div class="row" style="margin-top:12px">${toggle('broadcast.ytChat', 'Ver los comentarios y peticiones de oración en En vivo')}</div>
    <p class="hint keep">Los comentarios llegan cada 30 segundos a 3 minutos.</p>
    ${last}
  </div>`;
}
// miniatura automática: vista previa con los datos de hoy
let thumbStamp = Date.now();
// foto del predicador para la miniatura de YouTube (opcional; queda mejor en PNG sin fondo)
function preacherPhotoRow(small = false) {
  const ph = draft.service.preacherPhoto;
  return `<div class="pp-row${small ? ' sm' : ''}">
    <span class="pp-pic">${ph ? `<img src="${esc(ph)}" alt="">` : I.image}</span>
    <span class="pp-txt"><b>Foto del predicador</b><small>${ph ? 'Sale a la derecha en la miniatura de YouTube.' : 'Opcional. Queda mejor en PNG sin fondo (recortada).'}</small></span>
    <label class="btn sm">${I.upload}${ph ? 'Cambiar' : 'Subir'}<input type="file" class="hidden" accept="image/*" data-upload="service.preacherPhoto"></label>
    ${ph ? '<button class="btn sm ghost" data-act="pp-clear">Quitar</button>' : ''}
  </div>`;
}
Actions['pp-clear'] = () => { draft.service.preacherPhoto = ''; save('service', 0); thumbStamp = Date.now(); lastViewHtml = ''; renderView(true); };
// la vista previa se vuelve a pedir cuando cambia lo que sale en la miniatura (título, predicador, foto, iglesia)
function thumbVer() {
  const s = [draft.service.title, draft.service.preacher, draft.service.preacherPhoto, draft.church.name, draft.church.logo].join('|');
  let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
function thumbBox() {
  return `<div class="yt-thumb">
    <div class="row" style="justify-content:space-between;margin:14px 0 10px">${toggle('broadcast.ytThumb', 'Miniatura automática con el título de la prédica')}<button class="btn sm ghost" data-act="thumb-refresh">${I.refresh}Ver cómo queda</button></div>
    ${draft.broadcast.ytThumb !== false ? preacherPhotoRow(true) : ''}
    ${draft.broadcast.ytThumb !== false ? `<img class="thumb-prev" src="/api/thumbnail.png?token=${esc(ls.get('token') || '')}&t=${thumbStamp}-${thumbVer()}" alt="Miniatura" loading="lazy" onerror="this.hidden=true">` : ''}
  </div>`;
}
Actions['thumb-refresh'] = () => { thumbStamp = Date.now(); lastViewHtml = ''; renderView(true); };
const ytManaged = () => !!S.yt?.connected && draft.stream.destinations.some((d) => d.enabled && d.platform === 'youtube' && d.managed && !d.vertical);
Object.assign(Actions, {
  'yt-connect': async () => {
    if (!location.hostname.match(/^(localhost|127\.0\.0\.1)$/)) toast('La ventana para entrar con Google se abre en el computador de transmisión.', 'ok');
    try { await send('yt.connect'); } catch (e) { toast(e.message, 'err'); }
  },
  'yt-disconnect': async () => { if (!(await confirmBox('Desconectar YouTube', 'EKKO dejará de poner el título solo en este canal.', 'Desconectar'))) return; run('yt.disconnect', {}, 'YouTube desconectado'); },
  'yt-title': () => run('yt.setTitle', {}, 'Título puesto en YouTube'),
  // usar la cuenta en el destino de YouTube (o crearlo si no hay)
  'yt-use-account': (d) => {
    const list = draft.stream.destinations;
    let dest = d.i != null ? list[+d.i] : list.find((x) => x.platform === 'youtube' && !x.vertical);
    if (!dest) { dest = { id: uid(), platform: 'youtube', name: 'YouTube', url: '', key: '', enabled: true, vertical: false }; list.push(dest); }
    dest.managed = true; dest.enabled = true;
    save('stream', 0); lastViewHtml = ''; renderView(true);
    toast('Listo: YouTube va con la cuenta conectada, sin clave', 'ok');
  },
  'yt-manual': (d) => { const dest = draft.stream.destinations[+d.i]; dest.managed = false; dest.key = ''; save('stream', 0); lastViewHtml = ''; renderView(true); },
});

const PLATFORM_LINKS = {
  youtube: ['YouTube Studio', 'https://studio.youtube.com/channel/UC/livestreaming'],
  facebook: ['Facebook (Productor en vivo)', 'https://www.facebook.com/live/producer'],
  instagram: ['Instagram', 'https://www.instagram.com/'],
  twitch: ['Twitch (Administrador)', 'https://dashboard.twitch.tv/stream-manager'],
  kick: ['Kick', 'https://kick.com/dashboard/stream'],
};
function platformLinks() {
  const ps = [...new Set(draft.stream.destinations.filter((d) => d.enabled).map((d) => d.platform))].filter((p) => PLATFORM_LINKS[p]);
  return ps.map((p) => `<a class="btn sm" href="${PLATFORM_LINKS[p][1]}" target="_blank" rel="noopener">${I.link}${PLATFORM_LINKS[p][0]}</a>`).join('');
}

// banner mientras se envía la señal de prueba
function testSignalBanner(big = false) {
  if (!S.live.testSignal || !S.obs.streaming) return '';
  return `<div class="test-banner ${big ? 'big' : ''}">
    <b>Señal de prueba · todavía no estás en vivo para el público</b>
    <span>Abre YouTube Studio o Facebook: ahí ves la vista previa. Pon el título y, cuando todo esté bien, toca <b>Salir en vivo</b>.${' '}En la plataforma también hay que tocar “Transmitir” si tiene el inicio automático apagado.</span>
    <div class="row">${platformLinks()}<button class="btn sm" data-act="copy" data-text="${esc(broadcastTitle())}">${I.copy}Copiar título</button></div>
    <div class="row"><button class="btn live" data-act="service-start">${I.play}Salir en vivo</button><button class="btn ghost" data-act="test-stop">Detener prueba</button></div>
  </div>`;
}

Object.assign(Actions, {
  'bc-var': (d) => {
    draft.broadcast.title = (draft.broadcast.title || '') + (draft.broadcast.title ? ' ' : '') + d.v;
    save('broadcast', 0); lastViewHtml = ''; renderView(true);
  },
  'test-start': () => {
    const n = draft.stream.destinations.filter((d) => d.enabled).length;
    if (!n) return toast('Primero agrega una plataforma en Transmisión.', 'err');
    modal(`<h3>Probar en las plataformas</h3>
      <p>EKKO va a enviar la señal para que veas la <b>vista previa</b> en YouTube Studio o en Facebook, sin salir en vivo todavía.</p>
      <ol class="test-steps">
        <li>Toca <b>Enviar señal de prueba</b>.</li>
        <li>Abre la plataforma: verás la imagen en su vista previa. Copia el título: <b>${esc(broadcastTitle())}</b></li>
        <li>Cuando todo esté bien, toca <b>Salir en vivo</b> en EKKO y “Transmitir” en la plataforma.</li>
      </ol>
      <div class="notice" style="margin:12px 0 0">En YouTube, si el <b>inicio automático</b> está activado en la configuración de la transmisión, el público lo verá enseguida. Apágalo para que solo tú veas la vista previa.</div>
      <div class="row end" style="margin-top:16px"><button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="ts-go">Enviar señal de prueba</button></div>`,
    (el, close) => { el.querySelector('#ts-go').onclick = () => { close(); run('stream.test', {}, 'Señal de prueba enviada. Revisa la vista previa en la plataforma.'); }; });
  },
  'test-stop': () => run('stream.stop', {}, 'Señal de prueba detenida'),
});

// ================================================================== letra de alabanza: diseño propio (transmisión)
function lyricsDesignCard() {
  const l = draft.design.lyrics || {};
  const own = l.style && l.style !== 'same';
  return `<div class="card">
    <h3>${ICONS.music}Letra de alabanza en la transmisión</h3>
    <p class="hint keep">Un diseño aparte para la letra de las canciones, distinto al de los demás gráficos.</p>
    <div class="field"><span>Estilo</span>${seg('design.lyrics.style', [['same', 'Igual que los demás'], ['glass', 'Elegante'], ['solid', 'Sólido'], ['minimal', 'Minimalista'], ['diagonal', 'Moderno']])}</div>
    ${own ? `<div class="row" style="margin-bottom:12px">${toggle('design.lyrics.useDesign', 'Usar los colores del diseño').replace('data-bind', 'data-rerender data-bind')}</div>
      ${l.useDesign === false ? `<div class="fields">
        <label class="field"><span>Fondo</span><input type="color" data-bind="design.lyrics.primary" value="${esc(l.primary)}"></label>
        <label class="field"><span>Acento</span><input type="color" data-bind="design.lyrics.accent" value="${esc(l.accent)}"></label>
        <label class="field"><span>Texto</span><input type="color" data-bind="design.lyrics.text" value="${esc(l.text)}"></label></div>` : ''}` : ''}
    ${range('design.lyrics.size', 'Tamaño del texto', 28, 80, 1, FMT.px)}
    <div class="row" style="margin:-4px 0 14px">${toggle('design.lyrics.autoSize', 'Achicar solo si la estrofa es larga')}</div>
    <div class="field"><span>Posición</span>${seg('design.lyrics.align', [['left', 'Izquierda'], ['center', 'Centro'], ['right', 'Derecha']])}</div>
    ${range('design.lyrics.height', 'Altura (subirla)', 0, 500, 10, FMT.px)}
    <div class="row" style="justify-content:space-between">${toggle('design.lyrics.showTitle', 'Mostrar el nombre de la canción')}
      <button class="btn sm" data-act="lyric-try">${I.eye}Probar en la transmisión</button></div>
  </div>`;
}

// ================================================================== estrofas: ver todas y saltar a cualquiera (proyector o transmisión)
let stanzaModal = null; // 'proj' | 'lyric'
function stanzaBody() {
  if (stanzaModal === 'proj') {
    const P = S.proj, lp = P.livePayload || {};
    const slides = P.liveSlides || [];
    if (!P.live || !slides.length) return '<div class="empty">No hay nada proyectado.</div>';
    return `<p class="pj-note" style="margin:-6px 0 12px">${esc(lp.slide?.title || '')} · toca la estrofa que quieres mostrar</p>
      <div class="pj-slides-grid stanza-grid">${slides.map((s, i) => `<button class="pj-card ${lp.index === i ? 'live' : ''}" data-stanza="${i}"><small>${esc(s.label || s.ref || 'Diapositiva ' + (i + 1))}${lp.index === i ? ' · <b>en pantalla</b>' : ''}</small><span>${esc(s.text || '')}</span></button>`).join('')}</div>`;
  }
  const L = S.live.lower, slides = S.lyricSlides || [];
  if (!L || L.kind !== 'lyric' || !slides.length) return '<div class="empty">No hay letra en la transmisión.</div>';
  return `<p class="pj-note" style="margin:-6px 0 12px">${esc(L.title)} · toca la estrofa que quieres en la transmisión</p>
    <div class="pj-slides-grid stanza-grid">${slides.map((s, i) => `<button class="pj-card ${L.part === i ? 'live' : ''}" data-stanza="${i}"><small>${esc(s.label || 'Diapositiva ' + (i + 1))}${L.part === i ? ' · <b>en pantalla</b>' : ''}</small><span>${esc(s.text || '')}</span></button>`).join('')}</div>`;
}
function openStanzas(kind) {
  stanzaModal = kind;
  modal(`<div class="sheet-head"><h3>${kind === 'proj' ? 'Estrofas en el proyector' : 'Estrofas en la transmisión'}</h3><button class="btn ghost" data-close>Cerrar</button></div><div id="stanza-body">${stanzaBody()}</div>`, (el, close) => {
    el.querySelector('.modal').classList.add('sheet', 'wide');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-stanza]'); if (!b) return;
      const i = +b.dataset.stanza;
      if (stanzaModal === 'proj') send('proj.show', { itemId: S.proj.live.itemId, slide: i }).catch((err) => toast(err.message, 'err'));
      else send('gfx.lower', { kind: 'lyric', data: { songId: S.live.lower.songId, part: i }, seconds: null }).catch((err) => toast(err.message, 'err'));
    });
    const obs = new MutationObserver(() => { if (!document.getElementById('stanza-body')) { stanzaModal = null; obs.disconnect(); } });
    obs.observe($('#modal-root'), { childList: true });
  });
}
// se actualiza en vivo mientras la ventana está abierta (sin cerrarla)
const _rsStanza = renderStatus;
renderStatus = function () {
  _rsStanza();
  const b = document.getElementById('stanza-body');
  if (b && stanzaModal) { const html = stanzaBody(); if (b.dataset.h !== html) { b.dataset.h = html; const st = b.querySelector('.stanza-grid')?.scrollTop || 0; b.innerHTML = html; const g = b.querySelector('.stanza-grid'); if (g) g.scrollTop = st; } }
};

Object.assign(Actions, {
  'stanzas-proj': () => openStanzas('proj'),
  'stanzas-lyric': () => openStanzas('lyric'),
  'lyric-try': () => {
    const so = S.proj?.data.songs?.[0];
    if (!so) return toast('Crea una canción en Proyección para probar.', 'err');
    run('gfx.lower', { kind: 'lyric', data: { songId: so.id, part: 0 }, seconds: 10 }, 'Mira la vista previa: la letra se quita sola en 10 segundos');
  },
});

// ================================================================== alabanzas del culto: lista preparada + búsqueda rápida
const allSongs = () => S.proj?.data.songs || [];
const songById = (id) => allSongs().find((s) => s.id === id);
const plain = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const preparedSongs = () => (draft.service.songs || []).map(songById).filter(Boolean);
// primero las que coinciden por título o autor, luego por la letra
function songMatches(q, limit = 8) {
  const n = plain(q).trim();
  if (!n) return [];
  const all = allSongs();
  const byTitle = all.filter((s) => plain(s.title).includes(n) || plain(s.author).includes(n));
  const byText = all.filter((s) => !byTitle.includes(s) && s.sections.some((x) => plain(x.text).includes(n)));
  return [...byTitle, ...byText].slice(0, limit);
}
function songResults(mode, q) {
  if (!q.trim()) return '';
  const r = songMatches(q);
  if (!r.length) return '<div class="empty">No encontré esa canción.</div>';
  if (mode === 'live') return r.map((so) => songRow(so)).join('');
  const have = draft.service.songs || [];
  return r.map((so) => `<li><div class="pj-row"><span class="lv-row-txt"><b>${esc(so.title)}</b><small>${esc(so.author || so.sections.map((x) => x.label).join(' · '))}</small></span>
    ${have.includes(so.id) ? '<span class="lv-pill on">Ya está</span>' : `<button class="lv-pill" data-act="svc-song-add" data-id="${so.id}">+ Agregar</button>`}</div></li>`).join('');
}
const songFind = (mode, ph = 'Buscar otra canción por título o letra…') => `<div class="song-find"><input data-songq="${mode}" placeholder="${ph}" autocomplete="off"><ul class="lv-list" data-songres="${mode}"></ul></div>`;
document.addEventListener('input', (e) => {
  const m = e.target.dataset?.songq;
  if (!m) return;
  const box = e.target.parentElement.querySelector('[data-songres]');
  if (box) box.innerHTML = songResults(m, e.target.value);
});
// lo que se ve en En vivo y en el modo sencillo: la lista de hoy y, debajo, buscar cualquier otra
function liveSongsPanel() {
  if (!allSongs().length) return '<div class="empty">Crea las canciones en <b>Proyección</b>.</div>';
  const list = preparedSongs();
  return `${list.length ? `<ul class="lv-list">${list.map((so) => songRow(so)).join('')}</ul>` : '<div class="empty">No hay alabanzas preparadas. Prepáralas en <b>Culto</b>, o búscala aquí abajo.</div>'}
    ${songFind('live')}`;
}
// tarjeta en Culto
function serviceSongsCard() {
  const list = preparedSongs();
  return `<div class="card">
    <h3>${ICONS.music}Alabanzas de hoy</h3>
    <p class="hint keep">Busca y agrega las canciones del culto en orden. En vivo solo verás estas (y puedes buscar otra si hace falta).</p>
    ${allSongs().length ? songFind('prep', 'Buscar canción por título o letra…') : '<div class="empty">Aún no hay canciones. Créalas o impórtalas en <b>Proyección</b>.</div>'}
    <div class="list" style="margin-top:12px">
      ${list.map((so, i) => `<div class="item"><div class="item-head"><span class="num">${i + 1}</span><span style="flex:1;font-weight:700">${esc(so.title)}</span>
        <button class="btn icon ghost" data-act="svc-song-move" data-i="${i}" data-dir="-1" title="Subir" ${i ? '' : 'disabled'}>${I.up}</button>
        <button class="btn icon ghost" data-act="svc-song-del" data-i="${i}" title="Quitar">${I.trash}</button></div></div>`).join('')}
    </div>
  </div>`;
}
function svcSongsChanged() { draft.service.songs = preparedSongs().map((s) => s.id); save('service', 0); lastViewHtml = ''; renderView(true); }
Object.assign(Actions, {
  'svc-song-add': (d) => {
    draft.service.songs = [...(draft.service.songs || []), d.id];
    svcSongsChanged();
    toast('Agregada a las alabanzas de hoy', 'ok');
    setTimeout(() => document.querySelector('[data-songq="prep"]')?.focus(), 30);
  },
  'svc-song-del': (d) => { draft.service.songs = preparedSongs().map((s) => s.id).filter((_, i) => i !== +d.i); svcSongsChanged(); },
  'svc-song-move': (d) => { const a = preparedSongs().map((s) => s.id); const i = +d.i, j = i + +d.dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; draft.service.songs = a; svcSongsChanged(); },
});

// ================================================================== compartir el enlace del en vivo (WhatsApp, Facebook…)
function liveLinks() {
  const out = [];
  const soc = (n) => draft.socials.find((x) => x.network === n && x.handle)?.handle?.trim();
  const yt = S.yt?.watchUrl || (() => { const h = soc('youtube'); if (!h) return null; return /^https?:/.test(h) ? h : `https://www.youtube.com/${h.startsWith('@') ? h : '@' + h}/live`; })();
  if (yt) out.push(['YouTube', yt]);
  const fb = soc('facebook');
  if (fb && draft.stream.destinations.some((d) => d.enabled && d.platform === 'facebook')) out.push(['Facebook', /^https?:/.test(fb) ? fb : `https://www.facebook.com/${fb.replace(/^@/, '')}/live`]);
  return out;
}
function shareText() {
  const links = liveLinks();
  return [`🔴 ¡Estamos en vivo! ${broadcastTitle()}`, '', ...links.map(([n, u]) => `${n}: ${u}`)].join('\n').trim();
}
Actions['share-live'] = () => {
  const links = liveLinks();
  modal(`<div class="sheet-head"><h3>Compartir el en vivo</h3><button class="btn ghost" data-close>Cerrar</button></div>
    ${links.length ? '' : '<div class="notice">Agrega el usuario de YouTube o Facebook en Diseño y redes (o conecta YouTube) para que el mensaje lleve el enlace.</div>'}
    <label class="field"><span>Mensaje</span><textarea id="share-txt" rows="5">${esc(shareText())}</textarea></label>
    <div class="row share-btns">
      <button class="btn primary" id="sh-wa">${NETWORKS.whatsapp.icon}WhatsApp</button>
      ${links[0] ? `<button class="btn" id="sh-fb">${NETWORKS.facebook.icon}Facebook</button>` : ''}
      <button class="btn" id="sh-copy">${I.copy}Copiar</button>
      ${navigator.share ? `<button class="btn" id="sh-more">${I.share}Más…</button>` : ''}
    </div>
    ${storyBox()}`, (el) => {
    el.querySelector('.modal').classList.add('sheet');
    const txt = () => el.querySelector('#share-txt').value;
    // dentro de la app EKKO Pastor, WhatsApp y Facebook se abren en su propia app
    const open = (u) => (window.EkkoNative ? window.EkkoNative.openExternal(u) : window.open(u, '_blank', 'noopener'));
    el.querySelector('#sh-wa').onclick = () => open('https://wa.me/?text=' + encodeURIComponent(txt()));
    el.querySelector('#sh-fb')?.addEventListener('click', () => open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(links[0][1])));
    el.querySelector('#sh-copy').onclick = async () => { try { await navigator.clipboard.writeText(txt()); toast('Mensaje copiado', 'ok'); } catch { el.querySelector('#share-txt').select(); document.execCommand('copy'); toast('Mensaje copiado', 'ok'); } };
    el.querySelector('#sh-more')?.addEventListener('click', () => navigator.share({ text: txt() }).catch(() => {}));
    el.querySelector('#sh-story').onclick = (e) => shareStory(e.currentTarget, links[0]?.[1] || '');
  });
};
// imagen vertical para el estado de WhatsApp: título, predicador, foto y logo; el enlace va como texto debajo
function storyBox() {
  return `<div class="story-box">
    <img class="story-prev" src="/api/story.png?token=${esc(ls.get('token') || '')}&t=${Date.now()}" alt="" onerror="this.hidden=true">
    <div class="story-txt"><b>Para el estado de WhatsApp</b><small>Una imagen con la prédica, el predicador y el logo. El enlace va debajo.</small>
      <button class="btn primary" id="sh-story">${NETWORKS.whatsapp.icon}Subir al estado</button></div>
  </div>`;
}
async function shareStory(btn, link) {
  btn.disabled = true;
  try {
    const r = await fetch('/api/story.png?token=' + encodeURIComponent(ls.get('token') || ''));
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'No se pudo crear la imagen.');
    const blob = await r.blob();
    // dentro de la app EKKO Pastor: la lista de compartir de Android (ahí sale WhatsApp → Mi estado)
    if (window.EkkoNative) {
      const b64 = await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
      if (!window.EkkoNative.shareImage(b64, link, 'en-vivo.png')) throw new Error('No se pudo abrir la lista para compartir.');
      return;
    }
    const file = new File([blob], 'en-vivo.png', { type: 'image/png' });
    // en el celular (con https) se abre la lista de compartir: ahí sale WhatsApp → Mi estado
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: link }).catch(() => {}); return; }
    // si no se puede (conexión sin https): se guarda la imagen y se copia el enlace
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = 'en-vivo.png'; document.body.append(a); a.click(); a.remove();
    if (link) copyText(link);
    toast(link ? 'Imagen guardada y enlace copiado. En WhatsApp: Estados → elige la imagen → pega el enlace.' : 'Imagen guardada. Súbela a tu estado de WhatsApp.', 'ok');
  } catch (e) { toast(e.message, 'err'); } finally { btn.disabled = false; }
}
function copyText(t) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(t).catch(() => {});
  const x = document.createElement('textarea'); x.value = t; document.body.append(x); x.select(); document.execCommand('copy'); x.remove();
}

// ================================================================== foto del momento en alta calidad
// OBS da la imagen tal como sale al aire, en el tamaño completo (no la de YouTube, que llega comprimida).
// Se guarda en el computador (Imágenes → EKKO) y en el aparato desde donde se tocó el botón.
const photoBtn = () => `<button class="lv-photo" data-act="photo" title="Guarda la imagen de este momento en alta calidad" aria-label="Tomar foto en alta calidad">${I.photo}<span>Foto</span></button>`;
Actions.photo = async (d, btn) => {
  if (btn.disabled) return;
  btn.disabled = true; btn.classList.add('busy');
  try {
    const r = await fetch('/api/foto.png?token=' + encodeURIComponent(ls.get('token') || ''), { method: 'POST' });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'No se pudo tomar la foto.');
    const name = decodeURIComponent(r.headers.get('x-ekko-name') || 'EKKO.png');
    const blob = await r.blob();
    const local = window.__local && !window.EkkoNative;
    // en este mismo computador ya quedó guardada: no se descarga otra copia
    if (local) return toast('Foto guardada en el computador: Imágenes → EKKO', 'ok');
    // en la app EKKO Pastor: a la galería del celular (o, en la app vieja, la lista de compartir)
    if (window.EkkoNative) {
      const b64 = await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
      if (window.EkkoNative.saveImage) {
        if (!window.EkkoNative.saveImage(b64, name)) throw new Error('No se pudo guardar en el celular. La foto quedó en el computador.');
        return toast('Foto guardada en la galería del celular (álbum EKKO) y en el computador.', 'ok');
      }
      window.EkkoNative.shareImage(b64, '', name);
      return toast('Elige dónde guardarla, por ejemplo Fotos. También quedó en el computador.', 'ok');
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    toast('Foto descargada. También quedó en el computador: Imágenes → EKKO', 'ok');
  } catch (e) { toast(e.message, 'err'); } finally { btn.disabled = false; btn.classList.remove('busy'); }
};

// ================================================================== comentarios y peticiones de oración (YouTube)
let chatFilter = 'all';
function chatPanel() {
  const c = S.chat || { messages: [] };
  if (!S.yt?.connected) return '<div class="empty">Conecta YouTube en <b>Transmisión</b> para ver aquí los comentarios.</div>';
  if (!c.on) return '<div class="empty">Los comentarios están apagados en Transmisión → Título de la transmisión.</div>';
  const list = c.messages.filter((m) => chatFilter === 'all' || m.prayer).slice().reverse();
  const prayers = c.messages.filter((m) => m.prayer).length;
  const onScreen = S.live.lower?.chatId;
  return `<div class="chat-head"><div class="seg">${[['all', 'Todos'], ['prayer', `Peticiones de oración${prayers ? ' · ' + prayers : ''}`]].map(([v, l]) => `<button type="button" data-act="chat-filter" data-val="${v}" class="${chatFilter === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${prayers ? '<button class="btn sm ghost" data-act="chat-copy">' + I.copy + 'Copiar peticiones</button>' : ''}</div>
    ${c.error ? `<p class="yt-last err">${esc(c.error)}</p>` : ''}
    <ul class="lv-list chat-list">${list.map((m) => `<li class="chat-msg ${m.prayer ? 'prayer' : ''}">
      ${m.avatar ? `<img src="${esc(m.avatar)}" alt="">` : '<span class="chat-av"></span>'}
      <span class="chat-txt"><b>${esc(m.author)}</b><span>${esc(m.text)}</span></span>
      <button class="btn icon ghost ${m.prayer ? 'on' : ''}" data-act="chat-prayer" data-id="${esc(m.id)}" title="Marcar como petición de oración">${ICONS.heart}</button>
      <button class="lv-pill ${onScreen === m.id ? 'on' : ''}" data-act="chat-show" data-id="${esc(m.id)}">${onScreen === m.id ? 'En pantalla' : 'Mostrar'}</button>
    </li>`).join('') || `<div class="empty">${S.obs.streaming ? 'Todavía no hay comentarios. Aparecen solos cada 20 segundos.' : 'Los comentarios aparecen cuando estés transmitiendo.'}</div>`}</ul>`;
}
Object.assign(Actions, {
  'chat-filter': (d) => { chatFilter = d.val; lastViewHtml = ''; renderView(true); refreshChatSheet(); },
  'chat-show': (d) => (S.live.lower?.chatId === d.id ? run('gfx.hideLower') : run('chat.show', { id: d.id })),
  'chat-prayer': (d) => run('chat.prayer', { id: d.id }),
  'chat-copy': async () => {
    const t = (S.chat?.messages || []).filter((m) => m.prayer).map((m) => `• ${m.author}: ${m.text}`).join('\n');
    try { await navigator.clipboard.writeText('Peticiones de oración\n\n' + t); toast('Peticiones copiadas', 'ok'); } catch { toast('No se pudo copiar', 'err'); }
  },
  'chat-sheet': () => sheet('Comentarios', `<div id="chat-sheet-body">${chatPanel()}</div>`, (el) => el.querySelector('.modal').classList.add('wide')),
});
function refreshChatSheet() { const b = document.getElementById('chat-sheet-body'); if (b) { const h = chatPanel(); if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; } } }
const _rsChat = renderStatus;
renderStatus = function () { _rsChat(); refreshChatSheet(); };

// ================================================================== composiciones multicámara (como en televisión)
function layoutsCard() {
  const K = S.meta.layoutKinds || {};
  const cams = draft.cameras;
  const imgs = (S.media || []).filter((m) => m.type === 'image');
  const vids = (S.media || []).filter((m) => m.type === 'video');
  return `<div class="card" style="margin-top:18px">
    <div class="row between"><div style="flex:1;min-width:240px"><h3>${I.cams}Varias cámaras a la vez</h3>
      <p class="hint" style="margin:4px 0 0">Como en televisión: dos o más cámaras sobre un fondo tuyo. Cada composición aparece en En vivo como una cámara más.</p></div>
      <button class="btn" data-act="layout-add" ${cams.length ? '' : 'disabled'}>${I.plus}Nueva composición</button></div>
    <div class="grid two" style="margin-top:14px">${(draft.layouts || []).map((l, i) => {
      const n = K[l.kind]?.slots || 2, b = l.bg || {};
      return `<div class="item">
        <div class="item-head"><input data-bind="layouts.${i}.name" value="${esc(l.name)}" style="flex:1;font-weight:800">
          <button class="btn icon ghost" data-act="layout-del" data-i="${i}" title="Eliminar">${I.trash}</button></div>
        <div class="field"><span>Forma</span>${seg(`layouts.${i}.kind`, Object.entries(K).map(([k, v]) => [k, v.name]))}</div>
        <div class="layout-mini k-${esc(l.kind)}">${Array.from({ length: n }, (_, j) => `<span>${j + 1}</span>`).join('')}</div>
        <div class="fields">${Array.from({ length: n }, (_, j) => `<label class="field"><span>${l.kind === 'pip' ? (j ? 'Pequeña' : 'Grande') : 'Cámara ' + (j + 1)}</span><select data-act="layout-slot" data-i="${i}" data-j="${j}">${cams.map((c) => `<option value="${esc(c.id)}" ${l.slots?.[j] === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>`).join('')}</div>
        ${l.kind !== 'pip' ? `<div class="field"><span>Fondo</span>${seg(`layouts.${i}.bg.type`, [['design', 'El del diseño'], ['image', 'Una foto'], ['video', 'Un video'], ['gradient', 'Degradado'], ['color', 'Color']])}</div>
          ${b.type === 'image' ? `<label class="btn sm" style="margin-bottom:10px">${I.upload}Subir foto<input type="file" class="hidden" accept="image/*" data-upload="layouts.${i}.bg.image"></label><label class="field"><span>Foto</span><select data-bind="layouts.${i}.bg.image"><option value="">— Elige —</option>${imgs.map((m) => `<option value="${esc(m.url)}" ${b.image === m.url ? 'selected' : ''}>${esc(m.title || m.name)}</option>`).join('')}</select></label>` : ''}
          ${b.type === 'video' ? `<label class="btn sm" style="margin-bottom:10px">${I.upload}Subir video<input type="file" class="hidden" accept="video/*" data-upload="layouts.${i}.bg.video"></label><label class="field"><span>Video (sin sonido, en bucle)</span><select data-bind="layouts.${i}.bg.video"><option value="">— Elige —</option>${vids.map((m) => `<option value="${esc(m.url)}" ${b.video === m.url ? 'selected' : ''}>${esc(m.title || m.name)}</option>`).join('')}</select></label>` : ''}
          ${['gradient', 'color'].includes(b.type) ? `<div class="fields"><label class="field"><span>Color</span><input type="color" data-bind="layouts.${i}.bg.color1" value="${esc(b.color1 || draft.design.primary)}"></label>${b.type === 'gradient' ? `<label class="field"><span>Color 2</span><input type="color" data-bind="layouts.${i}.bg.color2" value="${esc(b.color2 || '#000000')}"></label>` : ''}</div>` : ''}
          <div class="row">${toggle(`layouts.${i}.frame`, 'Marco con el color de acento')}</div>` : '<p class="hint keep">La primera cámara ocupa toda la pantalla y la segunda va pequeña en la esquina.</p>'}
      </div>`;
    }).join('') || '<div class="empty" style="grid-column:1/-1">Aún no hay composiciones.</div>'}</div>
    ${(draft.layouts || []).length ? '<p class="hint" style="margin:12px 0 0">Los cambios se aplican en OBS solos en unos segundos.</p>' : ''}
  </div>`;
}
Object.assign(Actions, {
  'layout-add': () => {
    const cams = draft.cameras;
    draft.layouts = draft.layouts || [];
    draft.layouts.push({ id: uid(), name: `Composición ${draft.layouts.length + 1}`, kind: 'side', slots: [cams[0]?.id, cams[1]?.id || cams[0]?.id, cams[2]?.id || cams[0]?.id, cams[3]?.id || cams[0]?.id], bg: { type: 'design' }, frame: true });
    save('layouts', 0); lastViewHtml = ''; renderView(true);
  },
  'layout-del': async (d) => {
    const l = draft.layouts[+d.i];
    if (!(await confirmBox('Eliminar composición', l.name, 'Eliminar'))) return;
    draft.layouts.splice(+d.i, 1); save('layouts', 0); lastViewHtml = ''; renderView(true);
  },
  'layout-slot': (d, el) => { const l = draft.layouts[+d.i]; l.slots = l.slots || []; l.slots[+d.j] = el.value; save('layouts'); },
});

// ================================================================== recortes para redes
const pendingMarks = () => (S.marks || []).filter((m) => !m.made);
function clipsBanner() {
  const n = pendingMarks().length;
  if (!n || S.obs.streaming) return '';
  return `<button type="button" class="clips-banner" data-act="clips-open">${I.mark}<span><b>${n} momento${n > 1 ? 's' : ''} marcado${n > 1 ? 's' : ''}</b><small>Toca para sacar los recortes para redes</small></span></button>`;
}
function clipsCard() {
  const all = S.marks || [];
  return `<div class="card">
    <h3>${I.mark}Recortes para redes</h3>
    <p class="hint keep">Durante el culto toca <b>Marcar momento</b> cuando pase algo especial. Aquí lo conviertes en un video corto (vertical para Reels, TikTok y Shorts). No hace falta grabar todo el culto: si no grabas, OBS guarda solo los últimos 2 minutos de cada momento.</p>
    ${all.length ? `<button class="btn primary" data-act="clips-open">${I.mark}Ver los momentos marcados · ${all.length}</button>` : '<div class="empty">Aún no hay momentos marcados.</div>'}
  </div>`;
}
const fmtClock = (t) => new Date(t).toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit' });
const fmtSec = (x) => { x = Math.max(0, Math.round(x)); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); };
function clipsList() {
  const all = (S.marks || []).slice().reverse();
  return all.map((m) => `<div class="item clip-row"><div class="row" style="flex-wrap:nowrap">
      <span style="flex:1;min-width:0"><b>${esc(m.label || 'Momento de las ' + fmtClock(m.at))}</b><small style="display:block;color:var(--dim)">${new Date(m.at).toLocaleDateString('es', { day: 'numeric', month: 'short' })} · ${m.source === 'rec' ? 'de la grabación' : 'últimos 2 minutos'}${m.made ? ' · <span style="color:#6fdc9b">recorte creado</span>' : ''}</small></span>
      ${m.ready ? `<button class="btn sm primary" data-act="clip-edit" data-id="${esc(m.id)}">Crear recorte</button>` : '<span class="lv-pill">Al terminar la grabación</span>'}
      <button class="btn icon ghost" data-act="clip-del" data-id="${esc(m.id)}" title="Borrar">${I.trash}</button></div></div>`).join('') || '<div class="empty">No hay momentos marcados.</div>';
}
Object.assign(Actions, {
  'clip-mark': async () => { try { const r = await send('clip.mark'); toast(`Momento guardado (${r.count})`, 'ok'); } catch (e) { toast(e.message, 'err'); } },
  'clips-open': () => sheet('Recortes para redes', `<div class="list" id="clips-list">${clipsList()}</div>`, (el) => el.querySelector('.modal').classList.add('wide')),
  'clip-del': async (d) => { if (!(await confirmBox('Borrar momento', 'Se borra la marca (los recortes ya creados no se tocan).', 'Borrar'))) return; await run('clip.delete', { id: d.id }); Actions['clips-open'](); },
  'clip-edit': async (d) => {
    let w;
    try { w = await send('clip.window', { id: d.id }); } catch (e) { return toast(e.message, 'err'); }
    const len = w.to - w.from;
    let a = Math.max(0, w.t - 30 - w.from), b = Math.min(len, w.t - w.from);
    if (b - a < 5) { a = Math.max(0, len - 30); b = len; }
    const tok = encodeURIComponent(ls.get('token') || '');
    modal(`<div class="sheet-head"><h3>Crear recorte</h3><button class="btn ghost" data-close>Cerrar</button></div>
      <div class="clip-video"><video id="cv" src="/api/clip/${encodeURIComponent(d.id)}/preview.mp4?token=${tok}" controls playsinline preload="auto"></video><div class="clip-wait" id="cw">Preparando la vista previa…</div></div>
      <div class="fields">
        <label class="field"><span>Empieza · <b id="ca">${fmtSec(a)}</b></span><input type="range" id="ra" min="0" max="${len}" step="0.5" value="${a}"></label>
        <label class="field"><span>Termina · <b id="cb">${fmtSec(b)}</b></span><input type="range" id="rb" min="0" max="${len}" step="0.5" value="${b}"></label>
      </div>
      <p class="hint" id="cdur" style="margin-top:-4px"></p>
      <div class="field"><span>Formato</span><div class="seg" id="cfmt"><button type="button" data-v="1" class="on">Vertical (Reels, TikTok, Shorts)</button><button type="button" data-v="0">Horizontal</button></div></div>
      <label class="field"><span>Texto encima (opcional)</span><input id="ctitle" value="${esc(draft.service.title !== 'Título de la prédica' ? draft.service.title : '')}" placeholder="Ej. Fe que mueve montañas"></label>
      <div class="row end"><button class="btn primary" id="cmake">${I.mark}Crear recorte</button></div>`, (el, close) => {
      el.querySelector('.modal').classList.add('sheet', 'wide');
      const v = el.querySelector('#cv'), ra = el.querySelector('#ra'), rb = el.querySelector('#rb');
      let vertical = true;
      const upd = (seek) => {
        if (+ra.value > +rb.value - 3) { if (seek === ra) rb.value = Math.min(len, +ra.value + 3); else ra.value = Math.max(0, +rb.value - 3); }
        el.querySelector('#ca').textContent = fmtSec(+ra.value); el.querySelector('#cb').textContent = fmtSec(+rb.value);
        el.querySelector('#cdur').textContent = `Duración: ${fmtSec(+rb.value - +ra.value)}${+rb.value - +ra.value > 90 ? ' · para Reels y TikTok es mejor menos de 90 segundos' : ''}`;
        if (seek && v.readyState) v.currentTime = +seek.value;
      };
      ra.oninput = () => upd(ra); rb.oninput = () => upd(rb); upd();
      v.addEventListener('loadeddata', () => { el.querySelector('#cw').hidden = true; v.currentTime = +ra.value; });
      v.addEventListener('error', () => { el.querySelector('#cw').textContent = 'No se pudo preparar la vista previa. Igual puedes crear el recorte.'; });
      v.addEventListener('timeupdate', () => { if (v.currentTime > +rb.value) v.pause(); });
      el.querySelectorAll('#cfmt button').forEach((btn) => btn.onclick = () => { vertical = btn.dataset.v === '1'; el.querySelectorAll('#cfmt button').forEach((x) => x.classList.toggle('on', x === btn)); });
      el.querySelector('#cmake').onclick = async (e) => {
        const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'Creando… (puede tardar un minuto)';
        try {
          await send('clip.make', { id: d.id, start: w.from + +ra.value, end: w.from + +rb.value, vertical, title: el.querySelector('#ctitle').value });
          toast('Recorte listo: se abrió la carpeta “Recortes EKKO”', 'ok'); close();
        } catch (err) { toast(err.message, 'err'); btn.disabled = false; btn.textContent = 'Crear recorte'; }
      };
    });
  },
});
const _rsClips = renderStatus;
renderStatus = function () { _rsClips(); const l = document.getElementById('clips-list'); if (l) { const h = clipsList(); if (l.dataset.h !== h) { l.dataset.h = h; l.innerHTML = h; } } };

// ================================================================== equipo sin tarjeta de video
Actions['light-mode'] = async () => {
  if (S.obs.streaming || S.obs.recording) return toast('Haz este cambio fuera del aire (sin transmitir ni grabar).', 'err');
  if (!(await confirmBox('Equipo sin tarjeta de video', 'EKKO pone OBS en 720p a 30 cuadros, con el codificador por hardware del equipo y la vertical liviana. Los gráficos no cambian.', 'Aplicar', false))) return;
  try {
    const r = await send('obs.lightMode');
    modal(`<h3>Listo</h3><ul class="light-list">${r.done.map((x) => `<li class="ok">${esc(x)}</li>`).join('')}${r.todo.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><div class="row end"><button class="btn primary" data-close>Entendido</button></div>`);
  } catch (e) { toast(e.message, 'err'); }
};

// ================================================================== galería: todo lo que se ha subido a EKKO
let galType = 'all', galQ = '';
const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
function galleryList() {
  const q = plain(galQ).trim();
  return (S.media || []).filter((m) => (galType === 'all' || m.type === galType) && (!q || plain(m.title + ' ' + m.name).includes(q)));
}
function galleryGrid() {
  const list = galleryList();
  return list.map((m) => `<div class="gal-tile">
      <a class="gal-thumb" href="${esc(m.url)}" target="_blank" rel="noopener" title="Ver">${m.type === 'video' ? `<video src="${esc(m.url)}#t=1" muted preload="metadata"></video><span class="gal-badge">Video</span>` : m.type === 'image' ? `<img src="${esc(m.url)}" loading="lazy" alt="">` : `<span class="gal-audio">${ICONS.music}</span><span class="gal-badge">Música</span>`}</a>
      <input class="gal-name" data-gal-rename="${esc(m.name)}" value="${esc(m.title)}" aria-label="Nombre" title="Toca para cambiar el nombre">
      <div class="gal-foot"><small>${fmtSize(m.size)} · ${new Date(m.at).toLocaleDateString('es', { day: 'numeric', month: 'short' })}</small>
        <button class="btn icon ghost" data-act="media-del" data-name="${esc(m.name)}" title="Borrar de EKKO">${I.trash}</button></div>
    </div>`).join('') || `<div class="empty" style="grid-column:1/-1">${(S.media || []).length ? 'No hay archivos con ese filtro.' : 'Aún no has subido nada. Toca “Subir”.'}</div>`;
}
Views.gallery = function () {
  const all = S.media || [];
  const count = (t) => all.filter((m) => t === 'all' || m.type === t).length;
  const total = all.reduce((a, m) => a + (m.size || 0), 0);
  return `<div class="card">
    <div class="row between"><div style="flex:1;min-width:240px"><h3>${I.image}Galería</h3>
      <p class="hint" style="margin:4px 0 0">Todo lo que has subido a EKKO: fotos, videos y música. Toca el nombre para cambiarlo. Borrar aquí solo lo quita de EKKO, nunca el original de tu computador.</p></div>
      <label class="btn primary">${I.upload}Subir<input type="file" class="hidden" multiple accept="image/*,video/*,audio/*" id="gal-up"></label></div>
    <div class="row gal-tools">
      <div class="seg">${[['all', 'Todo'], ['image', 'Fotos'], ['video', 'Videos'], ['audio', 'Música']].map(([v, l]) => `<button type="button" data-act="gal-type" data-v="${v}" class="${galType === v ? 'on' : ''}">${l} · ${count(v)}</button>`).join('')}</div>
      <input id="gal-q" placeholder="Buscar por nombre…" value="${esc(galQ)}" autocomplete="off">
      <small style="color:var(--dim)">${all.length} archivo${all.length === 1 ? '' : 's'} · ${fmtSize(total)}</small>
    </div>
    <div class="gal-grid" id="gal-grid">${galleryGrid()}</div>
  </div>`;
};
Actions['gal-type'] = (d) => { galType = d.v; lastViewHtml = ''; renderView(true); };
$('#view').addEventListener('input', (e) => { if (e.target.id === 'gal-q') { galQ = e.target.value; const g = $('#gal-grid'); if (g) g.innerHTML = galleryGrid(); } });
// cambiar el nombre al salir del campo (o con Enter)
$('#view').addEventListener('change', async (e) => {
  const t = e.target;
  if (t.dataset.galRename !== undefined) {
    try { await send('media.rename', { name: t.dataset.galRename, title: t.value }); toast('Nombre cambiado', 'ok'); } catch (err) { toast(err.message, 'err'); }
  }
  if (t.id === 'gal-up' && t.files.length) {
    const files = [...t.files];
    let ok = 0;
    for (const f of files) { try { await uploadMedia(f); ok++; } catch (err) { toast(`${f.name}: ${err.message}`, 'err'); } }
    if (ok) toast(ok === 1 ? 'Archivo subido' : `${ok} archivos subidos`, 'ok');
    t.value = '';
  }
});
$('#view').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset?.galRename !== undefined) e.target.blur(); });

// ================================================================== si el celular no abre EKKO (Ajustes → Controlar desde el celular)
let hotspotAsked = false, phoneHelpOpen = false;
// el desplegable queda como lo dejaste aunque la pantalla se actualice
document.addEventListener('toggle', (e) => { if (e.target.classList?.contains('phone-help')) phoneHelpOpen = e.target.open; }, true);
function phoneHelpBox() {
  const h = S.hotspot || {};
  if (!hotspotAsked) { hotspotAsked = true; setTimeout(() => send('hotspot.status').catch(() => {})); }
  return `<details class="phone-help" ${phoneHelpOpen ? 'open' : ''}>
    <summary>¿El celular no abre EKKO?</summary>
    <ol class="phone-steps">
      <li>El celular tiene que estar en <b>la misma red</b> que este computador. Si la dirección del celular empieza distinto a la de arriba, están en redes distintas.</li>
      <li>Si sale “tiempo de espera agotado”, deja entrar al celular en el firewall de Windows: <button class="btn sm" data-act="fw-allow">Permitir el celular</button> <small>(Windows pide permiso una vez)</small></li>
    </ol>
    <div class="hs-box">
      <b>Segunda opción: Wi-Fi propio del computador</b>
      <p class="hint keep" style="margin:4px 0 10px">El computador crea su propio Wi-Fi (aunque esté por cable) y el celular se conecta ahí; siempre quedan en la misma red. El celular sigue teniendo internet. Necesita tarjeta Wi-Fi en el computador.</p>
      ${h.available === false ? `<div class="notice">${esc(h.error || 'Este computador no tiene tarjeta Wi-Fi.')}</div>`
        : h.on ? `<div class="hs-on">
            <div class="hs-qr"><img src="${h.wifiQr || ''}" alt=""><small>1. Escanea para unirte al Wi-Fi</small></div>
            <div class="hs-qr"><img src="${h.urlQr || ''}" alt=""><small>2. Escanea para abrir EKKO</small></div>
            <div class="hs-data"><span>Wi-Fi: <b>${esc(h.ssid)}</b></span><span>Clave: <b>${esc(h.pass)}</b></span><span>Dirección: <b>${esc(h.url || '')}</b></span><span>${h.clients || 0} conectado(s)</span>
              <button class="btn sm ghost" data-act="hs-off">Apagar el Wi-Fi propio</button></div></div>`
        : `${h.error ? `<div class="notice">${esc(h.error)}</div>` : ''}<button class="btn" data-act="hs-on" ${h.available === null ? 'disabled' : ''}>${h.available === null ? 'Revisando…' : 'Encender el Wi-Fi propio'}</button>`}
    </div>
  </details>`;
}
Object.assign(Actions, {
  'hs-on': () => run('hotspot.on', {}, 'Wi-Fi del computador encendido'),
  'hs-off': () => run('hotspot.off', {}, 'Wi-Fi del computador apagado'),
  'fw-allow': () => run('system.firewall', {}, 'Windows te va a pedir permiso: toca “Sí”'),
});

// ================================================================== entrar desde internet (túnel de Cloudflare)
// En Cloudflare se crea el túnel; aquí se pega su código. EKKO baja el programa del túnel y lo mantiene prendido.
function tunnelCard() {
  const t = S.tunnel || {};
  const st = { off: 'Apagado', downloading: 'Preparando (bajando el programa del túnel)…', starting: 'Conectando…', connected: 'Conectado', error: 'Con problemas' }[t.status] || 'Apagado';
  return `<div class="card">
    <h3>${I.live}Entrar desde internet</h3>
    <p class="hint keep">Para abrir EKKO desde cualquier lugar (otra iglesia, la casa) con un túnel de Cloudflare, que es gratis. Siempre pide el PIN. Los pasos están en la guía GUIA-CLOUDFLARE.md.</p>
    <label class="field"><span>Dirección de internet de esta iglesia</span><input id="tun-url" value="${esc(t.url || '')}" placeholder="https://iglesia.tudominio.com" inputmode="url" autocomplete="off"></label>
    <label class="field"><span>Código del túnel (de Cloudflare)</span><input id="tun-token" type="password" autocomplete="off" placeholder="${t.hasToken ? 'Ya hay un código guardado. Pega otro solo si cambió.' : 'Pega aquí el código o el comando completo que da Cloudflare'}"></label>
    <div class="tun-row">
      <span class="tun-st ${t.status || 'off'}"><i></i>${st}</span>
      ${t.on ? '<button class="btn ghost sm" data-act="tun-off">Apagar</button>' : '<button class="btn primary sm" data-act="tun-on">Guardar y encender</button>'}
      ${t.on ? '<button class="btn sm" data-act="tun-save">Guardar cambios</button>' : ''}
      ${t.hasToken ? '<button class="btn ghost sm" data-act="tun-forget">Borrar el código</button>' : ''}
    </div>
    ${t.error ? `<div class="notice" style="margin-top:12px">${esc(t.error)}</div>` : ''}
    ${t.status === 'connected' && t.url ? `<p class="hint keep" style="margin-top:10px">Desde el celular, con datos o cualquier Wi-Fi: <code class="url">${esc(t.url)}</code></p>` : ''}
  </div>`;
}
const tunArgs = (on) => ({ url: $('#tun-url')?.value || '', token: $('#tun-token')?.value || '', ...(on === undefined ? {} : { on }) });
Object.assign(Actions, {
  'tun-on': () => run('tunnel.save', tunArgs(true), 'Túnel encendido. Tarda unos segundos en conectar.'),
  'tun-save': () => run('tunnel.save', tunArgs(), 'Cambios guardados'),
  'tun-off': () => run('tunnel.save', { on: false }, 'Túnel apagado'),
  'tun-forget': () => { if (confirm('¿Borrar el código del túnel de este computador? Se apaga el acceso desde internet.')) run('tunnel.forget', {}, 'Código borrado'); },
});

// ================================================================== personas guardadas (Culto)
function peopleCard() {
  const P = draft.people || [];
  return `<div class="card">
    <h3>${I.title}Otras personas</h3>
    <p class="hint keep">La pastora, un diácono, el líder de alabanza o un invitado. Se muestran solo cuando tú las tocas en En vivo, con el mismo letrero del predicador.</p>
    <div class="list">${P.map((p, i) => `<div class="item"><div class="row" style="flex-wrap:nowrap;gap:8px">
        <input data-bind="people.${i}.name" value="${esc(p.name)}" placeholder="Nombre" style="flex:2;min-width:0">
        <input data-bind="people.${i}.role" value="${esc(p.role)}" placeholder="Cargo (Pastora, Diácono…)" style="flex:2;min-width:0">
        <button class="btn icon ghost" data-act="del" data-list="people" data-i="${i}" title="Quitar">${I.trash}</button></div></div>`).join('') || '<div class="empty">Aún no hay personas guardadas.</div>'}</div>
    <button class="btn" style="margin-top:12px" data-act="add" data-list="people">${I.plus}Agregar persona</button>
  </div>`;
}

// ================================================================== culto enviado desde la app EKKO Pastor
// La app abre EKKO con  #ekko-import=<datos>  (todo viaja en la dirección; nada pasa por internet aparte).
let pendingImport = (() => {
  const m = location.hash.match(/ekko-import=([^&]+)/);
  if (!m) return null;
  try {
    const b64 = decodeURIComponent(m[1]).replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(escape(atob(b64)));
    return JSON.parse(json);
  } catch { return { broken: true }; }
})();
if (pendingImport) history.replaceState(history.state, '', location.pathname + location.search);
function offerImport() {
  if (!pendingImport || !S) return;
  const d = pendingImport; pendingImport = null;
  if (d.broken || d.app !== 'ekko-pastor') return toast('El culto enviado llegó dañado. Vuelve a enviarlo desde la app.', 'err');
  const sv = d.service || {};
  modal(`<h3>Llegó un culto de EKKO Pastor</h3>
    <div class="imp-box"><b>${esc(sv.title || d.name || 'Culto')}</b><small>${esc([sv.preacher, sv.series].filter(Boolean).join(' · '))}</small>
      <span>${(d.verses || []).length} versículo(s) · ${(d.songs || []).length} alabanza(s) · ${(d.announcements || []).length} aviso(s)</span></div>
    <p class="hint keep">Se guarda en <b>Culto → Cultos guardados</b>. No cambia lo que tienes abierto ahora.</p>
    <div class="row end"><button class="btn ghost" data-close>No, gracias</button><button class="btn primary" id="imp-ok">Guardar el culto</button></div>`, (el, close) => {
    el.querySelector('#imp-ok').onclick = async () => {
      try {
        const r = await send('session.import', { data: d });
        close();
        sessionsCache = null;
        const notes = [r.missing?.length ? `No encontré estas alabanzas en esta iglesia: ${r.missing.join(', ')}.` : '', r.emptyVerses?.length ? `Faltó el texto de: ${r.emptyVerses.join(', ')} (sin internet).` : ''].filter(Boolean).join(' ');
        toast('Culto guardado en Cultos guardados' + (notes ? '. ' + notes : ''), notes ? '' : 'ok');
      } catch (e) { toast(e.message, 'err'); }
    };
  });
}

// ================================================================== inicio
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('/sw.js').catch(() => {});
addEventListener('resize', () => renderStatus());
connect();
