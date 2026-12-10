// EKKO — Wi-Fi propio del computador (segunda opción para conectar el celular cuando la red de la iglesia no ayuda).
// Usa la "Zona con cobertura inalámbrica móvil" de Windows: el computador crea su Wi-Fi aunque esté por cable
// y le comparte internet al celular. Necesita que el computador tenga tarjeta Wi-Fi.
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'hotspot.ps1');
export const HOTSPOT_IP = '192.168.137.1'; // dirección del computador dentro de su propio Wi-Fi (la de Windows)

function run(args) {
  return new Promise((resolve) => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', SCRIPT, ...args], { windowsHide: true, timeout: 45000 }, (err, out) => {
      try { resolve(JSON.parse(String(out).trim().split('\n').pop())); } catch { resolve({ ok: false, error: err?.message || 'sin respuesta' }); }
    });
  });
}
function friendly(e = '') {
  if (e.includes('SIN_WIFI')) return 'Este computador no tiene tarjeta Wi-Fi (o está apagada), así que no puede crear su propio Wi-Fi. Con un adaptador Wi-Fi USB sí se puede.';
  if (e.includes('SIN_INTERNET')) return 'El computador no tiene internet en este momento. Conéctalo y vuelve a intentarlo.';
  if (e.includes('NO_INICIA')) return 'Windows no pudo encender el Wi-Fi propio. Revisa que el Wi-Fi del computador esté encendido.';
  return 'No se pudo usar el Wi-Fi propio del computador: ' + e;
}
export const hotspot = { available: null, on: false, ssid: '', pass: '', clients: 0, error: null };
async function apply(r) {
  if (r.ok) Object.assign(hotspot, { available: true, on: !!r.on, ssid: r.ssid || '', pass: r.pass || '', clients: r.clients || 0, error: null });
  else Object.assign(hotspot, { available: !String(r.error).includes('SIN_WIFI'), on: false, error: friendly(r.error) });
  return hotspot;
}
export async function hotspotStatus() { return apply(await run(['-Action', 'status'])); }
export async function hotspotOn(ssid, pass) {
  const r = await run(['-Action', 'on', '-Ssid', ssid, '-Pass', pass]);
  await apply(r);
  if (!r.ok) throw new Error(hotspot.error);
  return hotspot;
}
export async function hotspotOff() { return apply(await run(['-Action', 'off'])); }
