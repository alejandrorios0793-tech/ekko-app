// Biblia integrada. Vienen incluidas la Reina-Valera 1909 y la Versión Biblia Libre (server/biblia), y cada iglesia puede
// subir las suyas. Las versiones en línea (bolls.life) solo siguen en las iglesias que ya las usaban; cada capítulo
// consultado queda guardado en data/bible para usarlo sin internet.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { DATA_DIR, getConfig } from './store.js';
import { BOOKS, CHAPTERS, findBook } from './bible-books.js';
import { importBible } from './bible-import.js';

const CACHE = path.join(DATA_DIR, 'bible');
fs.mkdirSync(CACHE, { recursive: true });
const ONLINE = { RV1960: 'Reina-Valera 1960', NTV: 'Nueva Traducción Viviente', LBLA: 'La Biblia de las Américas', PDT: 'Palabra de Dios para Todos', RV2004: 'Reina Valera Gómez 2004', BTX3: 'La Biblia Textual 3' };
const INCLUDED = { RV1909: 'Reina-Valera 1909', VBL: 'Versión Biblia Libre' };

// ---------------------------------------------------------------- Biblias que sube la iglesia (data/biblias)
const OWN = path.join(DATA_DIR, 'biblias');
fs.mkdirSync(OWN, { recursive: true });
const own = new Map(); // sigla → { name, file, books, verses }
for (const f of fs.readdirSync(OWN).filter((x) => x.endsWith('.json'))) {
  try { const m = JSON.parse(fs.readFileSync(path.join(OWN, f), 'utf8')); if (fs.existsSync(path.join(OWN, m.file))) own.set(m.abbr, m); } catch {}
}
export const ownBibles = () => [...own.values()].map(({ abbr, name, books, verses }) => ({ abbr, name, books, verses }));
// Las versiones en línea tienen dueño y no van en el EKKO público: solo siguen en las iglesias que ya las usaban.
const online = () => (getConfig().system.onlineBibles ? Object.keys(ONLINE) : []);
export const versions = () => {
  const on = online().filter((v) => !own.has(v));
  return on.length ? [on[0], ...own.keys(), ...Object.keys(INCLUDED), ...on.slice(1)] : [...own.keys(), ...Object.keys(INCLUDED)];
};
export const versionNames = () => ({ ...ONLINE, ...INCLUDED, ...Object.fromEntries([...own.values()].map((m) => [m.abbr, m.name])) });
export const defaultVersion = () => { const v = getConfig().system.bibleVersion, all = versions(); return all.includes(v) ? v : all[0]; };
export const books = () => BOOKS.map(([name], i) => ({ i, name, chapters: CHAPTERS[i] }));

// textos completos que se leen de un archivo (incluidos o subidos); se dejan en memoria los dos últimos
const loaded = new Map();
function fullText(version) {
  if (loaded.has(version)) return loaded.get(version);
  const file = own.has(version) ? path.join(OWN, own.get(version).file) : path.join(path.dirname(fileURLToPath(import.meta.url)), 'biblia', version.toLowerCase() + '.json.gz');
  const t = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)));
  if (loaded.size > 1) loaded.delete(loaded.keys().next().value);
  loaded.set(version, t);
  return t;
}

export async function addBible(file, originalName, { name, abbr }) {
  const id = String(abbr || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  if (!id) throw new Error('Escribe una sigla corta, por ejemplo: RV60.');
  if (versions().includes(id)) throw new Error(`Ya hay una Biblia con la sigla ${id}. Escribe otra.`);
  const r = await importBible(file, originalName);
  const meta = { abbr: id, name: String(name || '').trim().slice(0, 80) || r.title || id, file: id + '.gz', books: r.books, verses: r.verses, at: Date.now() };
  fs.writeFileSync(path.join(OWN, meta.file), r.gz);
  fs.writeFileSync(path.join(OWN, id + '.json'), JSON.stringify(meta, null, 2));
  loaded.delete(id); own.set(id, meta); offlineMemo.at = 0;
  return { ...meta, part: r.books === 66 ? 'completa' : !r.hasOld ? 'Nuevo Testamento' : 'incompleta' };
}
export function removeBible(abbr) {
  const m = own.get(abbr); if (!m) throw new Error('Esa Biblia no se puede quitar.');
  for (const f of [m.file, abbr + '.json']) fs.rmSync(path.join(OWN, f), { force: true });
  own.delete(abbr); loaded.delete(abbr); offlineMemo.at = 0;
}

export async function getChapter(b, chapter, version = defaultVersion()) {
  if (!versions().includes(version)) throw new Error('Esa versión de la Biblia no está en este EKKO. Elige otra.');
  if (!(b >= 0 && b < 66) || !(chapter >= 1 && chapter <= CHAPTERS[b])) throw new Error('Capítulo no encontrado');
  if (own.has(version) || INCLUDED[version]) {
    const list = fullText(version)[`${b + 1}-${chapter}`];
    if (!list) throw new Error(`${versionNames()[version]} no trae ${BOOKS[b][0]} ${chapter}. Prueba con otra versión.`);
    return list.map((text, i) => ({ verse: i + 1, text })).filter((v) => v.text);
  }
  const file = path.join(CACHE, `${version}-${b + 1}-${chapter}.json`);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  let res;
  try { res = await fetch(`https://bolls.life/get-text/${version}/${b + 1}/${chapter}/`, { signal: AbortSignal.timeout(10000) }); }
  catch { throw new Error('Sin internet. Conéctate para buscar este pasaje (los ya usados funcionan sin internet).'); }
  if (!res.ok) throw new Error('La Biblia en línea no respondió. Intenta de nuevo en un momento.');
  const raw = await res.json();
  if (!Array.isArray(raw) || !raw.length) throw new Error('Capítulo no encontrado');
  const verses = raw.map((v) => ({ verse: v.verse, text: clean(v.text) }));
  fs.writeFileSync(file, JSON.stringify(verses));
  return verses;
}

export async function chapter(b, ch, version) {
  return { book: BOOKS[b][0], chapter: ch, version, verses: await getChapter(b, ch, version) };
}

const clean = (t) => t.replace(/<br\s*\/?>/gi, ' ').replace(/<sup>.*?<\/sup>/gi, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

// "Juan 3:16-18", "Sal 23", "1 Co 13:4,7"
export async function lookup(ref, version = defaultVersion()) {
  const m = String(ref).trim().match(/^(.+?)\s*(\d+)(?:\s*[:.]\s*([\d\s,\-–]+))?$/);
  if (!m) throw new Error('Escribe la cita así: Juan 3:16 o Salmos 23:1-3');
  const b = findBook(m[1]);
  if (b < 0) throw new Error(`No encontré el libro "${m[1]}". Escríbelo completo, por ejemplo: Romanos 8:28`);
  const chapter = Number(m[2]);
  const verses = await getChapter(b, chapter, version);
  let wanted = null;
  if (m[3]) {
    wanted = new Set();
    for (const part of m[3].split(',')) {
      const [a, z] = part.split(/[-–]/).map((x) => Number(x.trim()));
      if (!a) continue;
      for (let v = a; v <= (z || a); v++) wanted.add(v);
    }
  }
  const sel = verses.filter((v) => !wanted || wanted.has(v.verse));
  if (!sel.length) throw new Error('Ese versículo no existe en ese capítulo. Revisa el número.');
  const refText = `${BOOKS[b][0]} ${chapter}${m[3] ? ':' + m[3].replace(/\s+/g, '') : ''}`;
  // parts: cada versículo por separado, para pasarlos uno a uno mientras el pastor lee
  return { ref: refText, base: `${BOOKS[b][0]} ${chapter}`, version, text: sel.map((v) => v.text).join(' '), parts: sel.map((v) => ({ n: v.verse, text: v.text })) };
}

// ---------------------------------------------------------------- Biblia completa sin internet (opcional)
// Descarga una versión entera de una vez (un solo archivo de bolls.life) y la guarda capítulo por capítulo en data/bible.
export const offline = { busy: null, pct: 0, error: null };
// se recuenta como mucho cada 30 s (el estado se envía seguido)
let offlineMemo = { at: 0, list: [] };
export function offlineVersions() {
  if (!offline.busy && Date.now() - offlineMemo.at < 30000) return offlineMemo.list;
  let files = [];
  try { files = fs.readdirSync(CACHE); } catch {}
  offlineMemo = { at: Date.now(), list: versions().filter((v) => INCLUDED[v] || own.has(v) || files.filter((f) => f.startsWith(v + '-')).length >= 1189) };
  return offlineMemo.list;
}
export async function downloadVersion(version, onChange = () => {}) {
  if (!online().includes(version)) throw new Error('Versión no disponible');
  if (offline.busy) throw new Error(`Ya se está descargando la ${offline.busy}. Espera a que termine.`);
  Object.assign(offline, { busy: version, pct: 1, error: null }); onChange();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ekko-biblia-'));
  try {
    let res;
    try { res = await fetch(`https://bolls.life/static/translations/${version}.zip`, { signal: AbortSignal.timeout(180000) }); }
    catch { throw new Error('Sin internet. Conéctate para descargar la Biblia.'); }
    if (!res.ok) throw new Error('La Biblia en línea no respondió. Intenta más tarde.');
    fs.writeFileSync(path.join(tmp, 'b.zip'), Buffer.from(await res.arrayBuffer()));
    offline.pct = 40; onChange();
    await new Promise((ok, fail) => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `Expand-Archive -Force -Path '${path.join(tmp, 'b.zip')}' -DestinationPath '${path.join(tmp, 'x')}'`], { windowsHide: true, timeout: 120000 }, (e) => (e ? fail(new Error('No se pudo abrir el archivo de la Biblia.')) : ok())));
    const jf = fs.readdirSync(path.join(tmp, 'x')).find((f) => f.endsWith('.json'));
    const all = JSON.parse(fs.readFileSync(path.join(tmp, 'x', jf), 'utf8'));
    offline.pct = 70; onChange();
    const byChapter = new Map();
    for (const v of all) {
      const k = `${v.book}-${v.chapter}`;
      if (!byChapter.has(k)) byChapter.set(k, []);
      byChapter.get(k).push({ verse: v.verse, text: clean(String(v.text || '')) });
    }
    for (const [k, verses] of byChapter) {
      verses.sort((a, b) => a.verse - b.verse);
      fs.writeFileSync(path.join(CACHE, `${version}-${k}.json`), JSON.stringify(verses));
    }
    if (byChapter.size < 1189) throw new Error(`La ${version} vino incompleta (${byChapter.size} de 1189 capítulos).`);
    offline.pct = 100;
  } catch (e) {
    offline.error = e.message;
    throw e;
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
    offline.busy = null; offlineMemo.at = 0; onChange();
  }
}
