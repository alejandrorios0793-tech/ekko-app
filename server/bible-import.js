// EKKO — lee una Biblia desde un archivo que sube la iglesia y la deja en el formato de EKKO.
// Entiende: SQLite (MyBible, MySword, e-Sword), XML (Zefania, OpenSong, OSIS, USFX), USFM, JSON, CSV/TSV y texto
// ("Juan 3:16 Porque de tal manera…"), sueltos o dentro de un .zip.
// Corre en un hilo aparte (Worker) para que leer un archivo grande no congele la transmisión.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { findBook } from './bible-books.js';

// ---------------------------------------------------------------- reconocer el libro (en español, inglés o por código)
const CODES = [
  'GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV',
  'GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SOL ISA JER LAM EZE DAN HOS JOE AMO OBA JON MIC NAH HAB ZEP HAG ZEC MAL MAT MAR LUK JOH ACT ROM 1CO 2CO GAL EPH PHI COL 1TH 2TH 1TI 2TI TIT PHM HEB JAM 1PE 2PE 1JO 2JO 3JO JUD REV',
  'Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev',
  'Genesis Exodus Leviticus Numbers Deuteronomy Joshua Judges Ruth 1Samuel 2Samuel 1Kings 2Kings 1Chronicles 2Chronicles Ezra Nehemiah Esther Job Psalms Proverbs Ecclesiastes SongofSolomon Isaiah Jeremiah Lamentations Ezekiel Daniel Hosea Joel Amos Obadiah Jonah Micah Nahum Habakkuk Zephaniah Haggai Zechariah Malachi Matthew Mark Luke John Acts Romans 1Corinthians 2Corinthians Galatians Ephesians Philippians Colossians 1Thessalonians 2Thessalonians 1Timothy 2Timothy Titus Philemon Hebrews James 1Peter 2Peter 1John 2John 3John Jude Revelation',
].map((l) => l.toLowerCase().split(' '));
const plain = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const memo = new Map();
export function bookIndex(name) {
  const key = String(name ?? '').trim();
  if (!key || /^\d+$/.test(key)) return -1;
  if (memo.has(key)) return memo.get(key);
  const n = plain(key).replace(/^(san|santo|s)(?=mateo|marcos|lucas|juan)/, '').replace(/^songofsongs$/, 'songofsolomon').replace(/^psalm$/, 'psalms');
  let i = -1;
  for (const list of CODES) if ((i = list.indexOf(n)) >= 0) break;
  if (i < 0) i = findBook(n);
  // nombres largos: "Hechos de los Apóstoles", "Cantar de los Cantares", "Epístola a los Romanos"
  if (i < 0) { const m = n.match(/^(\d?)(?:a|ra|da)?(?:epistola|carta|libro|evangelio)?(?:de|del|a|alos|segun|delos)?(?:san)?(hechos|cantar|romanos|corintios|galatas|efesios|filipenses|colosenses|tesalonicenses|timoteo|tito|filemon|hebreos|santiago|pedro|juan|judas|mateo|marcos|lucas|apocalipsis|lamentaciones|reyes|samuel|cronicas)/); if (m) i = findBook(m[1] + m[2]); }
  memo.set(key, i);
  return i;
}
// MyBible numera los libros de 10 en 10 y deja huecos para los deuterocanónicos
const MYBIBLE = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 190, 220, 230, 240, 250, 260, 290, 300, 310, 330, 340, 350, 360, 370, 380, 390, 400, 410, 420, 430, 440, 450, 460, 470, 480, 490, 500, 510, 520, 530, 540, 550, 560, 570, 580, 590, 600, 610, 620, 630, 640, 650, 660, 670, 680, 690, 700, 710, 720, 730];

// ---------------------------------------------------------------- limpiar el texto de cada versículo
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', mdash: '—', ndash: '–', iexcl: '¡', iquest: '¿', hellip: '…', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ' };
const chr = (n) => { try { return String.fromCodePoint(n); } catch { return ''; } };
const entities = (t) => t.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) => (h ? chr(parseInt(h, 16)) : d ? chr(+d) : ENT[n] ?? m));
export function cleanVerse(t) {
  let s = String(t ?? '');
  if (/\\(par|cf\d|f\d|i0?|b0?|u\d+|'[0-9a-f]{2})/.test(s)) { // RTF de e-Sword
    s = s.replace(/\\'([0-9a-f]{2})/gi, (m, h) => Buffer.from(h, 'hex').toString('latin1')).replace(/\\u(-?\d+)\s?\??/g, (m, n) => chr((+n + 65536) % 65536)).replace(/\\(par|line)\b ?/g, ' ').replace(/\\[a-z]+-?\d* ?/gi, '').replace(/[{}]/g, '');
  }
  s = s.replace(/<RF[^>]*>[\s\S]*?<Rf>/g, '').replace(/<TS\d?>[\s\S]*?<Ts>/g, '') // notas y títulos de MySword
    .replace(/<(S|f|n|h|m|note|sup|title)\b[^>]*>[\s\S]*?<\/\1>/g, '') // números de Strong, notas y títulos
    .replace(/<(?:br|pb|t|p|CM|CI|CL)\b[^>]*>/gi, ' ').replace(/<[^>]*>/g, '');
  return entities(s).replace(/[¶\u0000-\u001f\u00a0]/g, ' ').replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
}

// ---------------------------------------------------------------- acumulador: libros en el orden en que aparecen
function collector() {
  const books = new Map(); let title = '';
  return {
    title: (t) => { if (!title && t) title = cleanVerse(t).slice(0, 80); },
    // idx: posición 0–65 si ya se sabe; name: como venga en el archivo
    add(name, c, v, text, idx = null) {
      c = parseInt(c, 10); v = parseInt(v, 10);
      if (!(c > 0 && c <= 150) || !(v > 0 && v <= 200)) return;
      const key = String(name).trim();
      if (!books.has(key)) books.set(key, { name: key, idx, ch: new Map() });
      const b = books.get(key); if (!b.ch.has(c)) b.ch.set(c, []);
      const t = cleanVerse(text); if (!t) return;
      const cur = b.ch.get(c); cur[v - 1] = cur[v - 1] ? cur[v - 1] + ' ' + t : t;
    },
    done() {
      const list = [...books.values()].filter((b) => [...b.ch.values()].some((x) => x.length));
      for (const b of list) if (b.idx === null) b.idx = bookIndex(b.name);
      const unknown = list.filter((b) => b.idx < 0);
      if (unknown.length) {
        // nombres en otro idioma o solo números: sirve el orden si es una Biblia de 66 libros o un Nuevo Testamento de 27
        const nums = list.every((b) => /^\d+$/.test(b.name));
        if (nums && list.every((b) => +b.name >= 1 && +b.name <= 66)) list.forEach((b) => { b.idx = +b.name - 1; });
        else if (unknown.length > list.length / 3 && (list.length === 66 || list.length === 27)) list.forEach((b, i) => { b.idx = list.length === 27 ? 39 + i : i; });
      }
      const chapters = {}; let verses = 0; const used = new Set();
      for (const b of list) {
        if (b.idx < 0 || b.idx > 65 || used.has(b.idx)) continue; // deuterocanónicos: EKKO usa los 66 libros
        used.add(b.idx);
        for (const [c, vs] of b.ch) { const arr = Array.from(vs, (x) => x || ''); if (arr.length) { chapters[`${b.idx + 1}-${c}`] = arr; verses += arr.filter(Boolean).length; } }
      }
      return { title, chapters, books: used.size, verses, hasOld: [...used].some((i) => i < 39), hasNew: [...used].some((i) => i >= 39) };
    },
  };
}

// ---------------------------------------------------------------- formatos
function fromXml(src) {
  const out = collector();
  const t = src.match(/<(?:title|biblename)[^>]*>([^<]{3,80})</i) || src.match(/<xmlbible[^>]*\bbiblename="([^"]+)"/i) || src.match(/<bible[^>]*\b(?:translation|name|n)="([^"]+)"/i);
  out.title(t?.[1]);
  const SKIP = new Set(['note', 'f', 'x', 'fe', 'ef', 'title', 'caption', 'prolog', 'remark', 'rf', 'heading', 'h', 'toc', 'header', 'information']);
  const BOOK = new Set(['biblebook', 'book', 'b']), CHAP = new Set(['chapter', 'c']), VERSE = new Set(['vers', 'verse', 'v']);
  let book = null, chap = 0, verse = 0, vtag = '', buf = '', skip = 0, nb = 0;
  const flush = () => { if (verse && book !== null) out.add(book, chap, verse, buf); verse = 0; buf = ''; vtag = ''; };
  const re = /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([\w:.-]+)((?:[^<>"']|"[^"]*"|'[^']*')*)>|([^<]+)/g;
  for (let m; (m = re.exec(src));) {
    const text = m[1] ?? m[5];
    if (text !== undefined) { if (verse && !skip) buf += text; continue; }
    if (!m[3]) continue;
    const close = m[2] === '/', tag = m[3].toLowerCase().replace(/^.*:/, ''), self = /\/\s*$/.test(m[4]);
    const at = {}; for (const a of m[4].matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) at[a[1].toLowerCase()] = entities(a[2] ?? a[3]);
    if (SKIP.has(tag)) { if (!self) skip = Math.max(0, skip + (close ? -1 : 1)); continue; }
    if (skip) continue;
    if (close) { if (verse && tag === vtag) flush(); continue; }
    if (tag === 've' || at.eid) { flush(); continue; }
    const num = at.number ?? at.n ?? at.id;
    if ((BOOK.has(tag) && (at.bnumber || at.bname || at.bsname || at.name || num || at.code) && !(tag === 'b' && verse)) || (tag === 'div' && /book/i.test(at.type || ''))) {
      flush(); nb++; chap = 0;
      book = [at.bname, at.name, at.osisid, at.code, at.bsname, at.n, at.id].find((x) => x && bookIndex(x) >= 0) ?? at.bnumber ?? at.number ?? at.bname ?? at.name ?? at.n ?? at.id ?? String(nb);
    } else if (VERSE.has(tag)) {
      const osis = (at.osisid || at.sid || '').split(/\s+/)[0].split('.');
      flush();
      if (osis.length >= 3) { book = osis.at(-3); chap = parseInt(osis.at(-2), 10); verse = parseInt(osis.at(-1), 10); }
      else verse = parseInt(at.vnumber ?? num, 10) || 0;
      if (!self) vtag = tag;
    } else if (CHAP.has(tag) && !(tag === 'c' && !(at.n || at.id || at.number))) {
      flush();
      const v = at.cnumber ?? at.osisid ?? at.sid ?? num; if (v) chap = parseInt(String(v).split('.').pop(), 10) || chap;
    } else if (verse && ['br', 'p', 'lb', 'l', 'q'].includes(tag)) buf += ' ';
  }
  flush();
  return out.done();
}

function fromUsfm(files) {
  const out = collector();
  for (const raw of files) {
    const id = raw.match(/\\id\s+(\w{3})/)?.[1]; if (!id) continue;
    const s = raw.replace(/\\(f|x|fe|ef|rq)\s[\s\S]*?\\\1\*/g, '').replace(/\\(?:s|ms|mr|r|sr|mt|toc|h|rem|ide|sts|cl|cp|cd|d|sp|is|ip|iot|io|toca|imt|qa)\d*\b[^\n]*/g, '').replace(/\\\+?w\s+([^|\\]*)(?:\|[^\\]*)?\\\+?w\*/g, '$1');
    let c = 0;
    for (const m of s.matchAll(/\\c\s+(\d+)|\\v\s+(\d+)\S*\s+([\s\S]*?)(?=\\v\s|\\c\s|$)/g)) {
      if (m[1]) c = +m[1]; else out.add(id, c, m[2], m[3].replace(/\\\+?[a-z]+\d*\*/g, '').replace(/\\\+?[a-z]+\d*[ ]?/g, ''));
    }
  }
  return out.done();
}

function fromJson(src) {
  const out = collector(); let j = JSON.parse(src);
  const pick = (o, ks) => { for (const k of ks) if (o[k] !== undefined && o[k] !== null) return o[k]; };
  const B = ['book_name', 'bookName', 'book', 'libro', 'name', 'nombre', 'abbrev', 'abbreviation', 'book_id', 'bookId', 'b'], C = ['chapter', 'capitulo', 'chapter_id', 'c'], V = ['verse', 'versiculo', 'verse_id', 'number', 'v'], T = ['text', 'texto', 'scripture', 't', 'content'];
  if (!Array.isArray(j)) { out.title(pick(j.metadata || j, ['name', 'nombre', 'translation', 'title'])); j = j.books || j.libros || j.verses || j.versiculos || j.resultset?.row?.map((r) => ({ b: r.field[1], c: r.field[2], v: r.field[3], t: r.field[4] })) || j; }
  const verse = (bk, c, i, x) => (typeof x === 'string' ? out.add(bk, c, i + 1, x) : x && out.add(bk, c, pick(x, V) ?? i + 1, pick(x, T)));
  const list = (x) => (Array.isArray(x) ? x.map((y, i) => [i, y]) : Object.entries(x || {}).map(([k, y]) => [parseInt(k, 10) - 1, y]));
  if (Array.isArray(j)) {
    j.forEach((x, i) => {
      const chs = x?.chapters || x?.capitulos;
      if (!chs) { if (x && typeof x === 'object') { const b = pick(x, B); out.add(b, pick(x, C), pick(x, V), pick(x, T)); } return; }
      const name = B.map((k) => x[k]).find((n) => bookIndex(n) >= 0) ?? String(i + 1);
      for (const [ci, ch] of list(chs)) { const vs = Array.isArray(ch) ? ch : ch?.verses || ch?.versiculos || ch; const c = (!Array.isArray(ch) && pick(ch || {}, C)) || ci + 1; for (const [vi, v] of list(vs)) verse(name, c, vi, v); }
    });
  } else for (const [bk, chs] of Object.entries(j)) if (chs && typeof chs === 'object') for (const [ci, ch] of list(chs)) if (ch && typeof ch === 'object') for (const [vi, v] of list(ch)) verse(bk, ci + 1, vi, v);
  return out.done();
}

function csvRow(line, sep) {
  const r = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) { const ch = line[i]; if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"' && !cur) q = true; else if (ch === sep) { r.push(cur); cur = ''; } else cur += ch; }
  r.push(cur); return r.map((x) => x.trim());
}
function fromText(src) {
  const out = collector(), lines = src.split(/\r?\n/).filter((l) => l.trim());
  // tabla: libro, capítulo, versículo y texto en columnas
  const probe = lines.slice(1, 60);
  const sep = ['\t', '|', ';', ','].find((s) => probe.length && probe.filter((l) => { const r = csvRow(l, s); return r.some((x, i) => i + 3 < r.length + 0 && x && /^\d{1,3}$/.test(r[i + 1]) && /^\d{1,3}$/.test(r[i + 2])); }).length > probe.length * 0.7);
  if (sep) {
    // qué columna es el libro: la primera que va seguida de dos números y donde el texto de después es largo
    const rows = lines.map((l) => csvRow(l, sep)); let col = 0, best = -1;
    for (let k = 0; k < 6; k++) { const ok = rows.slice(1, 400).filter((r) => r[k] && /^\d{1,3}$/.test(r[k + 1] || '') && /^\d{1,3}$/.test(r[k + 2] || '') && (r[k + 3] || '').length > 8).length; if (ok > best) { best = ok; col = k; } }
    for (const r of rows) if (/^\d+$/.test(r[col + 1] || '')) out.add(r[col], r[col + 1], r[col + 2], r.slice(col + 3).join(sep === '\t' ? ' ' : sep));
    return out.done();
  }
  let last = null;
  for (const l of lines) {
    const m = l.match(/^[^\p{L}\d]{0,3}((?:[1-3]\s?)?[\p{L}][\p{L}\d. ]{0,40}?)[\s.]*(\d{1,3})\s*[:.,]\s*(\d{1,3})[\s.:)\-–\t]+(.+)$/u);
    if (m && bookIndex(m[1]) >= 0) { last = [m[1], m[2], m[3]]; out.add(...last, m[4]); } else if (last && !/^\W*$/.test(l) && l.length > 3 && !/^\s*(cap[ií]tulo|salmo)\s+\d+/i.test(l) && bookIndex(l) < 0) out.add(...last, l);
  }
  return out.done();
}

async function fromSqlite(file) {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const out = collector();
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type IN ('table','view')").all().map((t) => t.name);
    const cols = (t) => db.prepare(`PRAGMA table_info("${t.replace(/"/g, '""')}")`).all().map((c) => c.name);
    for (const t of tables) {
      const cs = cols(t), has = (...n) => n.map((x) => cs.find((c) => c.toLowerCase() === x)).find(Boolean);
      const b = has('book_number', 'book', 'book_id', 'bookid'), c = has('chapter', 'chapter_number'), v = has('verse', 'verse_number', 'versenum'), x = has('scripture', 'text', 'content', 'verse_text');
      if (!b || !c || !v || !x) continue;
      const q = (n) => `"${n}"`; const my = b.toLowerCase() === 'book_number' && db.prepare(`SELECT MAX(${q(b)}) m FROM ${q(t)}`).get().m > 66;
      for (const r of db.prepare(`SELECT ${q(b)} b, ${q(c)} c, ${q(v)} v, ${q(x)} x FROM ${q(t)} ORDER BY 1,2,3`).iterate()) {
        const text = r.x instanceof Uint8Array ? Buffer.from(r.x).toString('utf8') : r.x;
        if (my) { const i = MYBIBLE.indexOf(r.b); if (i >= 0) out.add('#' + r.b, r.c, r.v, text, i); } else out.add(r.b, r.c, r.v, text);
      }
      break;
    }
    try { if (tables.includes('info')) out.title(db.prepare("SELECT value FROM info WHERE name='description'").get()?.value); } catch {}
    try { const d = tables.find((t) => t.toLowerCase() === 'details'); if (d) { const r = db.prepare(`SELECT * FROM "${d}"`).get() || {}; out.title(r.Description || r.description || r.Title); } } catch {}
    return out.done();
  } finally { db.close(); }
}

const readText = (file) => {
  const b = fs.readFileSync(file);
  if (b[0] === 0xff && b[1] === 0xfe) return b.toString('utf16le').slice(1);
  if (b[0] === 0xfe && b[1] === 0xff) return Buffer.from(b.subarray(2)).swap16().toString('utf16le');
  const s = b.toString('utf8').replace(/^\uFEFF/, '');
  return (s.match(/\uFFFD/g) || []).length > 5 ? b.toString('latin1') : s; // archivos viejos de Windows
};
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.isFile() ? [path.join(d, e.name)] : []));

async function parse(file, name) {
  const head = Buffer.alloc(16); const fd = fs.openSync(file, 'r'); fs.readSync(fd, head, 0, 16, 0); fs.closeSync(fd);
  const ext = path.extname(name).toLowerCase();
  if (head.toString('latin1', 0, 4) === '%PDF' || ['.pdf', '.doc', '.docx', '.epub', '.mobi'].includes(ext)) throw new Error('EKKO no puede separar los versículos de un PDF, Word o EPUB. Busca la Biblia en formato MyBible, e-Sword, XML, texto o CSV.');
  if (['.xls', '.xlsx', '.ods'].includes(ext)) throw new Error('Abre el archivo en Excel, guárdalo como CSV (separado por comas) y súbelo otra vez.');
  if (head.toString('latin1', 0, 2) === 'PK') {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ekko-biblia-'));
    try {
      const zip = path.join(tmp, 'b.zip'), dir = path.join(tmp, 'x'); fs.copyFileSync(file, zip);
      fs.mkdirSync(dir);
      // tar viene con Windows 10 y 11, abre .zip y es mucho más rápido que Expand-Archive
      try { execFileSync(path.join(process.env.SystemRoot || 'C:/Windows', 'System32', 'tar.exe'), ['-xf', zip, '-C', dir], { windowsHide: true, timeout: 90000, stdio: 'ignore' }); } catch { throw new Error('No se pudo abrir el archivo .zip. Puede estar dañado.'); }
      const all = walk(dir);
      const usfm = all.filter((f) => /\.(usfm|sfm)$/i.test(f)); if (usfm.length) return fromUsfm(usfm.map(readText));
      // el archivo más grande de los que se entienden (los comentarios y diccionarios suelen venir aparte)
      const ok = all.filter((f) => /\.(sqlite3?|db|mybible|bblx|bbli|bbl|xml|json|csv|tsv|txt)$/i.test(f) && !/(commentar|dictionar|crossref|_about)/i.test(f)).sort((a, b) => fs.statSync(b).size - fs.statSync(a).size);
      let err; for (const f of ok.slice(0, 4)) { try { const r = await parse(f, path.basename(f)); if (r.verses >= 20) return r; } catch (e) { err = e; } }
      throw err || new Error('Dentro del .zip no encontré una Biblia que EKKO pueda leer.');
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  if (head.toString('latin1', 0, 15) === 'SQLite format 3') return fromSqlite(file);
  const src = readText(file), start = src.slice(0, 3000).trimStart();
  if (/^\\id\s/m.test(start)) return fromUsfm(src.split(/(?=^\\id\s)/m));
  if (start[0] === '<') return fromXml(src);
  if (start[0] === '{' || start[0] === '[') { try { return fromJson(src); } catch { /* puede ser texto que empieza con corchete */ } }
  return fromText(src);
}

// ---------------------------------------------------------------- hilo aparte
export function importBible(file, name) {
  return new Promise((ok, bad) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { ekkoBible: true, file, name }, resourceLimits: { maxOldGenerationSizeMb: 1500 } });
    const t = setTimeout(() => { w.terminate(); bad(new Error('El archivo tardó demasiado en leerse. Prueba con otro formato.')); }, 120000);
    const end = (f, v) => { clearTimeout(t); f(v); };
    w.once('message', (m) => (m.error ? end(bad, new Error(m.error)) : end(ok, m.result)));
    w.once('error', () => end(bad, new Error('No se pudo leer el archivo. Prueba con otro formato.')));
    w.once('exit', () => end(bad, new Error('No se pudo leer el archivo. Prueba con otro formato.')));
  });
}
if (!isMainThread && workerData?.ekkoBible) {
  parse(workerData.file, workerData.name).then((r) => {
    if (r.verses < 20) throw new Error('No reconocí versículos en ese archivo. Sirven las Biblias de MyBible, MySword, e-Sword, XML, USFM, JSON, CSV o texto con líneas como “Juan 3:16 Porque…”.');
    const { chapters, ...info } = r;
    parentPort.postMessage({ result: { ...info, gz: zlib.gzipSync(JSON.stringify(chapters)) } }); // ya comprimida, lista para guardar
  }).catch((e) => parentPort.postMessage({ error: /[áéíóúñ“]|archivo/i.test(e.message) ? e.message : 'No se pudo leer el archivo. Puede estar dañado o protegido.' }));
}
