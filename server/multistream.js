// Multistream: OBS envía a un servidor RTMP local de EKKO y ffmpeg reenvía a cada plataforma.
// Las salidas horizontales se copian sin recodificar; las verticales se recortan a 9:16 y se codifican.
import { EventEmitter } from 'node:events';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import ffmpegStatic from 'ffmpeg-static';

const require = createRequire(import.meta.url);
const NodeMediaServer = require('node-media-server');

export const RTMP_PORT = 1935;
export const LOCAL_SERVER = `rtmp://127.0.0.1:${RTMP_PORT}/live`;
export const LOCAL_KEY = 'ekko';
const SOURCE = `${LOCAL_SERVER}/${LOCAL_KEY}`;

export const PLATFORMS = {
  youtube: { label: 'YouTube', url: 'rtmp://a.rtmp.youtube.com/live2' },
  facebook: { label: 'Facebook', url: 'rtmps://live-api-s.facebook.com:443/rtmp/' },
  instagram: { label: 'Instagram', url: '', vertical: true },
  tiktok: { label: 'TikTok', url: '', vertical: true },
  twitch: { label: 'Twitch', url: 'rtmp://live.twitch.tv/app' },
  kick: { label: 'Kick', url: '' },
  custom: { label: 'Personalizado', url: '' },
};

const FFMPEG = process.env.EKKO_FFMPEG || ffmpegStatic || 'ffmpeg';

function detectEncoder() {
  for (const enc of ['h264_nvenc', 'h264_qsv', 'h264_amf']) {
    const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=black:s=1080x1920:r=30', '-frames:v', '5', '-c:v', enc, '-f', 'null', '-'], { timeout: 15000 });
    if (r.status === 0) return enc;
  }
  return 'libx264';
}

// errores de ffmpeg en palabras simples
function relayMessage(raw) {
  if (/opening input|Input\/output error|I\/O error|Stream not found/i.test(raw)) return 'no llega la señal de OBS a EKKO. Revisa que OBS siga transmitiendo';
  if (/403|Forbidden|Unauthorized|Invalid stream key|BadName/i.test(raw)) return 'la plataforma rechazó la clave de transmisión. Cópiala otra vez';
  if (/timed out|Connection reset|Broken pipe|Network is unreachable|Failed to resolve|getaddrinfo/i.test(raw)) return 'se cortó la conexión a internet con la plataforma';
  return (raw || 'desconectado').slice(0, 160);
}
const joinUrl =(url, key) => (key ? url.replace(/\/+$/, '') + '/' + key.replace(/^\/+/, '') : url);

export class Multistream extends EventEmitter {
  constructor() {
    super();
    this.publishing = false;
    this.relays = new Map(); // id -> { proc, state, message, retry, dest }
    this.destinations = [];
    this.encoder = null;
    this.nms = new NodeMediaServer({ logType: 1, rtmp: { port: RTMP_PORT, chunk_size: 60000, gop_cache: true, ping: 30, ping_timeout: 60 } });
    this.nms.on('prePublish', (id, streamPath) => {
      if (streamPath !== `/live/${LOCAL_KEY}`) this.nms.getSession(id)?.reject();
    });
    this.nms.on('postPublish', (id, streamPath) => {
      if (streamPath !== `/live/${LOCAL_KEY}`) return;
      this.publishing = true;
      this.startAll();
      this.emitStatus();
    });
    this.nms.on('donePublish', (id, streamPath) => {
      if (streamPath !== `/live/${LOCAL_KEY}`) return;
      this.publishing = false;
      this.stopAll();
      this.emitStatus();
    });
    try { this.nms.run(); } catch (e) { console.error('[EKKO] No se pudo iniciar RTMP local:', e.message); }
    setTimeout(() => { this.encoder = detectEncoder(); console.log(`[EKKO] Codificador para vertical: ${this.encoder}`); }, 500);
  }

  configure(streamCfg) {
    this.cfg = streamCfg;
    this.destinations = streamCfg.destinations || [];
    if (!this.publishing) return this.emitStatus();
    // Aplicar cambios en caliente: parar las que ya no estén activas, arrancar las nuevas
    for (const [id, r] of this.relays) {
      const d = this.destinations.find((x) => x.id === id);
      if (!d || !d.enabled || JSON.stringify(d) !== JSON.stringify(r.dest)) this.stopRelay(id);
    }
    this.startAll();
  }

  status() {
    const list = this.destinations.map((d) => {
      const r = this.relays.get(d.id);
      return { id: d.id, state: !d.enabled ? 'off' : r ? r.state : this.publishing ? 'connecting' : 'waiting', message: r?.message || '', kbps: r?.stats?.kbps ?? null, speed: r?.stats?.speed ?? null, retries: r?.attempts || 0 };
    });
    return { publishing: this.publishing, encoder: this.encoder, relays: list };
  }
  emitStatus() { this.emit('status', this.status()); }

  startAll() {
    if (!this.publishing) return;
    for (const d of this.destinations) if (d.enabled && !this.relays.has(d.id)) this.startRelay(d);
  }

  stopAll() { for (const id of [...this.relays.keys()]) this.stopRelay(id); }

  stopRelay(id) {
    const r = this.relays.get(id);
    if (!r) return;
    r.stopped = true;
    clearTimeout(r.retry); clearTimeout(r.liveTimer);
    try { r.proc?.kill('SIGKILL'); } catch {}
    this.relays.delete(id);
    this.emitStatus();
  }

  buildArgs(d) {
    const target = joinUrl(d.url || PLATFORMS[d.platform]?.url || '', d.key || '');
    const base = ['-hide_banner', '-loglevel', 'error', '-progress', 'pipe:1', '-stats_period', '2', '-rw_timeout', '10000000', '-i', SOURCE];
    if (!d.vertical) return [...base, '-map', '0', '-c', 'copy', '-f', 'flv', target];
    const pos = Math.min(1, Math.max(0, Number(d.verticalPosition ?? 0.5)));
    const [W, H] = d.verticalQuality === '720' ? [720, 1280] : [1080, 1920];
    const br = Number(this.cfg?.verticalBitrate || 4500);
    const enc = this.encoder || 'libx264';
    const encArgs = enc === 'libx264' ? ['-c:v', 'libx264', '-preset', 'veryfast'] : enc === 'h264_nvenc' ? ['-c:v', enc, '-preset', 'p4'] : ['-c:v', enc];
    return [
      ...base,
      '-vf', `crop=w=trunc(ih*9/32)*2:h=ih:x=(iw-ow)*${pos}:y=0,scale=${W}:${H}:flags=lanczos,setsar=1,unsharp=5:5:0.5`,
      ...encArgs, '-b:v', `${br}k`, '-maxrate', `${br}k`, '-bufsize', `${br * 2}k`, '-pix_fmt', 'yuv420p', '-r', '30', '-g', '60',
      '-c:a', 'aac', '-b:a', '160k', '-ar', '44100',
      '-f', 'flv', target,
    ];
  }

  startRelay(d) {
    const r = { dest: JSON.parse(JSON.stringify(d)), state: 'connecting', message: '', proc: null, attempts: (this.relays.get(d.id)?.attempts || 0) };
    this.relays.set(d.id, r);
    if (!(d.url || PLATFORMS[d.platform]?.url) || !d.key && d.platform !== 'custom') {
      r.state = 'error'; r.message = 'Falta URL o clave de transmisión';
      return this.emitStatus();
    }
    const proc = spawn(FFMPEG, this.buildArgs(d), { windowsHide: true });
    r.proc = proc;
    let errBuf = '';
    proc.stderr.on('data', (b) => { errBuf = (errBuf + b.toString()).slice(-600); });
    let outBuf = '';
    proc.stdout.on('data', (b) => {
      outBuf += b.toString();
      const blocks = outBuf.split(/progress=\w+\r?\n/);
      outBuf = blocks.pop();
      const last = blocks.pop();
      if (!last) return;
      const kv = Object.fromEntries(last.split(/\r?\n/).filter(Boolean).map((l) => l.split('=')));
      r.stats = { kbps: Math.round(parseFloat(kv.bitrate) || 0) || null, speed: parseFloat(kv.speed) || null };
      if (r.state === 'live') this.emitStatus();
    });
    r.liveTimer = setTimeout(() => { if (this.relays.get(d.id) === r) { r.state = 'live'; r.message = ''; r.attempts = 0; this.emitStatus(); } }, 5000);
    proc.on('exit', () => {
      clearTimeout(r.liveTimer);
      if (r.stopped || this.relays.get(d.id) !== r) return;
      r.state = 'error';
      r.message = relayMessage(errBuf.trim().split('\n').pop() || '');
      r.attempts++;
      this.emitStatus();
      if (this.publishing) {
        r.retry = setTimeout(() => {
          if (this.relays.get(d.id) !== r || !this.publishing) return;
          this.relays.delete(d.id);
          const cur = this.destinations.find((x) => x.id === d.id);
          if (cur?.enabled) { this.startRelay(cur); this.relays.get(d.id).attempts = r.attempts; }
        }, Math.min(30000, 3000 * r.attempts));
      }
    });
    proc.on('error', (e) => { r.state = 'error'; r.message = e.message; this.emitStatus(); });
    this.emitStatus();
  }
}
