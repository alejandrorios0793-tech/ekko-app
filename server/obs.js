// Control de OBS por obs-websocket v5
import { EventEmitter } from 'node:events';
import OBSWebSocket, { EventSubscription } from 'obs-websocket-js';
import { layoutRects } from './layouts.js';

export const SCENE_SCREEN = 'EKKO · Pantalla';
export const SCENE_SOURCES = 'EKKO ▸ Fuentes';
export const OVERLAY_INPUT = 'EKKO · Gráficos';
export const camScene = (c) => `EKKO · ${c.name}`;
const camInner = (c) => `EKKO ▸ ${c.name}`;
const isEkkoScene = (n) => n.startsWith('EKKO · ') || n.startsWith('EKKO ▸ ');

const F_SHARP = 'EKKO Nitidez';
const F_DENOISE = 'EKKO Reducción de ruido';
const F_COLOR = 'EKKO Perfil de imagen';

// Cadena de voz con filtros nativos de OBS: ruido → nivelador suave → compresor → limitador
const VOICE = {
  soft: { up: { ratio: 1.5, threshold: -38 }, comp: { ratio: 2.5, threshold: -20, gain: 2 } },
  medium: { up: { ratio: 2, threshold: -36 }, comp: { ratio: 3.5, threshold: -22, gain: 4 } },
  strong: { up: { ratio: 3, threshold: -34 }, comp: { ratio: 5, threshold: -24, gain: 6 } },
};
const VF = { noise: 'EKKO Voz · Ruido', up: 'EKKO Voz · Nivelador', comp: 'EKKO Voz · Compresor', limit: 'EKKO Voz · Limitador' };
const db = (mul) => (mul > 0 ? 20 * Math.log10(mul) : -100);

// Temperatura (-1 frío … 1 cálido) → multiplicador de color de OBS (0xAABBGGRR)
function tempColor(t = 0) {
  const r = t < 0 ? 255 * (1 + 0.22 * t) : 255, b = t > 0 ? 255 * (1 - 0.22 * t) : 255, g = 255 * (1 - 0.04 * Math.abs(t));
  return ((255 << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
}

// Filtro bilateral ligero para obs-shaderfilter (si el plugin está instalado)
const DENOISE_SHADER = `
uniform float strength = 0.12;
float4 mainImage(VertData v_in) : TARGET
{
    float4 c = image.Sample(textureSampler, v_in.uv);
    float4 sum = c; float wsum = 1.0;
    [unroll] for (int x = -2; x <= 2; x++) {
        [unroll] for (int y = -2; y <= 2; y++) {
            if (x == 0 && y == 0) continue;
            float2 o = float2(x, y) * uv_pixel_interval;
            float4 s = image.Sample(textureSampler, v_in.uv + o);
            float d = distance(s.rgb, c.rgb);
            float w = exp(-(d * d) / (2.0 * strength * strength)) * exp(-float(x * x + y * y) / 4.5);
            sum += s * w; wsum += w;
        }
    }
    return sum / wsum;
}`;

export class ObsController extends EventEmitter {
  constructor() {
    super();
    this.obs = new OBSWebSocket();
    this.status = { connected: false, error: null, scenes: [], currentScene: null, streaming: false, recording: false, streamTime: null, recordTime: null, stats: null, version: null, canvas: { w: 1920, h: 1080 }, filters: { sharpen: null, denoise: null } };
    this.cfg = null;
    this.reconnectTimer = null;
    this.manualDisconnect = false;

    const o = this.obs;
    o.on('ConnectionClosed', (e) => {
      if (this.closingOnPurpose) return; // lo cerró EKKO para reconectar: no programar otra reconexión
      const was = this.status.connected;
      this.status.connected = false;
      if (was) this.status.error = 'Conexión con OBS cerrada';
      this.emitStatus();
      this.scheduleReconnect();
    });
    o.on('CurrentProgramSceneChanged', ({ sceneName }) => { this.status.currentScene = sceneName; this.emitStatus(); });
    o.on('SceneListChanged', () => this.refreshScenes());
    o.on('SceneNameChanged', () => this.refreshScenes());
    o.on('StreamStateChanged', ({ outputActive, outputState }) => {
      this.status.streaming = outputActive;
      this.status.streamState = outputState;
      if (!outputActive) this.status.streamTime = null;
      this.emitStatus();
      this.emit('stream', outputActive);
    });
    o.on('RecordStateChanged', ({ outputActive, outputState, outputPath }) => {
      this.status.recording = outputActive; if (!outputActive) this.status.recordTime = null; this.emitStatus();
      this.emit('record', { active: outputActive, state: outputState, path: outputPath || null });
    });
    o.on('ReplayBufferSaved', ({ savedReplayPath }) => this.emit('replaySaved', savedReplayPath));
    o.on('ReplayBufferStateChanged', ({ outputActive }) => { this.status.replay = outputActive; this.emitStatus(); });
    o.on('InputVolumeMeters', ({ inputs }) => {
      const now = Date.now();
      for (const i of inputs) {
        const ch = i.inputLevelsMul || [];
        const peak = Math.max(-100, ...ch.map((c) => db(c[1])));
        const mag = Math.max(-100, ...ch.map((c) => db(c[0])));
        const L = this.levels[i.inputName] || (this.levels[i.inputName] = { lastSignal: 0, clips: [] });
        L.peak = peak; L.mag = mag; L.at = now;
        if (peak > -50) L.lastSignal = now;
        if (peak > -0.5) { L.clips.push(now); if (L.clips.length > 40) L.clips.shift(); }
      }
    });
    o.on('InputMuteStateChanged', ({ inputName, inputMuted }) => { const a = this.audio.find((x) => x.name === inputName); if (a) { a.muted = inputMuted; this.emit('audio'); } });
    o.on('InputVolumeChanged', ({ inputName, inputVolumeDb }) => { const a = this.audio.find((x) => x.name === inputName); if (a) { a.volumeDb = inputVolumeDb; this.emit('audio'); } });
    o.on('InputCreated', () => this.refreshAudio());
    o.on('InputRemoved', () => this.refreshAudio());
    o.on('InputNameChanged', () => this.refreshAudio());
    this.levels = {};
    this.audio = [];
    this.prevBytes = null;

    setInterval(() => this.poll(), 2000);
  }

  emitStatus() { this.emit('status', this.status); }

  configure(obsCfg) { this.cfg = obsCfg; }

  scheduleReconnect() {
    clearTimeout(this.reconnectTimer);
    if (this.manualDisconnect || !this.cfg?.autoConnect) return;
    this.reconnectTimer = setTimeout(() => this.connect().catch(() => {}), 5000);
  }

  // Conectar con OBS. Si ya está conectado no hace nada (antes cerraba y volvía a abrir la conexión, y ese cierre
  // programaba otra reconexión: quedaba en un ciclo cada 5 s que recargaba gráficos, escenas y cámara sin parar).
  // force = true solo cuando se cambian la dirección o la contraseña.
  async connect(force = false) {
    clearTimeout(this.reconnectTimer);
    this.manualDisconnect = false;
    if (this.connecting) return this.connecting;
    if (this.status.connected && !force) return true;
    this.connecting = this.doConnect().finally(() => { this.connecting = null; });
    return this.connecting;
  }

  async doConnect() {
    this.closingOnPurpose = true;
    try { await this.obs.disconnect(); } catch {}
    this.closingOnPurpose = false;
    clearTimeout(this.reconnectTimer);
    try {
      const { obsWebSocketVersion } = await this.obs.connect(this.cfg.url, this.cfg.password || undefined, { rpcVersion: 1, eventSubscriptions: EventSubscription.All | EventSubscription.InputVolumeMeters });
      const v = await this.obs.call('GetVersion');
      const vs = await this.obs.call('GetVideoSettings');
      this.status = { ...this.status, connected: true, error: null, version: `OBS ${v.obsVersion} · WS ${obsWebSocketVersion}`, canvas: { w: vs.baseWidth, h: vs.baseHeight }, output: { w: vs.outputWidth, h: vs.outputHeight, fps: vs.fpsNumerator / vs.fpsDenominator } };
      await this.enableReconnect();
      await this.refreshAudio();
      const st = await this.obs.call('GetStreamStatus');
      this.status.streaming = st.outputActive;
      const rs = await this.obs.call('GetRecordStatus');
      this.status.recording = rs.outputActive;
      await this.detectFilters();
      await this.refreshScenes();
      this.emit('connected');
      return true;
    } catch (e) {
      this.status.connected = false;
      this.status.error = humanError(e);
      this.emitStatus();
      this.scheduleReconnect();
      throw new Error(this.status.error);
    }
  }

  async disconnect() {
    this.manualDisconnect = true;
    clearTimeout(this.reconnectTimer);
    try { await this.obs.disconnect(); } catch {}
    this.status.connected = false;
    this.status.error = null;
    this.emitStatus();
  }

  async call(req, data) {
    if (!this.status.connected) throw new Error('Abre el programa OBS en el computador y espera unos segundos.');
    return this.obs.call(req, data);
  }

  async poll() {
    if (!this.status.connected) return;
    try {
      const st = await this.obs.call('GetStats');
      const s = this.status.stats = {
        cpu: Math.round(st.cpuUsage), memMB: Math.round(st.memoryUsage), fps: Math.round(st.activeFps * 10) / 10, fpsTarget: this.status.output?.fps || 30,
        renderMs: Math.round(st.averageFrameRenderTime * 10) / 10,
        renderSkipped: st.renderSkippedFrames, renderTotal: st.renderTotalFrames, // GPU sobrecargada
        encodeSkipped: st.outputSkippedFrames, encodeTotal: st.outputTotalFrames, // codificador sobrecargado
        diskFreeMB: Math.round(st.availableDiskSpace || 0),
      };
      if (this.status.streaming) {
        const ss = await this.obs.call('GetStreamStatus');
        this.status.streamTime = ss.outputTimecode?.split('.')[0];
        s.congestion = Math.round((ss.outputCongestion || 0) * 100);
        s.netDropped = ss.outputSkippedFrames; s.netTotal = ss.outputTotalFrames; // perdidos por la red
        s.reconnecting = ss.outputReconnecting;
        const now = Date.now();
        if (this.prevBytes && ss.outputBytes >= this.prevBytes.b) s.kbps = Math.round(((ss.outputBytes - this.prevBytes.b) * 8) / (now - this.prevBytes.t));
        this.prevBytes = { b: ss.outputBytes, t: now };
      } else this.prevBytes = null;
      if (this.status.recording) {
        const r = await this.obs.call('GetRecordStatus');
        this.status.recordTime = r.outputTimecode?.split('.')[0];
      }
      this.emitStatus();
    } catch {}
  }

  async refreshScenes() {
    try {
      const { scenes, currentProgramSceneName } = await this.obs.call('GetSceneList');
      this.status.scenes = scenes.map((s) => s.sceneName).reverse();
      this.status.currentScene = currentProgramSceneName;
      this.emitStatus();
    } catch {}
  }

  async detectFilters() {
    let kinds = [];
    try { kinds = (await this.obs.call('GetSourceFilterKindList')).sourceFilterKinds; } catch {
      kinds = ['sharpness_filter'];
    }
    const sharpen = kinds.find((k) => k === 'sharpness_filter_v2') || kinds.find((k) => k === 'sharpness_filter') || null;
    let denoise = null;
    const videoDenoise = kinds.find((k) => /denois/i.test(k) && !/audio|noise_suppress/i.test(k));
    if (videoDenoise) denoise = { kind: videoDenoise, type: 'native' };
    else if (kinds.includes('shader_filter')) denoise = { kind: 'shader_filter', type: 'shader' };
    this.status.filters = { sharpen, denoise, kinds };
  }

  // ---------- Fuentes / dispositivos ----------
  async listSources() {
    const { inputs } = await this.call('GetInputList');
    const audioOnly = /wasapi|pulse|coreaudio|alsa|jack|sck_audio/i;
    return inputs
      .filter((i) => i.inputName !== OVERLAY_INPUT && !audioOnly.test(i.inputKind))
      .map((i) => ({ name: i.inputName, kind: i.inputKind }));
  }

  async ensureScene(name) {
    const { scenes } = await this.call('GetSceneList');
    if (!scenes.some((s) => s.sceneName === name)) await this.call('CreateScene', { sceneName: name });
  }

  async findDshow() {
    const { inputs } = await this.call('GetInputList', { inputKind: 'dshow_input' });
    if (inputs.length) return inputs[0].inputName;
    await this.ensureScene(SCENE_SOURCES);
    const name = 'EKKO · sonda de cámaras';
    await this.call('CreateInput', { sceneName: SCENE_SOURCES, inputName: name, inputKind: 'dshow_input', inputSettings: {}, sceneItemEnabled: false });
    return name;
  }

  async listDevices() {
    const name = await this.findDshow();
    const { propertyItems } = await this.call('GetInputPropertiesListPropertyItems', { inputName: name, propertyName: 'video_device_id' });
    return propertyItems.filter((p) => p.itemValue).map((p) => ({ name: p.itemName, id: p.itemValue }));
  }

  async createCameraInput(deviceName, deviceId) {
    await this.ensureScene(SCENE_SOURCES);
    const { inputs } = await this.call('GetInputList');
    let inputName = `Cámara · ${deviceName}`;
    if (inputs.some((i) => i.inputName === inputName)) return inputName; // ya existe
    await this.call('CreateInput', {
      sceneName: SCENE_SOURCES, inputName, inputKind: 'dshow_input',
      inputSettings: { video_device_id: deviceId, res_type: 1, resolution: '1920x1080', active: true, deactivate_when_not_showing: false },
    });
    await this.optimizeCamera(inputName).catch(() => {});
    return inputName;
  }

  // Cámaras USB: en formato "Cualquiera" Windows suele dar solo 5 fps a 1080p.
  // Se pasa a MJPEG (o H264) a 30 fps, que es lo que dan estas cámaras a máxima calidad.
  async optimizeCamera(inputName, force = false) {
    const { inputKind, inputSettings: s } = await this.call('GetInputSettings', { inputName });
    if (inputKind !== 'dshow_input') return null;
    if (!force && s.video_format && s.video_format !== 0) return null; // ya lo eligió alguien
    let fmt = null;
    try {
      const { propertyItems } = await this.call('GetInputPropertiesListPropertyItems', { inputName, propertyName: 'video_format' });
      fmt = propertyItems.find((p) => /MJPEG/i.test(p.itemName)) || propertyItems.find((p) => /H264/i.test(p.itemName));
    } catch {}
    let res = s.resolution;
    try {
      const { propertyItems } = await this.call('GetInputPropertiesListPropertyItems', { inputName, propertyName: 'resolution' });
      const has = (r) => propertyItems.some((p) => p.itemValue === r);
      res = has('1920x1080') ? '1920x1080' : has('1280x720') ? '1280x720' : res;
    } catch {}
    if (!fmt) return null;
    await this.call('SetInputSettings', { inputName, inputSettings: { res_type: 1, resolution: res, video_format: fmt.itemValue, frame_interval: 333333 }, overlay: true });
    return `${fmt.itemName} ${res} a 30 fps`;
  }

  // ---------- Construcción de escenas ----------
  // Deja en la escena solo estas fuentes, en este orden (la primera abajo). Reutiliza los
  // elementos existentes para no soltar fuentes (OBS borra las que quedan sin escena).
  async ensureOnly(sceneName, sources) {
    const { sceneItems } = await this.call('GetSceneItemList', { sceneName });
    const ids = {};
    for (const it of sceneItems) {
      if (sources.includes(it.sourceName) && !ids[it.sourceName]) ids[it.sourceName] = it.sceneItemId;
    }
    for (const src of sources) {
      if (!ids[src]) ids[src] = (await this.call('CreateSceneItem', { sceneName, sourceName: src, sceneItemEnabled: true })).sceneItemId;
      else await this.call('SetSceneItemEnabled', { sceneName, sceneItemId: ids[src], sceneItemEnabled: true });
    }
    for (const it of sceneItems) {
      if (ids[it.sourceName] !== it.sceneItemId) await this.call('RemoveSceneItem', { sceneName, sceneItemId: it.sceneItemId });
    }
    for (let i = 0; i < sources.length; i++) await this.call('SetSceneItemIndex', { sceneName, sceneItemId: ids[sources[i]], sceneItemIndex: i });
    return ids;
  }

  async ensureOverlay(url) {
    const { inputs } = await this.call('GetInputList');
    const { w, h } = this.status.canvas;
    const settings = { url, width: w, height: h, reroute_audio: true, shutdown: false, restart_when_active: false, fps_custom: true, fps: 30, css: '' };
    await this.ensureScene(SCENE_SCREEN);
    if (!inputs.some((i) => i.inputName === OVERLAY_INPUT)) {
      await this.call('CreateInput', { sceneName: SCENE_SCREEN, inputName: OVERLAY_INPUT, inputKind: 'browser_source', inputSettings: settings });
    } else {
      await this.call('SetInputSettings', { inputName: OVERLAY_INPUT, inputSettings: settings });
    }
    // Sonido del video de intro al stream y monitor
    try { await this.call('SetInputAudioMonitorType', { inputName: OVERLAY_INPUT, monitorType: 'OBS_MONITORING_TYPE_MONITOR_AND_OUTPUT' }); } catch {}
  }

  async setFilter(sourceName, filterName, kind, settings, enabled) {
    let exists = true;
    try { await this.call('GetSourceFilter', { sourceName, filterName }); } catch { exists = false; }
    if (!enabled) {
      if (exists) await this.call('RemoveSourceFilter', { sourceName, filterName });
      return;
    }
    if (exists) await this.call('SetSourceFilterSettings', { sourceName, filterName, filterSettings: settings, overlay: true });
    else await this.call('CreateSourceFilter', { sourceName, filterName, filterKind: kind, filterSettings: settings });
  }

  // Perfil (balance de blancos, brillo, contraste, saturación) + nitidez y ruido.
  // Si la cámara está recortada (zoom), se suma nitidez y reducción de ruido automáticamente.
  async applyLook(cam, profiles = [], log = []) {
    const inner = camInner(cam);
    const p = profiles.find((x) => x.id === cam.profileId) || profiles[0] || {};
    const zoom = Math.max(1, Number(cam.view?.zoom) || 1);
    const extra = Math.min(1, (zoom - 1) / 2); // 0 sin zoom … 1 con zoom 3x
    const sharpen = Math.min(1, (p.sharpen ?? 0.2) + extra * 0.25);
    const denoise = Math.min(1, (p.denoise ?? 0) + extra * 0.4);
    const fs = this.status.filters;
    const colorKind = fs.kinds?.includes('color_filter_v2') ? 'color_filter_v2' : 'color_filter';
    const neutral = !p.brightness && !p.contrast && !p.saturation && !p.gamma && !p.temperature;
    await this.setFilter(inner, F_COLOR, colorKind, {
      brightness: (p.brightness || 0) * 0.25, contrast: (p.contrast || 0) * 0.5, saturation: (p.saturation || 0) * 0.6,
      gamma: -(p.gamma || 0) * 0.6, color_multiply: tempColor(p.temperature || 0),
    }, !neutral);
    if (fs.denoise) {
      const settings = fs.denoise.type === 'shader' ? { from_file: false, shader_text: DENOISE_SHADER, strength: 0.05 + denoise * 0.15 } : {};
      await this.setFilter(inner, F_DENOISE, fs.denoise.kind, settings, denoise > 0.02);
    } else if (denoise > 0.02 && !this.warnedDenoise) { this.warnedDenoise = true; log.push('ℹ Reducción de ruido de video no disponible: instala obs-shaderfilter o usa una GPU NVIDIA RTX'); }
    if (fs.sharpen) await this.setFilter(inner, F_SHARP, fs.sharpen, { sharpness: Math.max(0.01, sharpen * 0.3) }, sharpen > 0.02);
    // orden: color → ruido → nitidez
    let i = 0;
    for (const f of [F_COLOR, F_DENOISE, F_SHARP]) {
      try { await this.call('SetSourceFilterIndex', { sourceName: inner, filterName: f, filterIndex: i }); i++; } catch {}
    }
  }

  // "Ver antes / después": apaga las mejoras de imagen unos segundos y las vuelve a encender
  async compareLooks(config, seconds = 4) {
    const targets = [];
    for (const cam of config.cameras) {
      const inner = camInner(cam);
      try {
        const { filters } = await this.call('GetSourceFilterList', { sourceName: inner });
        for (const f of filters) if ([F_COLOR, F_DENOISE, F_SHARP].includes(f.filterName) && f.filterEnabled) targets.push([inner, f.filterName]);
      } catch {}
    }
    for (const [s, f] of targets) await this.call('SetSourceFilterEnabled', { sourceName: s, filterName: f, filterEnabled: false });
    setTimeout(async () => {
      for (const [s, f] of targets) { try { await this.call('SetSourceFilterEnabled', { sourceName: s, filterName: f, filterEnabled: true }); } catch {} }
    }, seconds * 1000);
    return targets.length;
  }

  // Nombre del dispositivo de una cámara USB (para controlar su enfoque desde Windows)
  async deviceName(inputName) {
    try {
      const { inputKind, inputSettings } = await this.call('GetInputSettings', { inputName });
      if (inputKind !== 'dshow_input') return null;
      return String(inputSettings.video_device_id || '').split(':')[0] || null;
    } catch { return null; }
  }

  async applyLooks(config) {
    const log = [];
    for (const cam of config.cameras) {
      const { scenes } = await this.call('GetSceneList');
      if (scenes.some((s) => s.sceneName === camInner(cam))) await this.applyLook(cam, config.profiles, log);
    }
    return log;
  }

  // ---------- Audio ----------
  async refreshAudio() {
    if (!this.status.connected) return;
    try {
      const { inputs } = await this.obs.call('GetInputList');
      const out = [];
      for (const i of inputs) {
        if (i.inputName === OVERLAY_INPUT) continue;
        try {
          const { inputVolumeDb } = await this.obs.call('GetInputVolume', { inputName: i.inputName });
          const { inputMuted } = await this.obs.call('GetInputMute', { inputName: i.inputName });
          let voice = null;
          try { await this.obs.call('GetSourceFilter', { sourceName: i.inputName, filterName: VF.comp }); voice = true; } catch {}
          out.push({ name: i.inputName, kind: i.inputKind, volumeDb: inputVolumeDb, muted: inputMuted, voice: !!voice });
        } catch {} // sin audio
      }
      this.audio = out;
      this.emit('audio');
    } catch {}
  }

  async setVolume(inputName, db) { await this.call('SetInputVolume', { inputName, inputVolumeDb: Math.max(-60, Math.min(20, db)) }); }
  async setMute(inputName, muted) { await this.call('SetInputMute', { inputName, inputMuted: !!muted }); }

  // level: off | soft | medium | strong
  async setVoice(inputName, level) {
    const on = level && level !== 'off';
    const p = VOICE[level] || VOICE.soft;
    const kinds = this.status.filters.kinds || [];
    const noiseKind = kinds.includes('noise_suppress_filter_v2') ? 'noise_suppress_filter_v2' : 'noise_suppress_filter';
    await this.setFilter(inputName, VF.noise, noiseKind, { method: 'rnnoise', suppress_level: -30 }, on);
    if (kinds.includes('upward_compressor_filter') || !kinds.length)
      await this.setFilter(inputName, VF.up, 'upward_compressor_filter', { ratio: p.up.ratio, threshold: p.up.threshold, attack_time: 10, release_time: 150, output_gain: 0, knee_width: 10 }, on);
    await this.setFilter(inputName, VF.comp, 'compressor_filter', { ratio: p.comp.ratio, threshold: p.comp.threshold, attack_time: 6, release_time: 80, output_gain: p.comp.gain }, on);
    await this.setFilter(inputName, VF.limit, 'limiter_filter', { threshold: -2, release_time: 60 }, on);
    let i = 0;
    for (const f of [VF.noise, VF.up, VF.comp, VF.limit]) { try { await this.call('SetSourceFilterIndex', { sourceName: inputName, filterName: f, filterIndex: i }); i++; } catch {} }
    await this.refreshAudio();
  }

  // ---------- Grabación / reconexión ----------
  // Búfer de repetición: OBS guarda en memoria los últimos minutos y solo los escribe en disco al pedirlo.
  // Si está apagado en los ajustes de OBS, EKKO lo activa (2 minutos) en el perfil actual.
  async ensureReplayBuffer(seconds = 120) {
    const start = async () => { const st = await this.call('GetReplayBufferStatus'); if (!st.outputActive) await this.call('StartReplayBuffer'); };
    try { await start(); return true; } catch {}
    try {
      const { parameterValue: mode } = await this.call('GetProfileParameter', { parameterCategory: 'Output', parameterName: 'Mode' });
      const cat = mode === 'Advanced' ? 'AdvOut' : 'SimpleOutput';
      await this.call('SetProfileParameter', { parameterCategory: cat, parameterName: 'RecRB', parameterValue: 'true' });
      await this.call('SetProfileParameter', { parameterCategory: cat, parameterName: 'RecRBTime', parameterValue: String(seconds) });
      await start();
      return true;
    } catch { return false; }
  }
  async stopReplayBuffer() { try { await this.call('StopReplayBuffer'); } catch {} }
  saveReplay(timeout = 15000) {
    return new Promise((ok, fail) => {
      const t = setTimeout(() => { this.off('replaySaved', on); fail(new Error('OBS no guardó el momento a tiempo.')); }, timeout);
      const on = (p) => { clearTimeout(t); ok(p); };
      this.once('replaySaved', on);
      this.call('SaveReplayBuffer').catch((e) => { clearTimeout(t); this.off('replaySaved', on); fail(e); });
    });
  }
  async recordOffset() { const st = await this.call('GetRecordStatus'); return st.outputActive ? (st.outputDuration || 0) / 1000 : null; }

  // ¿OBS tiene una cuenta conectada (YouTube, Twitch…) en Ajustes → Emisión? Si la tiene, OBS exige su propia
  // ventana de "configurar emisión" antes de transmitir y EKKO no puede saltarla desde fuera.
  async connectedAccount() {
    try { return (await this.call('GetProfileParameter', { parameterCategory: 'Auth', parameterName: 'Type' })).parameterValue || null; } catch { return null; }
  }

  async getRecordDir() { return (await this.call('GetRecordDirectory')).recordDirectory; }
  async setRecordDir(dir) { await this.call('SetRecordDirectory', { recordDirectory: dir }); }
  async enableReconnect() {
    try {
      await this.obs.call('SetProfileParameter', { parameterCategory: 'Output', parameterName: 'Reconnect', parameterValue: 'true' });
      await this.obs.call('SetProfileParameter', { parameterCategory: 'Output', parameterName: 'RetryDelay', parameterValue: '3' });
      await this.obs.call('SetProfileParameter', { parameterCategory: 'Output', parameterName: 'MaxRetries', parameterValue: '50' });
    } catch {}
  }
  async getOutputInfo() {
    const mode = (await this.call('GetProfileParameter', { parameterCategory: 'Output', parameterName: 'Mode' })).parameterValue || 'Simple';
    let bitrate = null;
    if (mode === 'Simple') bitrate = Number((await this.call('GetProfileParameter', { parameterCategory: 'SimpleOutput', parameterName: 'VBitrate' })).parameterValue) || 2500;
    const vs = await this.call('GetVideoSettings');
    return { mode, bitrate, outW: vs.outputWidth, outH: vs.outputHeight, fps: vs.fpsNumerator / vs.fpsDenominator, baseW: vs.baseWidth, baseH: vs.baseHeight };
  }
  // Equipo sin tarjeta de video: salida 720p a 30 fps (el lienzo se queda en 1080 para que los gráficos no cambien),
  // escalado liviano, bitrate de 720p y el codificador por hardware del equipo (AMD, Intel o NVIDIA) en vez del procesador.
  async lightMode({ gpuVendor = null, bitrate = 3500 } = {}) {
    if (this.status.streaming || this.status.recording) throw new Error('Haz este cambio fuera del aire (sin transmitir ni grabar).');
    const done = [], todo = [];
    const vs = await this.call('GetVideoSettings');
    await this.call('SetVideoSettings', { baseWidth: vs.baseWidth, baseHeight: vs.baseHeight, outputWidth: 1280, outputHeight: 720, fpsNumerator: 30, fpsDenominator: 1 });
    done.push(`Salida de video: 1280×720 a 30 cuadros (el lienzo sigue en ${vs.baseWidth}×${vs.baseHeight})`);
    await this.call('SetProfileParameter', { parameterCategory: 'Video', parameterName: 'ScaleType', parameterValue: 'bilinear' }).catch(() => {});
    done.push('Escalado: bilineal (el más liviano)');
    const mode = (await this.call('GetProfileParameter', { parameterCategory: 'Output', parameterName: 'Mode' })).parameterValue || 'Simple';
    const simpleEnc = { amd: 'amd', intel: 'qsv', nvidia: 'nvenc' }[gpuVendor];
    if (mode === 'Simple') {
      await this.call('SetProfileParameter', { parameterCategory: 'SimpleOutput', parameterName: 'VBitrate', parameterValue: String(bitrate) });
      done.push(`Bitrate de video: ${bitrate} kbps`);
      if (simpleEnc) {
        await this.call('SetProfileParameter', { parameterCategory: 'SimpleOutput', parameterName: 'StreamEncoder', parameterValue: simpleEnc });
        done.push(`Codificador: ${{ amd: 'AMD por hardware', intel: 'Intel Quick Sync', nvidia: 'NVIDIA NVENC' }[gpuVendor]} (el procesador descansa)`);
      } else todo.push('No encontré codificador por hardware. En OBS → Ajustes → Salida deja “x264” con preajuste “veryfast”.');
    } else {
      todo.push(`OBS está en modo de salida Avanzado: en Ajustes → Salida → Transmisión pon el codificador ${{ amd: '“AMD HW H.264 (AVC)”', intel: '“QuickSync H.264”', nvidia: '“NVIDIA NVENC H.264”' }[gpuVendor] || 'por hardware'} y ${bitrate} kbps.`);
    }
    todo.push('Cierra y vuelve a abrir OBS para que tome el cambio de codificador.');
    return { done, todo };
  }

  async applyOutput({ width, height, bitrate }) {
    const res = [];
    if (width && height) {
      if (this.status.streaming) res.push('La resolución solo se puede cambiar fuera del aire');
      else { await this.call('SetVideoSettings', { outputWidth: width, outputHeight: height }); res.push(`Resolución de salida: ${width}×${height}`); }
    }
    if (bitrate) {
      const info = await this.getOutputInfo();
      if (info.mode === 'Simple') { await this.call('SetProfileParameter', { parameterCategory: 'SimpleOutput', parameterName: 'VBitrate', parameterValue: String(bitrate) }); res.push(`Bitrate de video: ${bitrate} kbps`); }
      else res.push(`OBS está en modo de salida Avanzado: pon ${bitrate} kbps a mano en Ajustes → Salida → Transmisión`);
    }
    return res;
  }

  async sync(config, overlayUrl, auto = false) {
    if (!this.status.connected) throw new Error('Abre el programa OBS en el computador y espera unos segundos.');
    const log = [];
    const vs = await this.call('GetVideoSettings');
    this.status.canvas = { w: vs.baseWidth, h: vs.baseHeight };
    const { w, h } = this.status.canvas;
    await this.detectFilters();
    await this.ensureOverlay(overlayUrl);

    // Pantalla completa (intro / final)
    await this.ensureScene(SCENE_SCREEN);
    await this.ensureOnly(SCENE_SCREEN, [OVERLAY_INPUT]);
    log.push(`✓ Escena "${SCENE_SCREEN}"`);

    const expected = new Set([SCENE_SCREEN, SCENE_SOURCES]);
    const { inputs } = await this.call('GetInputList');
    const { scenes } = await this.call('GetSceneList');
    const sourceExists = (n) => inputs.some((i) => i.inputName === n) || scenes.some((s) => s.sceneName === n);

    for (const cam of config.cameras) {
      const inner = camInner(cam), outer = camScene(cam);
      expected.add(inner); expected.add(outer);
      if (!cam.source || !sourceExists(cam.source)) { log.push(`⚠ ${cam.name}: la fuente "${cam.source || '—'}" no existe en OBS`); continue; }

      const opt = await this.optimizeCamera(cam.source).catch(() => null);
      if (opt) { log.push(`✓ ${cam.name}: cámara ajustada a ${opt}`); await new Promise((r) => setTimeout(r, 1200)); }

      // Escena interna: fuente recortada y escalada a pantalla completa
      await this.ensureScene(inner);
      const sceneItemId = (await this.ensureOnly(inner, [cam.source]))[cam.source];
      const { sceneItemTransform: t } = await this.call('GetSceneItemTransform', { sceneName: inner, sceneItemId });
      const sw = t.sourceWidth || w, sh = t.sourceHeight || h;
      const c = cam.crop || { left: 0, right: 0, top: 0, bottom: 0 };
      await this.call('SetSceneItemTransform', {
        sceneName: inner, sceneItemId,
        sceneItemTransform: {
          cropLeft: Math.round(c.left * sw), cropRight: Math.round(c.right * sw),
          cropTop: Math.round(c.top * sh), cropBottom: Math.round(c.bottom * sh),
          boundsType: 'OBS_BOUNDS_SCALE_OUTER', boundsWidth: w, boundsHeight: h, boundsAlignment: 0,
          alignment: 5, positionX: 0, positionY: 0, rotation: 0,
        },
      });

      // Perfil de imagen + nitidez / ruido sobre la escena ya escalada
      await this.applyLook(cam, config.profiles, log);

      // Escena de programa: cámara + gráficos encima
      await this.ensureScene(outer);
      await this.ensureOnly(outer, [inner, OVERLAY_INPUT]);
      log.push(`✓ ${cam.name}`);
    }

    // Composiciones: fondo propio + varias cámaras ubicadas como en televisión + gráficos encima
    const camById = (id) => config.cameras.find((c) => c.id === id);
    const { scenes: nowScenes } = await this.call('GetSceneList');
    for (const l of config.layouts || []) {
      const outer = camScene(l);
      expected.add(outer);
      const slots = [...new Set((l.slots || []).map(camById).filter(Boolean).map(camInner))].filter((n) => nowScenes.some((s) => s.sceneName === n));
      const bgName = `EKKO ⌗ Fondo ${l.id}`;
      await this.ensureScene(outer);
      const bgSettings = { url: overlayUrl.replace('overlay.html', `layout-bg.html?id=${encodeURIComponent(l.id)}`), width: w, height: h, shutdown: false, fps_custom: true, fps: 30, css: '' };
      const { inputs: now } = await this.call('GetInputList');
      if (!now.some((i) => i.inputName === bgName)) await this.call('CreateInput', { sceneName: outer, inputName: bgName, inputKind: 'browser_source', inputSettings: bgSettings });
      else await this.call('SetInputSettings', { inputName: bgName, inputSettings: bgSettings });
      // la imagen en imagen usa la primera cámara de fondo completo: no necesita fondo detrás
      const ids = await this.ensureOnly(outer, [bgName, ...slots, OVERLAY_INPUT]);
      const rects = layoutRects(l.kind);
      const k = w / 1920;
      for (let i = 0; i < slots.length; i++) {
        const rc = rects[i]; if (!rc) continue;
        await this.call('SetSceneItemTransform', { sceneName: outer, sceneItemId: ids[slots[i]], sceneItemTransform: { alignment: 5, positionX: rc.x * k, positionY: rc.y * k, scaleX: rc.w / 1920, scaleY: rc.w / 1920, boundsType: 'OBS_BOUNDS_NONE', cropLeft: 0, cropRight: 0, cropTop: 0, cropBottom: 0 } });
      }
      log.push(`✓ Composición ${l.name}${slots.length < (l.slots || []).length ? ' (faltan cámaras)' : ''}`);
    }
    // fondos de composiciones borradas
    for (const i of (await this.call('GetInputList')).inputs) {
      if (i.inputName.startsWith('EKKO ⌗ Fondo ') && !(config.layouts || []).some((l) => i.inputName === `EKKO ⌗ Fondo ${l.id}`)) await this.call('RemoveInput', { inputName: i.inputName }).catch(() => {});
    }

    // Borrar escenas EKKO de cámaras eliminadas o renombradas.
    // En modo automático nunca se toca la escena que está al aire (se limpia en la siguiente vez).
    const { scenes: all, currentProgramSceneName } = await this.call('GetSceneList');
    const onAir = new Set(auto ? [currentProgramSceneName, currentProgramSceneName.replace('EKKO · ', 'EKKO ▸ ')] : []);
    const fallback = config.cameras.map(camScene).find((n) => expected.has(n) && n !== currentProgramSceneName) || SCENE_SCREEN;
    for (const s of all) {
      if (isEkkoScene(s.sceneName) && !expected.has(s.sceneName) && !onAir.has(s.sceneName)) {
        if (s.sceneName === currentProgramSceneName) await this.call('SetCurrentProgramScene', { sceneName: fallback });
        await this.call('RemoveScene', { sceneName: s.sceneName });
        log.push(`− Eliminada "${s.sceneName}"`);
      }
    }
    await this.applyTransition(config.design);
    await this.refreshScenes();
    return log;
  }

  async applyTransition(design) {
    try {
      const { transitions } = await this.call('GetSceneTransitionList');
      const want = design.transition === 'Cut' ? 'cut_transition' : 'fade_transition';
      const tr = transitions.find((t) => t.transitionKind === want);
      if (tr) await this.call('SetCurrentSceneTransition', { transitionName: tr.transitionName });
      if (design.transition !== 'Cut') await this.call('SetCurrentSceneTransitionDuration', { transitionDuration: Math.max(50, design.transitionMs || 400) });
    } catch {}
  }

  async setScene(sceneName) { await this.call('SetCurrentProgramScene', { sceneName }); }

  async screenshot(sourceName, width = 480) {
    const { imageData } = await this.call('GetSourceScreenshot', { sourceName, imageFormat: 'jpg', imageWidth: width, imageCompressionQuality: 72 });
    return imageData;
  }

  async setStreamTarget(server, key) {
    await this.call('SetStreamServiceSettings', { streamServiceType: 'rtmp_custom', streamServiceSettings: { server, key, use_auth: false } });
  }
  async startStream() { if (!this.status.streaming) await this.call('StartStream'); }
  async stopStream() { if (this.status.streaming) await this.call('StopStream'); }
  async startRecord() { if (!this.status.recording) await this.call('StartRecord'); }
  async stopRecord() { if (this.status.recording) await this.call('StopRecord'); }
}

function humanError(e) {
  const m = String(e?.message || e);
  if (/authentication|auth/i.test(m)) return 'La contraseña de OBS no coincide. Cópiala de OBS (Herramientas → Ajustes del servidor WebSocket) y pégala en Ajustes.';
  if (/ECONNREFUSED|connect|socket/i.test(m) || e?.code === 1006) return 'Abre el programa OBS en el computador. Si ya está abierto, en OBS ve a Herramientas → Ajustes del servidor WebSocket y actívalo.';
  return m;
}
