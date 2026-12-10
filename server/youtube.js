// EKKO — conexión con YouTube: cada iglesia entra con su cuenta y EKKO pone el título y la descripción solo.
// La llave de la app (server/google-oauth.json) es de PANCA STUDIO y es la misma para todas las iglesias.
// El permiso de cada iglesia (refresh token) se guarda en data/youtube.json, solo en su computador.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DATA_DIR } from './store.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_FILE = path.join(HERE, 'google-oauth.json');
const TOKEN_FILE = path.join(DATA_DIR, 'youtube.json');
const SCOPE = 'https://www.googleapis.com/auth/youtube';
const API = 'https://www.googleapis.com/youtube/v3';

const client = (() => { try { return JSON.parse(fs.readFileSync(CLIENT_FILE, 'utf8')).installed; } catch { return null; } })();
let saved = (() => { try { return JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf8')); } catch { return {}; } })();
let access = null; // { token, until }
let pendingLogin = null;
export const yt = { available: !!client, connecting: false, last: null, foundId: null }; // last: { ok, text, at }

const persist = () => { fs.writeFileSync(TOKEN_FILE + '.tmp', JSON.stringify(saved, null, 2)); fs.renameSync(TOKEN_FILE + '.tmp', TOKEN_FILE); };
export const ytState = () => ({ available: yt.available, connected: !!saved.refresh_token, channel: saved.channel || null, connecting: yt.connecting, last: yt.last, studioUrl: saved.broadcastId ? `https://studio.youtube.com/video/${saved.broadcastId}/livestreaming` : null, watchUrl: (saved.broadcastId || yt.foundId) ? `https://youtu.be/${saved.broadcastId || yt.foundId}` : saved.channel?.id ? `https://www.youtube.com/channel/${saved.channel.id}/live` : null });

// El cupo diario de YouTube es uno solo para todas las iglesias. Si se acaba, EKKO no puede crear la transmisión.
const QUOTA_TEXT = 'YouTube llegó al límite de EKKO por hoy (vuelve mañana). Para transmitir ahora, entra a YouTube Studio → Emitir en vivo y en “Clave de transmisión” elige “EKKO”.';
const isQuota = (reason) => ['quotaExceeded', 'dailyLimitExceeded'].includes(reason);
export const isQuotaError = (e) => e?.message === QUOTA_TEXT;
// Mensajes de Google en palabras simples
function friendly(status, body) {
  const reason = body?.error?.errors?.[0]?.reason || body?.error || '';
  if (reason === 'invalid_grant') return 'YouTube cerró la conexión (pasa cada 7 días mientras la app está en prueba). Toca “Conectar con YouTube” otra vez.';
  if (reason === 'liveStreamingNotEnabled') return 'Este canal no tiene activada la transmisión en vivo. Actívala en YouTube Studio → Emitir en vivo (puede tardar 24 horas).';
  if (isQuota(reason)) return QUOTA_TEXT;
  if (status === 401 || status === 403) return 'YouTube no dio permiso. Toca “Conectar con YouTube” otra vez.';
  return body?.error?.message || body?.error_description || `YouTube respondió con un error (${status}).`;
}

async function tokenRequest(params) {
  const r = await fetch(client.token_uri, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: client.client_id, client_secret: client.client_secret, ...params }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (j.error === 'invalid_grant') { saved = {}; persist(); }
    throw new Error(friendly(r.status, j));
  }
  return j;
}

async function accessToken() {
  if (!saved.refresh_token) throw new Error('Primero conecta YouTube en Transmisión.');
  if (access && access.until > Date.now() + 60000) return access.token;
  const j = await tokenRequest({ grant_type: 'refresh_token', refresh_token: saved.refresh_token });
  access = { token: j.access_token, until: Date.now() + (j.expires_in || 3600) * 1000 };
  return access.token;
}

async function api(method, url, body) {
  const r = await fetch(API + url, { method, headers: { authorization: 'Bearer ' + (await accessToken()), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(friendly(r.status, j));
  return j;
}

// Abre el navegador del computador (rundll32 no se confunde con los & de la dirección)
function openBrowser(url) {
  const p = process.platform === 'win32'
    ? spawn('rundll32', ['url.dll,FileProtocolHandler', url], { detached: true, stdio: 'ignore' })
    : spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { detached: true, stdio: 'ignore' });
  p.on('error', () => {}); p.unref();
}

const page = (title, text) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EKKO</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#07090f;color:#eef0f6;font:16px system-ui,sans-serif;text-align:center">
<div style="max-width:420px;padding:24px"><h1 style="font-weight:600;font-size:26px;margin:0 0 10px">${title}</h1><p style="color:#9aa3b8;line-height:1.5">${text}</p></div></body>`;

// Conectar: abre la página de Google en el computador y espera la respuesta en una dirección local
export function connect(onDone) {
  if (!client) throw new Error('Falta la llave de YouTube de EKKO (server/google-oauth.json).');
  if (pendingLogin) { openBrowser(pendingLogin.url); return { url: pendingLogin.url }; }
  const verifier = crypto.randomBytes(48).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  const state = crypto.randomBytes(16).toString('hex');
  const srv = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname !== '/') { res.writeHead(404); return res.end(); }
    const finish = (ok, msg) => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(page(ok ? 'Listo' : 'No se conectó', msg)); close(); onDone?.(ok, msg); };
    if (u.searchParams.get('state') !== state) return finish(false, 'La respuesta no coincide. Vuelve a tocar “Conectar con YouTube” en EKKO.');
    if (u.searchParams.get('error')) return finish(false, 'No se dio el permiso. Si fue sin querer, vuelve a tocar “Conectar con YouTube” en EKKO.');
    try {
      const j = await tokenRequest({ grant_type: 'authorization_code', code: u.searchParams.get('code'), code_verifier: verifier, redirect_uri: redirect });
      if (!j.refresh_token) throw new Error('Google no entregó el permiso permanente. Vuelve a intentarlo.');
      saved = { refresh_token: j.refresh_token, at: new Date().toISOString() };
      access = { token: j.access_token, until: Date.now() + (j.expires_in || 3600) * 1000 };
      const ch = await api('GET', '/channels?part=snippet&mine=true').catch(() => null);
      const c = ch?.items?.[0];
      saved.channel = c ? { id: c.id, title: c.snippet.title, thumb: c.snippet.thumbnails?.default?.url || '' } : null;
      persist();
      finish(true, `EKKO quedó conectado con el canal <b>${(saved.channel?.title || 'de YouTube').replace(/[<>]/g, '')}</b>. Ya puedes cerrar esta ventana y volver a EKKO.`);
    } catch (e) { finish(false, e.message); }
  });
  let redirect = '';
  const timer = setTimeout(() => { close(); onDone?.(false, 'Se acabó el tiempo para conectar YouTube. Vuelve a intentarlo.'); }, 5 * 60 * 1000);
  function close() { clearTimeout(timer); try { srv.close(); } catch {} pendingLogin = null; yt.connecting = false; }
  return new Promise((resolve, reject) => {
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      redirect = `http://127.0.0.1:${srv.address().port}`;
      const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: client.client_id, redirect_uri: redirect, response_type: 'code', scope: SCOPE, access_type: 'offline', prompt: 'consent', code_challenge: challenge, code_challenge_method: 'S256', state });
      pendingLogin = { url };
      yt.connecting = true;
      openBrowser(url);
      resolve({ url });
    });
  });
}

export async function disconnect() {
  const t = saved.refresh_token;
  saved = {}; access = null; yt.last = null; persist();
  if (t) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(t), { method: 'POST' }).catch(() => {});
}

// La transmisión de YouTube a la que se le pone el título: la que está en vivo; si no hay, la próxima
async function currentBroadcast() {
  for (const status of ['active', 'upcoming']) {
    const j = await api('GET', `/liveBroadcasts?part=snippet,status&broadcastStatus=${status}&broadcastType=all&maxResults=10`);
    const items = (j.items || []).sort((a, b) => String(b.snippet.scheduledStartTime || '').localeCompare(String(a.snippet.scheduledStartTime || '')));
    if (items.length) return { item: items[0], status };
  }
  return null;
}

// Pone el título y la descripción. Devuelve { status } o null si YouTube todavía no tiene la transmisión.
export async function setTitle({ title, description }) {
  const clean = (s, max) => String(s || '').replace(/[<>]/g, '').trim().slice(0, max);
  const t = clean(title, 100);
  if (!t) throw new Error('El título está vacío. Escríbelo en Transmisión → Título de la transmisión.');
  const found = await currentBroadcast();
  if (!found) return null;
  const sn = found.item.snippet;
  const d = clean(description, 4900);
  if (sn.title !== t || (sn.description || '') !== d) {
    await api('PUT', '/liveBroadcasts?part=snippet', { id: found.item.id, snippet: { title: t, description: d, scheduledStartTime: sn.scheduledStartTime } });
  }
  yt.foundId = found.item.id;
  return { status: found.status, id: found.item.id };
}

// ---------------------------------------------------------------- transmitir con la cuenta conectada (sin copiar la clave)
// EKKO crea una sola "llave" reutilizable en el canal y, por cada culto, una transmisión nueva con su título,
// privacidad y latencia. La transmisión empieza sola al llegar la señal y termina sola al cortarla.

// La llave reutilizable del canal (dirección del servidor + clave)
export async function ensureStream() {
  const info = (s) => ({ id: s.id, url: s.cdn?.ingestionInfo?.ingestionAddress, key: s.cdn?.ingestionInfo?.streamName });
  if (saved.streamId) {
    const j = await api('GET', `/liveStreams?part=cdn,status&id=${saved.streamId}`);
    if (j.items?.[0]) return info(j.items[0]);
  }
  const s = await api('POST', '/liveStreams?part=snippet,cdn,contentDetails,status', {
    snippet: { title: 'EKKO' },
    cdn: { ingestionType: 'rtmp', resolution: 'variable', frameRate: 'variable' },
    contentDetails: { isReusable: true },
  });
  saved.streamId = s.id; persist();
  return info(s);
}

const clean = (s, max) => String(s || '').replace(/[<>]/g, '').trim().slice(0, max);

// La transmisión de este culto: la reutiliza si sigue abierta (por ejemplo después de la señal de prueba), si no la crea
export async function ensureBroadcast({ title, description, privacy = 'public', latency = 'normal', autoStart = true }) {
  const t = clean(title, 100) || 'Transmisión en vivo';
  const d = clean(description, 4900);
  const status = { privacyStatus: privacy, selfDeclaredMadeForKids: false };
  if (saved.broadcastId) {
    const j = await api('GET', `/liveBroadcasts?part=snippet,status,contentDetails&id=${saved.broadcastId}`);
    const b = j.items?.[0];
    if (b && !['complete', 'revoked'].includes(b.status.lifeCycleStatus)) {
      await api('PUT', '/liveBroadcasts?part=snippet,status', { id: b.id, snippet: { title: t, description: d, scheduledStartTime: b.snippet.scheduledStartTime }, status }).catch(() => {});
      return { id: b.id, lifeCycle: b.status.lifeCycleStatus, reused: true };
    }
  }
  const stream = await ensureStream();
  const b = await api('POST', '/liveBroadcasts?part=snippet,status,contentDetails', {
    snippet: { title: t, description: d, scheduledStartTime: new Date().toISOString() },
    status,
    contentDetails: { enableAutoStart: autoStart, enableAutoStop: true, enableDvr: true, latencyPreference: latency, monitorStream: { enableMonitorStream: true } },
  });
  await api('POST', `/liveBroadcasts/bind?id=${b.id}&part=id,contentDetails&streamId=${stream.id}`);
  saved.broadcastId = b.id; persist();
  return { id: b.id, lifeCycle: b.status?.lifeCycleStatus || 'created', reused: false };
}

// Pasa la transmisión a "prueba" (vista previa solo en YouTube Studio) o a "en vivo" (pública)
export async function transition(to) {
  if (!saved.broadcastId) return false;
  const j = await api('GET', `/liveBroadcasts?part=status&id=${saved.broadcastId}`);
  const cur = j.items?.[0]?.status?.lifeCycleStatus;
  if (!cur || cur === to || cur === 'live' || (to === 'testing' && cur === 'testing')) return true;
  // con la vista previa activa, YouTube exige pasar por "prueba" antes de "en vivo"
  if (to === 'live' && cur !== 'testing' && cur !== 'liveStarting') await api('POST', `/liveBroadcasts/transition?broadcastStatus=testing&id=${saved.broadcastId}&part=status`).catch(() => {});
  await api('POST', `/liveBroadcasts/transition?broadcastStatus=${to}&id=${saved.broadcastId}&part=status`);
  return true;
}

// Al terminar el culto: si nunca salió en vivo (solo hubo prueba) se borra para no dejar eventos vacíos en el canal
export async function finishBroadcast() {
  const id = saved.broadcastId;
  if (!id) return;
  saved.broadcastId = null; persist();
  try {
    const j = await api('GET', `/liveBroadcasts?part=status&id=${id}`);
    const lc = j.items?.[0]?.status?.lifeCycleStatus;
    if (['created', 'ready', 'testing', 'testStarting'].includes(lc)) await api('DELETE', `/liveBroadcasts?id=${id}`);
  } catch {}
}
// Sube la miniatura (PNG) a la transmisión
export async function setThumbnail(videoId, png) {
  const r = await fetch(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${videoId}`, { method: 'POST', headers: { authorization: 'Bearer ' + (await accessToken()), 'content-type': 'image/png' }, body: png });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const reason = j?.error?.errors?.[0]?.reason;
    if (r.status === 403 && /forbidden|thumbnail/i.test(reason || '')) throw new Error('YouTube no deja poner miniaturas en este canal todavía: verifica el canal con tu teléfono en youtube.com/verify.');
    throw new Error(friendly(r.status, j));
  }
}
export const currentBroadcastId = () => saved.broadcastId || yt.foundId;
export const broadcastUrl = () => (saved.broadcastId ? `https://studio.youtube.com/video/${saved.broadcastId}/livestreaming` : null);

// ---------------------------------------------------------------- comentarios del chat en vivo
// Cada lectura gasta 5 unidades de las 10.000 diarias que comparten todas las iglesias. Por eso el ritmo depende de si
// la gente está escribiendo, y después de muchas lecturas en el mismo culto se espacia más.
export function chatWait() {
  const last = chat.messages.at(-1)?.at || 0;
  const base = Date.now() - last < 5 * 60000 ? 30000 : 90000;
  return chat.reads > 100 ? Math.max(base, 180000) : base;
}
const PRAYER = /(oraci[oó]n|orar|oren|ora por|oremos|petici[oó]n|intercedan|intercesi[oó]n|clamen|enferm|sanidad|necesito a dios)/i;
export const chat = { messages: [], liveChatId: null, page: null, broadcastId: null, reads: 0 };
export async function chatPoll() {
  const id = saved.broadcastId || yt.foundId || (await currentBroadcast().then((f) => f?.item?.id).catch(() => null));
  if (!id) return [];
  if (chat.broadcastId !== id) {
    const j = await api('GET', `/liveBroadcasts?part=snippet&id=${id}`);
    Object.assign(chat, { broadcastId: id, liveChatId: j.items?.[0]?.snippet?.liveChatId || null, page: null, messages: [], reads: 0 });
  }
  if (!chat.liveChatId) return [];
  chat.reads++;
  const j = await api('GET', `/liveChat/messages?liveChatId=${chat.liveChatId}&part=snippet,authorDetails&maxResults=200${chat.page ? '&pageToken=' + chat.page : ''}`);
  chat.page = j.nextPageToken || chat.page;
  const fresh = (j.items || []).filter((m) => m.snippet?.type === 'textMessageEvent' && !chat.messages.some((x) => x.id === m.id)).map((m) => ({
    id: m.id, author: m.authorDetails?.displayName || '', avatar: m.authorDetails?.profileImageUrl || '',
    text: m.snippet.displayMessage || '', at: Date.parse(m.snippet.publishedAt) || Date.now(), prayer: PRAYER.test(m.snippet.displayMessage || ''),
  }));
  chat.messages.push(...fresh);
  if (chat.messages.length > 300) chat.messages.splice(0, chat.messages.length - 300);
  return fresh;
}
export function chatReset() { Object.assign(chat, { messages: [], liveChatId: null, page: null, broadcastId: null, reads: 0 }); }
