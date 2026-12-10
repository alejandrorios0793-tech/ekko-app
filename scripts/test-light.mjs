// Prueba del modo "Equipo sin tarjeta de video": guarda los ajustes actuales de OBS, aplica el modo,
// comprueba que OBS los tomó y deja todo como estaba. Uso: node scripts/test-light.mjs [carpeta de datos]
import fs from 'node:fs';
import path from 'node:path';
import OBSWebSocket from 'obs-websocket-js';
import { ObsController } from '../server/obs.js';

const cfg = JSON.parse(fs.readFileSync(path.join(process.argv[2] || 'data', 'config.json'), 'utf8'));
const raw = new OBSWebSocket();
await raw.connect(cfg.obs.url, cfg.obs.password || undefined);
const P = (c, n) => raw.call('GetProfileParameter', { parameterCategory: c, parameterName: n }).then((r) => r.parameterValue);
const snap = async () => ({ video: await raw.call('GetVideoSettings'), mode: await P('Output', 'Mode'), scale: await P('Video', 'ScaleType'), enc: await P('SimpleOutput', 'StreamEncoder'), br: await P('SimpleOutput', 'VBitrate') });
const before = await snap();
console.log('antes:', before.video.outputWidth + 'x' + before.video.outputHeight, before.video.fpsNumerator / before.video.fpsDenominator + 'fps', '| modo', before.mode, '| escalado', before.scale, '| codificador', before.enc, '| bitrate', before.br);

const obs = new ObsController();
obs.configure({ ...cfg.obs, autoConnect: false });
await obs.connect();
try {
  const r = await obs.lightMode({ gpuVendor: process.argv[3] || 'amd', bitrate: 3500 });
  const after = await snap();
  console.log('después:', after.video.outputWidth + 'x' + after.video.outputHeight, after.video.fpsNumerator / after.video.fpsDenominator + 'fps', '| escalado', after.scale, '| codificador', after.enc, '| bitrate', after.br);
  console.log('mensajes:', [...r.done, ...r.todo].join(' / '));
} finally {
  const v = before.video;
  await raw.call('SetVideoSettings', { baseWidth: v.baseWidth, baseHeight: v.baseHeight, outputWidth: v.outputWidth, outputHeight: v.outputHeight, fpsNumerator: v.fpsNumerator, fpsDenominator: v.fpsDenominator });
  const set = (c, n, val) => (val == null ? null : raw.call('SetProfileParameter', { parameterCategory: c, parameterName: n, parameterValue: String(val) }));
  await set('Video', 'ScaleType', before.scale); await set('SimpleOutput', 'StreamEncoder', before.enc); await set('SimpleOutput', 'VBitrate', before.br);
  const back = await snap();
  console.log('restaurado:', back.video.outputWidth + 'x' + back.video.outputHeight, back.video.fpsNumerator / back.video.fpsDenominator + 'fps', '| escalado', back.scale, '| codificador', back.enc, '| bitrate', back.br);
  await obs.disconnect(); await raw.disconnect();
  process.exit(0);
}
