// EKKO · Perfiles de evento (Culto dominical, Ayuno, Estudio bíblico…)
// Un perfil guarda el ESTILO del evento, no el contenido de cada día:
//   transmisión: diseño, fondo de intro/cierre, intro y cierre (con música), orden del culto, automatizaciones, videos del evento
//   proyección: plantillas y fondo base
// No guarda: prédica, predicador, versículos, avisos, cámaras, audio, plataformas ni claves.
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR, getConfig, setSection, uid } from './store.js';
import { projectionData, saveProjection } from './projection.js';

const FILE = path.join(DATA_DIR, 'event-profiles.json');
export const PROFILE_SECTIONS = ['design', 'screen', 'intro', 'outro', 'sequence', 'automations', 'moments', 'broadcast'];

let db;
try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { db = { active: null, profiles: [] }; }
const persist = () => { fs.writeFileSync(FILE + '.tmp', JSON.stringify(db, null, 2)); fs.renameSync(FILE + '.tmp', FILE); };

const snapshot = () => {
  const c = getConfig(), pd = projectionData();
  const out = {};
  for (const k of PROFILE_SECTIONS) out[k] = JSON.parse(JSON.stringify(c[k]));
  out.projection = { templates: JSON.parse(JSON.stringify(pd.templates)), base: JSON.parse(JSON.stringify(pd.settings.base)) };
  return out;
};

export const profilesState = () => ({
  active: db.active,
  list: db.profiles.map((p) => ({ id: p.id, name: p.name, draft: !!p.draft, savedAt: p.savedAt, steps: p.data.sequence?.steps?.length || 0, style: p.data.design?.style })),
});

export function profileCommands({ changed }) {
  return {
    // guardar: si se da un id actualiza ese perfil; si no, crea uno nuevo
    'profile.save': ({ id, name, draft }) => {
      const clean = String(name || '').trim();
      let p = id && db.profiles.find((x) => x.id === id);
      if (!p) {
        if (!clean) throw new Error('Escribe el nombre del perfil, por ejemplo “Culto dominical”.');
        p = { id: uid(), name: clean };
        db.profiles.push(p);
      } else if (clean) p.name = clean;
      p.draft = !!draft;
      p.savedAt = Date.now();
      p.data = snapshot();
      if (!p.draft) db.active = p.id;
      persist(); changed();
      return p.id;
    },
    // usar un perfil: cambia el estilo de la transmisión y del proyector (no toca la prédica ni los versículos)
    'profile.apply': ({ id }) => {
      const p = db.profiles.find((x) => x.id === id);
      if (!p) throw new Error('Ese perfil ya no existe.');
      for (const k of PROFILE_SECTIONS) if (p.data[k] !== undefined) setSection(k, JSON.parse(JSON.stringify(p.data[k])));
      if (p.data.projection) {
        const pd = projectionData();
        if (p.data.projection.templates) pd.templates = JSON.parse(JSON.stringify(p.data.projection.templates));
        if (p.data.projection.base) pd.settings.base = JSON.parse(JSON.stringify(p.data.projection.base));
        saveProjection();
      }
      db.active = p.id;
      persist(); changed(true);
      return p.name;
    },
    'profile.rename': ({ id, name }) => {
      const p = db.profiles.find((x) => x.id === id);
      if (!p) throw new Error('Ese perfil ya no existe.');
      if (!String(name || '').trim()) throw new Error('Escribe un nombre.');
      p.name = String(name).trim(); persist(); changed();
    },
    'profile.publish': ({ id }) => { const p = db.profiles.find((x) => x.id === id); if (p) { p.draft = false; persist(); changed(); } },
    'profile.duplicate': ({ id }) => {
      const p = db.profiles.find((x) => x.id === id);
      if (!p) throw new Error('Ese perfil ya no existe.');
      const n = { ...JSON.parse(JSON.stringify(p)), id: uid(), name: p.name + ' (copia)', draft: true, savedAt: Date.now() };
      db.profiles.push(n); persist(); changed();
      return n.id;
    },
    'profile.delete': ({ id }) => {
      db.profiles = db.profiles.filter((x) => x.id !== id);
      if (db.active === id) db.active = null;
      persist(); changed();
    },
  };
}
