// EKKO — foto de una página de EKKO (miniatura de YouTube, historia de WhatsApp) con el Edge o Chrome del computador.
// Abre el navegador sin ventana, lo maneja por su puerto de control, espera a que el diseño avise que está listo
// (body[data-ready]) y guarda la foto. No depende de que el navegador escriba el archivo él mismo.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';

const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
].filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// navegadores sin ventana que quedaron de fotos anteriores (solo los de EKKO): si siguen vivos tienen tomada la carpeta
// y el navegador nuevo les pasa el trabajo y se cierra
function killLeftovers(baseDir) {
  const needle = baseDir.replace(/'/g, "''");
  return new Promise((ok) => execFile('powershell.exe', ['-NoProfile', '-Command',
    `Get-CimInstance Win32_Process -Filter "Name='msedge.exe' OR Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*${needle}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`],
    { windowsHide: true, timeout: 20000 }, () => ok()));
}

export async function snapshot(url, width, height, baseDir) {
  const found = BROWSERS.filter((p) => fs.existsSync(p));
  if (!found.length) throw new Error('Para la miniatura se necesita Microsoft Edge o Chrome.');
  await killLeftovers(baseDir);
  let lastErr;
  for (const exe of found) {
    try { return await shootWith(exe, url, width, height, baseDir); } catch (e) { lastErr = e; }
  }
  throw lastErr;
}

async function shootWith(exe, url, width, height, baseDir) {
  // cada foto con su propia carpeta nueva (se borra al terminar)
  const profileDir = path.join(baseDir, 'p' + Date.now());
  fs.mkdirSync(profileDir, { recursive: true });
  const portFile = path.join(profileDir, 'DevToolsActivePort');
  fs.rmSync(portFile, { force: true });
  const br = spawn(exe, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--mute-audio',
    '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profileDir}`, `--window-size=${width},${height}`, 'about:blank'], { windowsHide: true });
  let log = '';
  br.stderr.on('data', (d) => { log = (log + d).slice(-1500); });
  br.on('error', (e) => { log += ' ' + e.message; });
  let ws = null;
  try {
    // el navegador anota en su carpeta el puerto de control cuando ya arrancó
    let port = '';
    for (let i = 0; i < 150 && !port; i++) {
      await sleep(200);
      try { port = fs.readFileSync(portFile, 'utf8').split(/\r?\n/)[0].trim(); } catch {}
      if (br.exitCode !== null) break;
    }
    if (!port) throw new Error(`el navegador no arrancó (${path.basename(exe)}${br.exitCode !== null ? `, se cerró con código ${br.exitCode}` : ''}${log ? ': ' + log.trim().split('\n').pop().slice(0, 160) : ''})`);
    const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const target = pages.find((p) => p.type === 'page');
    if (!target) throw new Error('el navegador no abrió la página');
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = () => bad(new Error('no se pudo hablar con el navegador')); });
    let n = 0; const wait = new Map();
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } };
    const send = (method, params = {}) => new Promise((ok, bad) => {
      const id = ++n; wait.set(id, (m) => (m.error ? bad(new Error(m.error.message)) : ok(m.result)));
      ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => { if (wait.delete(id)) bad(new Error('el navegador no respondió')); }, 30000);
    });
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await send('Page.enable');
    await send('Page.navigate', { url });
    // se espera a que el diseño termine (letras, foto, logo); hasta 40 s en computadores lentos
    for (let i = 0; i < 160; i++) {
      await sleep(250);
      const r = await send('Runtime.evaluate', { expression: "document.body && document.body.dataset.ready === '1'", returnByValue: true }).catch(() => null);
      if (r?.result?.value) break;
    }
    await sleep(300);
    const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width, height, scale: 1 } });
    return Buffer.from(shot.data, 'base64');
  } finally {
    try { ws?.close(); } catch {}
    try { br.kill(); } catch {}
    await killLeftovers(profileDir);
    setTimeout(() => { try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {} }, 1500);
  }
}
