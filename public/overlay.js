// EKKO · overlay para OBS (Browser Source 1920x1080)
import { NETWORKS, ICONS } from './shared/icons.js';

const $ = (s) => document.querySelector(s);
const stage = $('#stage');
const params = new URLSearchParams(location.search);
if (params.has('preview')) document.body.classList.add('preview');

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hexRgb = (h) => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})/i.exec(h || '') || [0, '0f', '17', '2a']; return [1, 2, 3].map((i) => parseInt(m[i], 16)); };
const mixHex = (a, b, t) => { const x = hexRgb(a), y = hexRgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const luma = (h) => { const [r, g, b] = hexRgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const chip = (n, cls = 'chip') => { const net = NETWORKS[n] || NETWORKS.web; return `<div class="${cls}" style="background:${net.color}">${net.icon}</div>`; };

function fit() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = `translate(${(innerWidth - 1920 * s) / 2}px, ${(innerHeight - 1080 * s) / 2}px) scale(${s})`;
}
addEventListener('resize', fit); fit();

let S = null; // último estado recibido
const current = { lowerKey: null, socialsKey: null, modeKey: null, font: null };

// ------------------------------------------------------------------ diseño
function applyDesign() {
  const d = S.design, r = document.documentElement.style;
  const [pr, pg, pb] = hexRgb(d.primary), [ar, ag, ab] = hexRgb(d.accent);
  r.setProperty('--primary', d.primary); r.setProperty('--primary-rgb', `${pr}, ${pg}, ${pb}`);
  r.setProperty('--pr', pr); r.setProperty('--pg', pg); r.setProperty('--pb', pb);
  r.setProperty('--accent', d.accent); r.setProperty('--accent-rgb', `${ar}, ${ag}, ${ab}`);
  r.setProperty('--text', d.text || '#fff');
  // tonos derivados de los colores de la iglesia, para que cada estilo se vea distinto
  r.setProperty('--p-hi', mixHex(d.primary, '#ffffff', 0.14));
  r.setProperty('--p-mix', mixHex(d.primary, d.accent, 0.32));
  r.setProperty('--p-lo', mixHex(d.primary, '#000000', 0.45));
  r.setProperty('--accent-ink', luma(d.accent) > 0.55 ? '#111111' : '#ffffff');
  // acento legible sobre fondos oscuros: si el acento es muy oscuro, se aclara para textos y líneas
  r.setProperty('--accent-vivid', luma(d.accent) < 0.4 ? mixHex(d.accent, '#ffffff', 0.6) : d.accent);
  const tf = d.titleFont || d.font;
  r.setProperty('--font', `'${d.font}', 'Segoe UI', system-ui, sans-serif`);
  r.setProperty('--font-title', `'${tf}', '${d.font}', 'Segoe UI', system-ui, sans-serif`);
  r.setProperty('--logo-size', `${d.logoSize || 130}px`);
  r.setProperty('--logo-opacity', d.logoOpacity ?? 0.9);
  const fk = d.font + '|' + tf;
  if (current.font !== fk) {
    current.font = fk;
    const fam = [...new Set([d.font, tf])].map((f) => `family=${encodeURIComponent(f)}:wght@400;500;600;700;800;900`).join('&');
    $('#font-link').href = `https://fonts.googleapis.com/css2?${fam}&display=swap`;
  }
  const logoOn = d.logoVisible && S.live.mode === 'none';
  stage.className = `style-${d.style || 'glass'} align-${d.lowerThirdAlign || 'left'}${d.verticalSafe ? ' vertical-safe' : ''}${S.live.lower ? ' has-lower' : ''}${logoOn && d.logoCorner === d.socialsCorner ? ' share-corner' : ''}`;
  // alto real del logo, para que las redes se acomoden encima o debajo si comparten esquina
  requestAnimationFrame(() => { const h = $('#logo-bug')?.offsetHeight || 0; document.documentElement.style.setProperty('--logo-h', h + 'px'); });
}

// ------------------------------------------------------------------ logo
function renderLogo() {
  const el = $('#logo-bug'), d = S.design;
  // el logo se ve sobre las cámaras y también sobre videos/fotos a pantalla completa (momentos, videos de la intro)
  const overMedia = S.live.mode === 'moment' || !!screenEl?.classList.contains('has-media');
  el.className = (d.logoCorner || 'tr') + (d.logoVisible && (S.live.mode === 'none' || overMedia) ? ' show' : '');
  stage.classList.toggle('logo-over', overMedia);
  // la franja de abajo de las pantallas (nombre + redes) deja libre la esquina del logo para no montarse
  stage.classList.toggle('logo-corner-bl', d.logoVisible && d.logoCorner === 'bl');
  stage.classList.toggle('logo-corner-br', d.logoVisible && d.logoCorner === 'br');
  const html = S.church.logo ? `<img src="${esc(S.church.logo)}" alt="">` : `<div class="logo-text">${esc(S.church.name)}</div>`;
  if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
}

// ------------------------------------------------------------------ lower third / versículo / aviso
function removeOut(el, ms = 650) { if (!el) return; el.classList.add('out'); setTimeout(() => el.remove(), ms); }

function renderLower() {
  const L = S.live.lower;
  const key = L?.key || null;
  if (key === current.lowerKey) return;
  current.lowerKey = key;
  const layer = $('#lower-layer');
  [...layer.children].forEach((c) => !c.classList.contains('out') && removeOut(c));
  if (!L) return;
  const el = buildLower(L);
  layer.appendChild(el);
  // altura real del lower third, para que la tarjeta de redes se mueva arriba y no choquen
  requestAnimationFrame(() => document.documentElement.style.setProperty('--lower-h', el.offsetHeight + 'px'));
}

function buildLower(L) {
  const el = document.createElement('div');
  if (L.kind === 'verse') {
    const len = (L.text || '').length;
    const size = len < 110 ? 46 : len < 200 ? 40 : len < 320 ? 34 : len < 450 ? 29 : 25;
    el.className = 'lt verse';
    el.style.setProperty('--verse-size', size + 'px');
    el.innerHTML = `<div class="bar"></div><div class="panel"><div class="quote">“</div>
      <div class="title reveal d1">${esc(L.title)}${L.subtitle ? `<small>${esc(L.subtitle)}</small>` : ''}</div>
      <div class="body reveal d2">${esc(L.text)}</div></div>`;
  } else if (L.kind === 'lyric') {
    // letra de alabanza: centrada y abajo, sin barra lateral, con el nombre de la canción y una nota musical
    const ly = S.design.lyrics || {};
    const lines = (L.text || '').split('\n').length;
    const len = (L.text || '').length;
    // tamaño: el elegido; con "automático" se achica si la estrofa tiene muchas líneas o palabras
    let size = Number(ly.size) || 48;
    if (ly.autoSize !== false) size = Math.round(size * (lines >= 5 || len > 220 ? 0.72 : lines === 4 || len > 160 ? 0.82 : lines === 3 ? 0.92 : 1));
    el.className = `lt lyric align-${ly.align || 'center'}${ly.style && ly.style !== 'same' ? ' own ls-' + ly.style : ''}`;
    el.style.setProperty('--lyric-size', size + 'px');
    el.style.setProperty('--lyric-up', (Number(ly.height) || 0) + 'px');
    if (ly.style && ly.style !== 'same' && ly.useDesign === false) {
      const [pr, pg, pb] = hexRgb(ly.primary);
      el.style.setProperty('--primary-rgb', `${pr}, ${pg}, ${pb}`);
      el.style.setProperty('--primary', ly.primary);
      el.style.setProperty('--accent', ly.accent);
      el.style.setProperty('--accent-vivid', luma(ly.accent) < 0.4 ? mixHex(ly.accent, '#ffffff', 0.6) : ly.accent);
      el.style.setProperty('--accent-ink', luma(ly.accent) > 0.55 ? '#111111' : '#ffffff');
      el.style.color = ly.text || '#fff';
    }
    el.innerHTML = `<div class="panel">
      ${ly.showTitle !== false ? `<div class="lyric-head reveal d1">${ICONS.music}<span>${esc(L.title)}</span></div>` : ''}
      <div class="lyric-text reveal d2">${esc(L.text)}</div></div>`;
  } else if (L.kind === 'announcement') {
    el.className = 'lt announcement';
    el.innerHTML = `<div class="bar"></div><div class="panel"><div class="row">
      <div class="icon-chip">${ICONS[L.icon] || ICONS.megaphone}</div>
      <div><div class="title reveal d1">${esc(L.title)}</div>${L.text ? `<div class="body reveal d2">${esc(L.text)}</div>` : ''}</div></div></div>`;
  } else {
    el.className = 'lt';
    el.innerHTML = `<div class="bar"></div><div class="panel">
      ${L.subtitle ? `<div class="sub reveal d1">${esc(L.subtitle)}</div>` : ''}
      <div class="title reveal d2">${esc(L.title)}</div></div>`;
  }
  return el;
}

// ------------------------------------------------------------------ redes en esquina
let socialsCycle = null;
function renderSocials() {
  const L = S.live.socials;
  const key = L?.key || null;
  const layer = $('#socials-layer');
  layer.className = S.design.socialsCorner || 'bl';
  if (key === current.socialsKey) return;
  current.socialsKey = key;
  clearInterval(socialsCycle);
  [...layer.children].forEach((c) => !c.classList.contains('out') && removeOut(c, 600));
  if (!L) return;
  const list = S.socials.filter((s) => s.enabled && s.handle);
  if (!list.length) return;
  // cómo salen: todas en columna, todas en fila, o rotando de a una / de a dos para no saturar la pantalla
  const mode = S.design.socialsMode || 'all';
  const per = mode === 'one' ? 1 : mode === 'two' ? 2 : list.length;
  const groups = [];
  for (let i = 0; i < list.length; i += per) groups.push(list.slice(i, i + per));
  const el = document.createElement('div');
  el.className = 'sc' + (mode === 'row' || mode === 'two' ? ' row' : '');
  el.innerHTML = '<div class="head">Síguenos</div><div class="items"></div>';
  layer.appendChild(el);
  const box = el.querySelector('.items');
  const show = (g, first) => {
    [...box.children].forEach((c) => { c.classList.add('leave'); setTimeout(() => c.remove(), 500); });
    setTimeout(() => {
      for (const [i, s] of groups[g].entries()) {
        const it = document.createElement('div');
        it.className = 'item panel';
        it.style.animationDelay = (first ? 0.2 : 0) + i * 0.12 + 's';
        it.innerHTML = `${chip(s.network)}<div class="handle">${esc(s.handle)}</div>`;
        box.appendChild(it);
      }
    }, first ? 0 : 450);
  };
  let g = 0;
  show(0, true);
  if (groups.length > 1) {
    const each = Math.max(2, Number(S.design.socialsEach) || 5) * 1000;
    socialsCycle = setInterval(() => { g = (g + 1) % groups.length; show(g, false); }, each);
  }
}

// ------------------------------------------------------------------ pantalla completa
let screenEl = null, slideTimer = null, slideIndex = -1, countdownTimer = null;

function countdownText() {
  const t = S.intro.startTime;
  if (!t || !/^\d{1,2}:\d{2}$/.test(t)) return null;
  const [h, m] = t.split(':').map(Number);
  const target = new Date(); target.setHours(h, m, 0, 0);
  const diff = Math.round((target - Date.now()) / 1000);
  if (diff <= 0 || diff > 6 * 3600) return null;
  const hh = Math.floor(diff / 3600), mm = Math.floor((diff % 3600) / 60), ss = diff % 60;
  return (hh ? hh + ':' + String(mm).padStart(2, '0') : String(mm).padStart(2, '0')) + ':' + String(ss).padStart(2, '0');
}

function footerHtml() {
  const socials = S.socials.filter((s) => s.enabled && s.handle).slice(0, 4);
  return `<div class="footer"><div class="brand">${S.church.logo ? `<img src="${esc(S.church.logo)}">` : ''}<span>${esc(S.church.name)}</span></div>
    <div class="handles">${socials.map((s) => `<span>${chip(s.network, 'mini')}${esc(s.handle)}</span>`).join('')}</div></div>`;
}

function logoBlock() {
  return `<div class="rings"><i></i><i></i><i></i><div class="disc"></div>${S.church.logo ? `<img src="${esc(S.church.logo)}">` : `<div class="mono">${esc((S.church.name || 'E')[0])}</div>`}</div>`;
}

function slideHtml(item) {
  const cd = S.live.mode === 'intro' ? countdownText() : null;
  const cdHtml = cd ? `<div class="countdown"><span class="dot"></span>Comenzamos en <b data-countdown>${cd}</b></div>` : '';
  switch (item.type) {
    case 'logo':
      return `<div class="stagger">${logoBlock()}<div class="big-name">${esc(item.title || S.church.name)}</div>
        <div class="lead">${esc(item.text || S.church.slogan || '')}</div>${cdHtml ? `<div>${cdHtml}</div>` : ''}</div>`;
    case 'socials': {
      const list = S.socials.filter((s) => s.enabled && s.handle);
      return `<div class="stagger"><div class="kicker">${esc(S.church.name)}</div><div class="headline">${esc(item.title || 'Síguenos en redes')}</div></div>
        <div class="social-grid">${list.map((s, i) => `<div class="social-card" style="animation-delay:${0.5 + i * 0.12}s">${chip(s.network)}<div><div class="net">${esc(NETWORKS[s.network]?.label || s.network)}</div><div class="h">${esc(s.handle)}</div></div></div>`).join('')}</div>`;
    }
    case 'countdown':
      return `<div class="stagger"><div class="kicker">${esc(S.church.name)}</div><div class="headline">${esc(item.title || 'En breve comenzamos')}</div>${cdHtml ? `<div>${cdHtml}</div>` : `<div class="lead">${esc(item.text || '')}</div>`}</div>`;
    case 'outro':
      return `<div class="stagger">${logoBlock()}<div class="headline">${esc(item.title)}</div><div class="lead">${esc(item.text || '')}</div><div class="accent-line"></div></div>`;
    case 'image':
      return `<img src="${esc(item.src)}" alt="">`;
    case 'video':
      return `<video src="${esc(item.src)}" playsinline muted></video>`;
    default: // message
      return `<div class="stagger"><div class="kicker">${esc(S.church.name)}</div><div class="headline">${esc(item.title || '')}</div>${item.text ? `<div class="lead">${esc(item.text)}</div>` : ''}<div class="accent-line"></div></div>`;
  }
}

// ------------------------------------------------------------------ música de fondo (intro / cierre)
// En la vista previa de la app todo va en silencio, para que no suene en el celular.
const MUTE = params.has('preview');
const music = { el: null, base: 0.6, fade: null, tracks: [], idx: 0 };
function fadeMusic(to, ms = 800, then) {
  const a = music.el;
  if (!a) return then?.();
  clearInterval(music.fade);
  const from = a.volume, steps = Math.max(1, Math.round(ms / 50));
  let i = 0;
  music.fade = setInterval(() => {
    i++;
    a.volume = Math.max(0, Math.min(1, from + ((to - from) * i) / steps));
    if (i >= steps) { clearInterval(music.fade); then?.(); }
  }, 50);
}
function startMusic(cfg) {
  stopMusic(0);
  const tracks = (cfg?.tracks || []).filter(Boolean);
  if (!tracks.length) return;
  const a = new Audio();
  a.muted = MUTE;
  a.volume = 0;
  Object.assign(music, { el: a, base: Number(cfg.volume ?? 0.6), tracks, idx: cfg.shuffle ? Math.floor(Math.random() * tracks.length) : 0 });
  const play = () => { a.src = music.tracks[music.idx % music.tracks.length]; a.play().catch(() => {}); };
  a.onended = () => { music.idx++; play(); };
  a.onerror = () => { music.idx++; if (music.idx < music.tracks.length * 2) setTimeout(play, 500); };
  play();
  fadeMusic(music.base, 1500);
}
function stopMusic(ms = 1500) {
  const a = music.el;
  if (!a) return;
  music.el = null;
  const fadeOut = () => { a.pause(); a.src = ''; };
  if (!ms) return fadeOut();
  const from = a.volume, steps = Math.round(ms / 50); let i = 0;
  const t = setInterval(() => { i++; a.volume = Math.max(0, from * (1 - i / steps)); if (i >= steps) { clearInterval(t); fadeOut(); } }, 50);
}
// cuánto suena la música mientras pasa una pantalla: 1 normal, 0.25 bajita, 0 en pausa
const duck = (level) => music.el && fadeMusic(music.base * level, 700);

function playlist() {
  const src = S.live.mode === 'outro' ? S.outro : S.intro;
  return (src?.items || []).filter((it) => !['image', 'video'].includes(it.type) || it.src);
}

function showSlide(item) {
  if (!screenEl) return;
  clearTimeout(slideTimer);
  const old = screenEl.querySelectorAll('.slide:not(.leave)');
  old.forEach((s) => { s.classList.remove('in'); s.classList.add('leave'); s.querySelector('video')?.pause(); setTimeout(() => s.remove(), 1200); });
  const isMedia = item.type === 'image' || item.type === 'video';
  screenEl.classList.toggle('has-media', isMedia);
  renderLogo();
  const el = document.createElement('div');
  el.className = 'slide' + (isMedia ? ' media' : '');
  el.innerHTML = slideHtml(item);
  // fondo propio de esta pantalla (opcional)
  if (item.bg && !isMedia) el.insertAdjacentHTML('afterbegin', `<div class="slide-bg"><img class="bg-media kb" src="${esc(item.bg)}"><div class="bg-dim" style="opacity:${Number(S.screen?.dim ?? 0.45)}"></div></div>`);
  screenEl.querySelector('.slides').appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));

  const bar = screenEl.querySelector('.progress');
  bar.style.transition = 'none'; bar.style.width = '0';
  const moment = S.live.mode === 'moment';
  const list = moment ? [item] : playlist();
  const outro = S.live.mode === 'outro';
  if (outro && outroFinished) return;
  const isLast = outro && slideIndex >= list.length - 1;
  const next = () => (moment ? momentDone() : isLast ? outroDone() : nextSlide());
  if (item.type === 'video') {
    const v = el.querySelector('video');
    v.loop = !outro && !moment && list.length === 1;
    // sonido: solo el video, solo la música (video en silencio) o ambos (música bajita)
    const audio = moment ? 'video' : item.audio || (music.el ? 'music' : 'video');
    v.muted = MUTE || audio === 'music';
    duck(audio === 'video' ? 0 : audio === 'both' ? 0.25 : 1);
    v.addEventListener('ended', next);
    v.addEventListener('error', () => (slideTimer = setTimeout(next, 1500)));
    v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
    bar.style.width = '0';
  } else if (moment && !(Number(item.duration) > 0)) {
    // foto de un momento sin tiempo: queda hasta que el operador la quite
  } else {
    duck(1);
    // siempre en bucle: aunque haya una sola pantalla, se vuelve a animar y nunca se queda quieta
    const dur = Math.max(3, Number(item.duration) || 10) * 1000;
    requestAnimationFrame(() => { bar.style.transition = `width ${dur}ms linear`; bar.style.width = '100%'; });
    slideTimer = setTimeout(next, dur);
  }
}

// El cierre se reproduce una sola vez; al terminar avisa a EKKO (que puede cortar la transmisión)
let outroFinished = false;
function outroDone() {
  outroFinished = true;
  const list = playlist();
  const last = list[list.length - 1];
  if (last && (last.type === 'video' || last.type === 'image')) showSlide({ type: 'logo', title: S.church.name, text: S.church.slogan });
  send({ t: 'outroDone', modeKey: S.live.modeKey });
}

// Un "momento" (video o foto puntual) terminó: EKKO vuelve a la cámara
let momentSent = false;
function momentDone() {
  if (momentSent) return;
  momentSent = true;
  send({ t: 'momentDone', modeKey: S.live.modeKey });
}

function nextSlide() {
  if (S.live.mode === 'moment') { momentSent = false; return S.live.moment && showSlide(S.live.moment); }
  const list = playlist();
  if (!list.length) {
    if (S.live.mode === 'outro') { slideIndex = 0; showSlide({ type: 'logo', title: S.church.name, text: S.church.slogan, duration: 12 }); return; }
    showSlide({ type: 'logo', title: S.church.name, text: S.church.slogan, duration: 15 });
    return;
  }
  slideIndex = (slideIndex + 1) % list.length;
  showSlide(list[slideIndex]);
}

// Fondo de las pantallas completas, elegido por la iglesia:
// animado (degradado con luces suaves), degradado, color sólido, foto o video
function bgHtml(b = {}) {
  // por defecto el fondo usa los colores de la iglesia: su color principal hacia un tono oscuro con un toque del acento
  const own = b.useDesign === false;
  const p = S.design.primary, acc = S.design.accent;
  const c1 = own ? b.color1 || p : mixHex(p, '#ffffff', 0.06);
  const c2 = own ? b.color2 || '#000000' : mixHex(mixHex(p, acc, 0.18), '#000000', 0.55);
  const dim = `<div class="bg-dim" style="opacity:${Number(b.dim ?? 0.45)}"></div>`;
  const motion = b.motion !== false;
  const grain = motion ? '<div class="grain"></div>' : '';
  switch (b.type) {
    case 'solid':
      return `<div class="bg" style="background:${esc(c1)}">${grain}</div>`;
    case 'gradient':
      return `<div class="bg ${motion ? 'bg-pan' : ''}" style="background:linear-gradient(${Number(b.angle ?? 160)}deg, ${esc(c1)}, ${esc(c2)});background-size:${motion ? '200% 200%' : 'cover'}">${grain}</div>`;
    case 'image':
      if (!b.image) break;
      return `<div class="bg"><img class="bg-media ${motion ? 'kb' : ''}" src="${esc(b.image)}" style="filter:blur(${Number(b.blur || 0)}px)">${dim}${grain}</div>`;
    case 'video':
      if (!b.video) break;
      return `<div class="bg"><video class="bg-media" src="${esc(b.video)}" autoplay muted loop playsinline style="filter:blur(${Number(b.blur || 0)}px)"></video>${dim}</div>`;
  }
  // animado (predeterminado)
  return `<div class="bg" style="background:linear-gradient(${Number(b.angle ?? 160)}deg, ${esc(c1)}, ${esc(c2)})">
    ${motion ? '<div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div>' : ''}${grain}</div>`;
}

function renderScreen() {
  const mode = S.live.mode;
  const key = mode + ':' + S.live.modeKey;
  if (key === current.modeKey) {
    if (screenEl) {
      screenEl.querySelector('.footer-wrap').innerHTML = footerHtml();
      const bk = JSON.stringify(S.screen);
      if (bk !== current.bgKey) { current.bgKey = bk; screenEl.querySelector('.bg').outerHTML = bgHtml(S.screen); }
    }
    return;
  }
  current.modeKey = key;
  clearTimeout(slideTimer);
  if (screenEl) { const old = screenEl; old.classList.add('out'); old.querySelectorAll('video').forEach((v) => setTimeout(() => v.pause(), 900)); setTimeout(() => old.remove(), 1100); screenEl = null; }
  if (mode === 'intro') startMusic(S.intro.music);
  else if (mode === 'outro') startMusic(S.outro.music);
  else stopMusic();
  if (mode === 'none') return;
  screenEl = document.createElement('div');
  screenEl.className = 'screen';
  current.bgKey = JSON.stringify(S.screen);
  screenEl.innerHTML = `${bgHtml(S.screen)}
    <div class="slides"></div><div class="footer-wrap">${footerHtml()}</div><div class="progress"></div>`;
  $('#screen-layer').appendChild(screenEl);
  slideIndex = -1;
  outroFinished = false;
  nextSlide();
}

clearInterval(countdownTimer);
countdownTimer = setInterval(() => {
  const els = document.querySelectorAll('[data-countdown]');
  if (!els.length || !S) return;
  const t = countdownText();
  els.forEach((e) => { if (t) e.textContent = t; else e.closest('.countdown').style.display = 'none'; });
}, 1000);

function render() {
  applyDesign();
  renderLogo();
  renderScreen();
  renderLower();
  renderSocials();
}

// ------------------------------------------------------------------ verificador de zonas seguras
// Pone cada gráfico en su posición final (sin pintarlo: todo ocurre en el mismo instante) y mide su caja en 1920×1080.
function measureAll() {
  const st = stage.getBoundingClientRect(), k = st.width / 1920;
  const box = (el, name) => { const r = el.getBoundingClientRect(); return { name, x: Math.round((r.left - st.left) / k), y: Math.round((r.top - st.top) / k), w: Math.round(r.width / k), h: Math.round(r.height / k) }; };
  const out = [];
  const logo = $('#logo-bug');
  const prevT = logo.style.transition, had = logo.classList.contains('show');
  logo.style.transition = 'none'; logo.classList.add('show');
  if (logo.firstElementChild) out.push(box(logo.firstElementChild, 'Logo'));
  if (!had) logo.classList.remove('show');
  logo.style.transition = prevT;

  const longestVerse = [...(S.verses || [])].sort((a, b) => b.text.length - a.text.length)[0];
  const samples = [
    ['Nombre del predicador', { kind: 'preacher', title: S.service.preacher, subtitle: S.service.preacherRole }],
    ['Título de la prédica', { kind: 'sermon', title: S.service.title, subtitle: S.service.series || 'Prédica de hoy' }],
    longestVerse && ['Versículo más largo', { kind: 'verse', title: longestVerse.ref, subtitle: longestVerse.version, text: longestVerse.text }],
  ].filter(Boolean);
  const layer = $('#lower-layer');
  for (const [name, L] of samples) {
    const el = buildLower(L);
    el.classList.add('measure');
    el.style.visibility = 'hidden';
    layer.appendChild(el);
    out.push(box(el, name));
    el.remove();
  }
  const list = (S.socials || []).filter((s) => s.enabled && s.handle);
  if (list.length) {
    const sl = $('#socials-layer');
    const el = document.createElement('div');
    el.className = 'sc measure';
    el.style.visibility = 'hidden';
    el.innerHTML = '<div class="head">Síguenos</div>' + list.map((s) => `<div class="item panel">${chip(s.network)}<div class="handle">${esc(s.handle)}</div></div>`).join('');
    sl.appendChild(el); out.push(box(el, 'Redes sociales')); el.remove();
  }
  return { boxes: out, verticalSafe: !!S.design.verticalSafe };
}

// ------------------------------------------------------------------ conexión
let ws = null;
const send = (m) => { try { ws?.readyState === 1 && ws.send(JSON.stringify(m)); } catch {} };
function connect() {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', role: 'overlay' }));
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'render') {
      if (m.build) { if (window.__build && window.__build !== m.build) return location.reload(); window.__build = m.build; }
      S = m; render();
    }
    if (m.t === 'measure' && S) send({ t: 'measured', id: m.id, data: measureAll() });
  };
  ws.onclose = () => setTimeout(connect, 1500);
}
connect();
