// Arma el instalador de Windows: node scripts/build-installer.js  →  dist/EKKO-Setup-<versión>.exe
// Con --publico sale en dist/publico y sin la llave de Google: YouTube se usa con la clave de transmisión. Cuando Google
// verifique EKKO, la llave puede ir también en el instalador público (nunca en el código).
// Necesita Inno Setup 6 (jrsoftware.org). Incluye Node, así el computador de la iglesia no necesita instalar nada más.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = process.argv.includes('--publico');
const DIST = path.join(ROOT, 'dist');
const OUT = PUBLIC ? path.join(DIST, 'publico') : DIST;
const APP = path.join(DIST, 'app');
const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const step = (m) => console.log('·', m);

const iscc = ['C:/Program Files (x86)/Inno Setup 6/ISCC.exe', 'C:/Program Files/Inno Setup 6/ISCC.exe'].find((p) => fs.existsSync(p));
if (!iscc) { console.error('Falta Inno Setup 6. Descárgalo de https://jrsoftware.org/isdl.php'); process.exit(1); }
const csc = path.join(process.env.WINDIR || 'C:/Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe');

step('Ícono');
execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'make-ico.js')], { stdio: 'inherit' });

step('Copiando EKKO');
fs.rmSync(APP, { recursive: true, force: true });
fs.mkdirSync(APP, { recursive: true });
for (const f of ['server', 'public', 'node_modules', 'package.json', 'LEEME.md', 'PROYECCION.md', 'LICENSE']) {
  fs.cpSync(path.join(ROOT, f), path.join(APP, f), { recursive: true, filter: (src) => !/[\\/]\.cache[\\/]?/.test(src) });
}
if (PUBLIC) { step('Sin la llave de Google'); fs.rmSync(path.join(APP, 'server', 'google-oauth.json'), { force: true }); }
// solo el público se actualiza desde GitHub; la copia privada (con la llave de Google) se instala a mano
if (PUBLIC) fs.writeFileSync(path.join(APP, 'server', 'update.json'), JSON.stringify({ repo: 'alejandrorios0793-tech/ekko-app' }) + '\n');

step(`Node ${process.version} incluido`);
fs.mkdirSync(path.join(APP, 'runtime'), { recursive: true });
fs.copyFileSync(process.execPath, path.join(APP, 'runtime', 'node.exe'));

step('EKKO.exe');
execFileSync(csc, ['/nologo', '/target:winexe', '/optimize+', `/win32icon:${path.join(ROOT, 'public', 'icons', 'ekko.ico')}`, '/r:System.Windows.Forms.dll', `/out:${path.join(APP, 'EKKO.exe')}`, path.join(ROOT, 'installer', 'EKKO.cs')], { stdio: 'inherit' });

step('Instalador');
// Inno Setup lee el .iss en UTF-8 solo si tiene BOM (por las tildes de los mensajes)
const iss = path.join(ROOT, 'installer', 'ekko.iss');
const txt = fs.readFileSync(iss, 'utf8').replace(/^\uFEFF/, '');
fs.writeFileSync(iss, '\uFEFF' + txt);
fs.mkdirSync(OUT, { recursive: true });
execFileSync(iscc, ['/Q', `/O${OUT}`, `/DAppVersion=${version}`, `/DStageDir=${APP}`, iss], { stdio: 'inherit' });

const out = path.join(OUT, `EKKO-Setup-${version}.exe`);
console.log(`\nListo: ${out} (${(fs.statSync(out).size / 1048576).toFixed(0)} MB)`);
