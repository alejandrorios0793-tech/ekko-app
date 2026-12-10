// EKKO · ventana de proyección. Recibe la diapositiva por WebSocket y solo cambia lo que cambió:
// el fondo se conserva entre diapositivas (no reinicia videos) y el texto entra con una transición suave.
const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const PREVIEW = params.get('preview'); // null = proyector real; 'live' | 'prepare' = vista previa en la app
if (PREVIEW) document.body.classList.add('preview');
const MUTE = !!PREVIEW;

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let ws = null, current = { key: null, bgKey: null, fonts: '' };
const send = (m) => { try { ws?.readyState === 1 && ws.send(JSON.stringify(m)); } catch {} };
const reportError = (msg) => { if (!PREVIEW) send({ t: 'projError', error: msg }); };

// ---------------------------------------------------------------- fuentes de la plantilla
function loadFonts(t) {
  const fams = [...new Set([t.font, t.titleFont].filter(Boolean))].sort();
  const k = fams.join('|');
  if (!fams.length || k === current.fonts) return;
  current.fonts = k;
  $('#font-link').href = 'https://fonts.googleapis.com/css2?' + fams.map((f) => `family=${encodeURIComponent(f)}:ital,wght@0,300;0,400;0,600;0,700;0,800;1,400`).join('&') + '&display=swap';
}

// ---------------------------------------------------------------- fondo (solo se cambia si es distinto)
function renderBg(t, mediaSlide) {
  const b = t?.bg || { type: 'color', color: '#000' };
  const key = mediaSlide ? 'media' : JSON.stringify(b);
  if (key === current.bgKey) return;
  current.bgKey = key;
  const bg = $('#bg');
  const layer = document.createElement('div');
  layer.className = 'bg-layer';
  layer.style.opacity = '0';
  if (mediaSlide) layer.style.background = '#000';
  else if (b.type === 'animated') layer.innerHTML = `<div class="anim" style="--c1:${esc(b.color || '#0b1230')};--c2:${esc(b.color2 || '#020308')}"><i></i><i></i></div>`;
  else if (b.type === 'slideshow' && b.images?.length) {
    layer.innerHTML = b.images.map((src, i) => `<img class="ss ${i === 0 ? 'on' : ''}" src="${esc(src)}" alt="">`).join('') + `<div class="dim" style="position:absolute;inset:0;opacity:${Number(b.dim ?? 0.35)}"></div>`;
    startSlideshow(layer, Math.max(3, Number(b.interval) || 8));
  } else if (b.type === 'gradient') layer.style.background = `linear-gradient(160deg, ${b.color}, ${b.color2 || '#000'})`;
  else if (b.type === 'image' && b.image) layer.innerHTML = `<img src="${esc(b.image)}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"><div class="dim" style="position:absolute;inset:0;opacity:${Number(b.dim ?? 0.45)}"></div>`;
  else if (b.type === 'video' && b.video) layer.innerHTML = `<video src="${esc(b.video)}" autoplay muted loop playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></video><div class="dim" style="position:absolute;inset:0;opacity:${Number(b.dim ?? 0.45)}"></div>`;
  else layer.style.background = b.color || '#000';
  layer.querySelector('img')?.addEventListener('error', () => reportError('No se pudo cargar la imagen de fondo de la plantilla.'));
  layer.querySelector('video')?.addEventListener('error', () => reportError('No se pudo reproducir el video de fondo de la plantilla.'));
  bg.appendChild(layer);
  requestAnimationFrame(() => requestAnimationFrame(() => { layer.style.opacity = '1'; }));
  // liberar los fondos anteriores (videos incluidos) cuando termina la transición
  [...bg.children].filter((c) => c !== layer).forEach((old) => setTimeout(() => { old.querySelectorAll('video').forEach((v) => { v.pause(); v.removeAttribute('src'); v.load(); }); old.remove(); }, 900));
}

// pase de fotos del fondo base: una a la vez, con transición suave
let ssTimer = null;
function startSlideshow(layer, secs) {
  clearInterval(ssTimer);
  const imgs = [...layer.querySelectorAll('img.ss')];
  imgs.forEach((im) => im.addEventListener('error', () => { im.remove(); reportError('Una foto del fondo base no se pudo cargar.'); }));
  if (imgs.length < 2) return;
  let i = 0;
  ssTimer = setInterval(() => {
    const live = [...layer.querySelectorAll('img.ss')];
    if (!layer.isConnected || live.length < 2) return clearInterval(ssTimer);
    live[i % live.length].classList.remove('on');
    i = (i + 1) % live.length;
    live[i].classList.add('on');
  }, secs * 1000);
}

// fondo base (cuando no hay nada proyectado): usa el mismo sistema de fondos
function renderBase(p) {
  const b = p.base || { type: 'color', color: '#000' };
  const map = b.type === 'image' ? { type: 'image', image: b.image, dim: b.dim } : b;
  renderBg({ bg: map });
  const host = $('#slides');
  const old = [...host.children];
  if (b.logo && p.church?.logo) {
    const el = document.createElement('div');
    el.className = 'pslide base-logo';
    el.innerHTML = `<img src="${esc(p.church.logo)}" alt="">`;
    host.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  }
  old.forEach((o) => { o.classList.remove('in'); cleanup(o); });
}

// ---------------------------------------------------------------- diapositiva
function countdown(to) {
  if (!/^\d{1,2}:\d{2}$/.test(to || '')) return '';
  const [h, m] = to.split(':').map(Number);
  const target = new Date(); target.setHours(h, m, 0, 0);
  let d = Math.round((target - Date.now()) / 1000);
  if (d < 0) d = 0;
  const hh = Math.floor(d / 3600), mm = Math.floor((d % 3600) / 60), ss = d % 60;
  return (hh ? hh + ':' + String(mm).padStart(2, '0') : String(mm).padStart(2, '0')) + ':' + String(ss).padStart(2, '0');
}

function slideHtml(p) {
  const s = p.slide, t = p.template;
  if (s.media && s.mediaType === 'image') return `<img class="media" src="${esc(s.media)}" alt="">`;
  if (s.media && s.mediaType === 'video') return `<video class="media" src="${esc(s.media)}" playsinline ${s.loop ? 'loop' : ''}></video>`;
  const title = (txt, size = 1) => txt ? `<div class="title" style="font-family:'${t.titleFont}',serif;font-size:${(t.size * 0.9 * size / 1080) * 100}vh;color:${t.color}">${esc(txt)}</div>` : '';
  if (s.countdown !== undefined) return `${title(s.title, 0.5)}<div class="count" data-count="${esc(s.countdown)}" style="font-size:${(t.size / 1080) * 100}vh">${countdown(s.countdown)}</div>`;
  // pantalla de espera: el nombre y el logo se pueden apagar (por ejemplo si la imagen de fondo ya los trae)
  if (p.kind === 'waiting') return `${s.logo && t.showLogo !== false ? `<img class="waiting-logo" src="${esc(s.logo)}" alt="">` : ''}${t.showName !== false ? title(s.title) : ''}${t.showName !== false && s.text ? `<div class="text" style="font-size:${(t.size * 0.45 / 1080) * 100}vh;font-weight:400;opacity:.85">${esc(s.text)}</div>` : ''}`;
  if (p.kind === 'announcement') return `${title(s.title, 1.1)}<div class="text" style="font-size:${(t.size * 0.75 / 1080) * 100}vh;font-weight:400">${esc(s.text || '')}</div>`;
  return `${s.title && p.kind === 'text' ? title(s.title, 0.8) : ''}<div class="text">${esc(s.text || '')}</div>${s.ref ? `<div class="ref" style="color:${t.refColor};font-family:'${t.titleFont}',serif">${esc(s.ref)}${s.version ? `<small>${esc(s.version)}</small>` : ''}</div>` : ''}`;
}

// achica la letra hasta que el texto quepa (versículos largos, estrofas con muchas líneas)
function fitText(el, box) {
  const text = el.querySelector('.text');
  if (!text) return;
  let size = parseFloat(text.style.fontSize);
  for (let i = 0; i < 30 && box.scrollHeight > box.clientHeight + 1 && size > 1.8; i++) {
    size *= 0.93;
    text.style.fontSize = size + 'vh';
  }
}

function render(p) {
  document.body.classList.toggle('is-hidden', !!p.hidden);
  if (p.hidden) return;
  if (p.key === current.key) return;
  current.key = p.key;
  const host = $('#slides');
  const old = [...host.children];
  if (p.empty || !p.slide) return renderBase(p);
  const t = p.template;
  loadFonts(t);
  const isMedia = !!p.slide.media;
  renderBg(t, isMedia);
  const el = document.createElement('div');
  el.className = `pslide ${t.shadow ? 'shadow' : ''} ${t.outline ? 'outline' : ''} ${t.uppercase ? 'upper' : ''} ${t.transition === 'none' ? 'cut' : ''}`;
  el.style.setProperty('--m', `${Number(t.margin ?? 6)}vh`);
  const justify = { top: 'flex-start', center: 'center', bottom: 'flex-end' }[t.valign] || 'center';
  const align = { left: 'flex-start', center: 'center', right: 'flex-end' }[t.align] || 'center';
  el.innerHTML = `<div class="box" style="justify-content:${justify};align-items:${align};text-align:${t.align};color:${t.color};font-family:'${t.font}',sans-serif">${slideHtml(p)}</div>${p.slide.label ? `<span class="label">${esc(p.slide.label)} · ${p.index + 1}/${p.total}</span>` : ''}`;
  const text = el.querySelector('.text');
  if (text && !text.style.fontSize) text.style.fontSize = `${(t.size / 1080) * 100}vh`;
  host.appendChild(el);
  fitText(el, el.querySelector('.box'));
  // medios: errores avisan al operador sin bloquear nada
  const img = el.querySelector('img.media');
  img?.addEventListener('error', () => reportError('No se pudo mostrar la imagen. Revisa que el archivo exista.'));
  const vid = el.querySelector('video.media');
  if (vid) {
    vid.muted = MUTE || p.slide.sound === false;
    vid.addEventListener('error', () => reportError('No se pudo reproducir el video (formato no compatible o archivo ausente). Usa MP4 H.264 o WebM.'));
    vid.play().catch(() => { vid.muted = true; vid.play().catch(() => {}); });
  }
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  old.forEach((o) => { o.classList.remove('in'); cleanup(o); });
}
function cleanup(o) {
  setTimeout(() => { o.querySelectorAll('video').forEach((v) => { v.pause(); v.removeAttribute('src'); v.load(); }); o.remove(); }, 700);
}

setInterval(() => document.querySelectorAll('[data-count]').forEach((e) => { e.textContent = countdown(e.dataset.count); }), 1000);

// ---------------------------------------------------------------- conexión (se reconecta sola; al volver recupera la diapositiva)
function connect() {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', role: 'projection', preview: PREVIEW }));
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'proj') render(m);
  };
  ws.onclose = () => setTimeout(connect, 1500);
}
connect();
