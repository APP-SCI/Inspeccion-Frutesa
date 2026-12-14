'use strict';
{
/* =========================================================
   Inspección de finca bananera – PWA 100 % local
   - Datos cifrados (AES-GCM 256, llave no exportable generada en el dispositivo)
   - Sin peticiones de red: todo vive en IndexedDB del dispositivo
   ========================================================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(16).padStart(2, '0')).join('');
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = parseD(s) || new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const fmtD = s => { const d = parseD(s); return d ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` : '—'; };
const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 86400000);
function isoWeek(s) { const d = parseD(s) || new Date(); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return { w: Math.ceil(((t - y0) / 86400000 + 1) / 7), y: t.getUTCFullYear() }; }
const TE = new TextEncoder(), TD = new TextDecoder();

/* ---------------- Catálogo de la inspección ---------------- */
const CAT = [
  { id: 'lab', n: 'Labores culturales', items: [['deshije', 'Deshije (hijos de agua y estorbo)'], ['deshoje', 'Deshoje y cirugía de hojas'], ['desmache', 'Desmache / limpieza de pseudotallo'], ['resiembra', 'Resiembra y planta lenta'], ['poblacion', 'Población y espacios vacíos'], ['aporque', 'Aporque / plantas embalconadas']] },
  { id: 'fru', n: 'Protección de fruta', items: [['embolse', 'Embolse oportuno'], ['amarre', 'Amarre / apuntalamiento'], ['encinte', 'Encinte por semana (color de cinta)'], ['desflore', 'Desflore / deschive'], ['protector', 'Protectores de racimo (daipas, corbatas)'], ['desmane', 'Desmane / falsa mano']] },
  { id: 'san', n: 'Sanidad vegetal', items: [['sigatoka', 'Sigatoka negra (hojas funcionales)'], ['realce', 'Realce / despunte foliar'], ['moko', 'Moko / Fusarium R4T (cuarentena y desinfección)'], ['plagas', 'Picudo, trips y cochinilla'], ['nematodos', 'Nematodos / volcamiento'], ['erradica', 'Erradicación de plantas enfermas']] },
  { id: 'mal', n: 'Malezas y nutrición', items: [['malezas', 'Control de malezas'], ['herbicida', 'Aplicación de herbicida (sin quemas)'], ['fertil', 'Fertilización según programa'], ['cobertura', 'Coberturas y materia orgánica']] },
  { id: 'agu', n: 'Riego y drenaje', items: [['canales', 'Canales primarios y secundarios limpios'], ['encharca', 'Encharcamientos'], ['riego', 'Sistema de riego operando'], ['plcanal', 'Plantas dentro de canales']] },
  { id: 'cos', n: 'Cosecha', items: [['edad', 'Edad y calibre de corte'], ['brujas', 'Plantas brujas / sin cosechar'], ['cable', 'Cable vía y antenas'], ['transp', 'Transporte de racimo (cunas, sin golpes)'], ['merma', 'Merma y fruta rechazada en campo']] },
  { id: 'emp', n: 'Empacadora y poscosecha', items: [['selec', 'Selección y calidad de gajos'], ['lavado', 'Tanques de lavado y látex'], ['trat', 'Tratamiento poscosecha (dosis)'], ['empaque', 'Empaque, sellos y paletizado'], ['higiene', 'Higiene e inocuidad (BPA)']] },
  { id: 'sst', n: 'SST, ambiente e infraestructura', items: [['epp', 'EPP del personal'], ['quimicos', 'Almacén y manejo de agroquímicos'], ['residuos', 'Residuos y plásticos'], ['vias', 'Vías, puentes y señalización']] },
];
const ITEM = {}; CAT.forEach(c => c.items.forEach(([id, n]) => { ITEM[id] = { id, n, cat: c.id }; }));
const CATN = Object.fromEntries(CAT.map(c => [c.id, c.n]));
const SUGG = { lab: 'Retroalimentar al parcelero y hacer vuelta de repaso en el lote.', fru: 'Programar vuelta adicional de embolse y amarre; seguimiento diario del supervisor.', san: 'Realizar realce profundo y seguimiento semanal de la evolución del hongo.', mal: 'Retroalimentar a los operarios de aplicación y calibrar equipos.', agu: 'Programar limpieza de canales y retiro de plantas dentro del canal.', cos: 'Informar al supervisor de cosecha, corregir de inmediato y llamar a descargos si aplica.', emp: 'Ajustar el proceso en empacadora y verificar con el jefe de empaque.', sst: 'Dotar o corregir de inmediato y registrar la charla de seguridad.' };
const ESTADOS = { abierto: 'Abierto', proceso: 'En proceso', cerrado: 'Cerrado' };
const SEV = { alta: 'Alta', media: 'Media', baja: 'Baja' };

/* ---------------- Iconos (SVG en línea) ---------------- */
const P = {
  home: 'M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  plus: 'M12 5v14M5 12h14',
  flag: 'M5 21V4m0 0h11l-2 4 2 4H5',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.4-3a7.5 7.5 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.6 7.6 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.5 7.5 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.6 7.6 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z',
  lock: 'M6 11V8a6 6 0 0 1 12 0v3M5 11h14v10H5z',
  check: 'M4 12.5 9.5 18 20 6.5',
  x: 'M6 6l12 12M18 6 6 18',
  na: 'M5 12h14',
  chev: 'm6 9 6 6 6-6',
  back: 'M15 18 9 12l6-6',
  cam: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  pen: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  xls: 'M4 4h11l5 5v11H4zM14 4v6h6M8 12l4 6M12 12l-4 6',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  shield: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z',
  wifi: 'M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 4-2.3M12 20h.01M15.5 10.3a10 10 0 0 1 3.5 2.2',
  leaf: 'M5 21c0-9 5-15 15-17-1 10-7 15-15 17zM5 21l8-8',
  clock: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  down: 'M12 4v12m0 0-5-5m5 5 5-5M4 20h16',
  up: 'M12 20V8m0 0-5 5m5-5 5 5M4 4h16',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  alert: 'M12 3 2 20h20zM12 10v4M12 17h.01',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  img: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
  doc: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7',
};
const ic = (n, s = 22, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const BANANA = s => `<svg width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true"><path d="M9 30c6 9 22 10 31-3l2-6c-5 7-15 11-25 7-4-1-6-3-8-6z" fill="#0f4a33" opacity=".9"/><path d="M8 26c6 8 21 8 30-2l2-5c-6 6-15 9-23 6-4-1-7-3-9-5z" fill="#0f4a33" opacity=".55"/><path d="M40 13l3-2 1 3-2 2z" fill="#0f4a33"/></svg>`;
const LEAVES = `<svg class="leaves" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3fbf7f" stop-opacity=".55"/><stop offset="1" stop-color="#0b3a28" stop-opacity=".1"/></linearGradient>
<linearGradient id="lg2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a9a63" stop-opacity=".5"/><stop offset="1" stop-color="#062519" stop-opacity="0"/></linearGradient></defs>
<path d="M300 -20 C 360 20, 420 60, 430 140 C 380 110, 330 70, 300 -20z" fill="url(#lg1)"/>
<path d="M300 -20 C 340 40, 385 90, 430 140" stroke="#7fe0ad" stroke-opacity=".35" stroke-width="2" fill="none"/>
<path d="M240 -30 C 280 30, 300 90, 280 170 C 250 120, 230 60, 240 -30z" fill="url(#lg2)"/>
<path d="M-20 160 C 40 120, 110 120, 160 210 C 90 200, 30 190, -20 160z" fill="url(#lg2)"/>
<circle cx="360" cy="30" r="46" fill="#f6c32b" opacity=".12"/></svg>`;

/* ---------------- Almacenamiento local ---------------- */
const DB = {
  db: null, mem: null,
  open() {
    return new Promise(res => {
      try {
        const r = indexedDB.open('frutesa-inspeccion', 1);
        r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('meta'); d.createObjectStore('recs'); };
        r.onsuccess = () => { this.db = r.result; res(true); };
        r.onerror = () => { this.mem = { meta: new Map(), recs: new Map() }; res(false); };
      } catch (e) { this.mem = { meta: new Map(), recs: new Map() }; res(false); }
    });
  },
  req(st, mode, fn) {
    if (this.mem) return Promise.resolve(fn(this.mem[st], true));
    return new Promise((res, rej) => {
      const t = this.db.transaction(st, mode); const r = fn(t.objectStore(st)); let out;
      if (r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('abort'));
    });
  },
  get(st, k) { return this.req(st, 'readonly', (s, m) => m ? s.get(k) : s.get(k)); },
  put(st, k, v) { return this.req(st, 'readwrite', (s, m) => m ? void s.set(k, v) : s.put(v, k)); },
  del(st, k) { return this.req(st, 'readwrite', (s, m) => m ? void s.delete(k) : s.delete(k)); },
  keys(st) { return this.req(st, 'readonly', (s, m) => m ? [...s.keys()] : s.getAllKeys()); },
  clear(st) { return this.req(st, 'readwrite', (s, m) => m ? void s.clear() : s.clear()); },
};

const Vault = {
  key: null, ITER: 310000,
  async derive(pw, salt, iter) {
    const base = await crypto.subtle.importKey('raw', TE.encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  },
  async enc(obj, key = this.key) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, TE.encode(JSON.stringify(obj))); return { iv, ct: new Uint8Array(ct) }; },
  async dec(rec, key = this.key) { const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: rec.iv }, key, rec.ct); return JSON.parse(TD.decode(pt)); },
  // Llave del dispositivo: AES-256 no exportable, generada en el celular y guardada en IndexedDB.
  // El código no puede leer sus bytes, solo usarla para cifrar y descifrar en este navegador.
  async device() {
    let k = await DB.get('meta', 'devkey').catch(() => null);
    if (!k) { k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); await DB.put('meta', 'devkey', k); }
    this.key = k; return k;
  },
  async save(k, obj) { await DB.put('recs', k, await this.enc(obj)); },
  async load(k) { const r = await DB.get('recs', k); return r ? this.dec(r) : null; },
};

/* ---------------- Estado ---------------- */
const DEF_CFG = () => ({
  empresa: 'FRUTESA', finca: 'Finca El Silencio',
  sectores: [], lotes: [],
  supGen: [], supCampo: [], resp: [],
});
const S = { cfg: null, insps: new Map(), photos: new Map(), cur: null, step: 0, view: 'tablero', dash: { per: '4', sec: '' }, hf: { est: 'pend', sec: '', q: '' }, storeOk: true, dl: null };

async function saveCfg() { await Vault.save('config', S.cfg); }
let saveT = null;
function saveInsp(i, now) {
  i.actualizado = Date.now(); S.insps.set(i.id, i);
  clearTimeout(saveT);
  const go = () => Vault.save('insp:' + i.id, i).catch(() => toast('No se pudo guardar'));
  if (now) return go(); saveT = setTimeout(go, 350);
}
async function savePhoto(d, w, h) { const id = uid(); const rec = { d, w, h }; S.photos.set(id, rec); await Vault.save('foto:' + id, rec); return id; }
async function getPhoto(id) { if (S.photos.has(id)) return S.photos.get(id); const r = await Vault.load('foto:' + id).catch(() => null); if (r) S.photos.set(id, r); return r; }
async function delPhoto(id) { S.photos.delete(id); await DB.del('recs', 'foto:' + id); }

/* ---------------- Cálculos ---------------- */
const allH = () => { const out = []; for (const i of S.insps.values()) for (const h of i.hallazgos) out.push({ h, i }); return out; };
const vencido = h => h.estado !== 'cerrado' && h.fcierre && h.fcierre < today();
const secName = id => (S.cfg.sectores.find(s => s.id === id) || {}).n || '';
const inspName = i => `Semana ${i.semana}${i.lotes ? ' · lotes ' + i.lotes : ''}`;
const loteKey = l => String(l || '').trim() || 'Sin lote';
const natCmp = (a, b) => a.localeCompare(b, 'es', { numeric: true });
function cumpl(i) { let c = 0, n = 0; for (const k in i.check) { const r = i.check[k].r; if (r === 'c') c++; else if (r === 'nc') n++; } return c + n ? c / (c + n) : null; }
function catCount(i, cid) { let c = 0, n = 0, a = 0; for (const [id] of CAT.find(x => x.id === cid).items) { const r = i.check[id] && i.check[id].r; if (r === 'c') c++; else if (r === 'nc') n++; else if (r === 'na') a++; } return { c, n, a }; }
const pctTxt = v => v === null || v === undefined || isNaN(v) ? '—' : Math.round(v * 100) + '%';
function estadoBadge(h) { if (vencido(h)) return `<span class="badge red">${ic('clock', 14)} Vencido</span>`; if (h.estado === 'cerrado') return `<span class="badge ok">${ic('check', 14)} Cerrado</span>`; if (h.estado === 'proceso') return `<span class="badge amb">En proceso</span>`; return `<span class="badge red">Abierto</span>`; }
async function huella(i) {
  const core = { id: i.id, fecha: i.fecha, sector: i.sector, lotes: i.lotes, supGen: i.supGen, supCampo: i.supCampo, check: i.check, h: i.hallazgos.map(h => [h.id, h.lote, h.item, h.desc, h.accion, h.entregable, h.resp, h.fcierre, h.fotos]) };
  const b = await crypto.subtle.digest('SHA-256', TE.encode(JSON.stringify(core)));
  return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('').slice(0, 16).toUpperCase();
}

const LOGO_IMG = window.LOGO_B64 ? `<img alt="FRUTESA" src="data:image/jpeg;base64,${window.LOGO_B64}">` : BANANA(30);
function logoImg(c, r, maxW, maxH) { if (!window.LOGO_B64) return null; const W = 152, H = 95; const k = Math.min(maxW / W, maxH / H); return { c, r, dx: 4, dy: 4, w: Math.round(W * k), h: Math.round(H * k), data: Uint8Array.from(atob(window.LOGO_B64), ch => ch.charCodeAt(0)), ext: 'jpeg' }; }
function sectorId(name) {
  const n = String(name || '').trim(); if (!n) return '';
  let s = S.cfg.sectores.find(x => x.n.toLowerCase() === n.toLowerCase());
  if (!s) { s = { id: uid(), n }; S.cfg.sectores.push(s); saveCfg(); }
  return s.id;
}
function rememberLote(v) { const t = String(v || '').trim(); if (!t || S.cfg.lotes.includes(t)) return; S.cfg.lotes.push(t); if (S.cfg.lotes.length > 80) S.cfg.lotes.shift(); saveCfg(); }

/* ---------------- UI utilidades ---------------- */
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
let sheetClose = null;
function openSheet(title, body, onMount) {
  closeSheet();
  const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'ov';
  ov.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="grab"></div><h3><span class="grow">${esc(title)}</span><button class="x" data-a="closeSheet" aria-label="Cerrar">${ic('x')}</button></h3>${body}</div>`;
  ov.addEventListener('click', e => { if (e.target === ov) closeSheet(); });
  document.body.appendChild(ov);
  if (onMount) onMount(ov.firstElementChild);
}
function closeSheet() { const o = $('#ov'); if (o) o.remove(); if (sheetClose) { const f = sheetClose; sheetClose = null; f(); } }
function ask(text, okTxt = 'Sí, continuar', danger) {
  return new Promise(res => {
    openSheet('Confirmar', `<p>${esc(text)}</p><div class="btns" style="margin-top:16px"><button class="btn ghost" id="askNo">Cancelar</button><button class="btn ${danger ? 'danger' : ''}" id="askYes">${esc(okTxt)}</button></div>`, sh => {
      sheetClose = () => res(false);
      $('#askNo', sh).onclick = () => closeSheet();
      $('#askYes', sh).onclick = () => { sheetClose = null; closeSheet(); res(true); };
    });
  });
}
async function saveFile(name, data, mime) {
  try {
    if (window.claude && window.claude.use) {
      if (S.dl === null) S.dl = await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(() => r(undefined), 4000))]);
      if (S.dl) { await S.dl.save({ filename: name, data: new Blob([data], { type: mime }) }); toast('Archivo listo: ' + name); return; }
    }
  } catch (e) { if (e && e.code === 'declined') { toast('Descarga cancelada'); return; } }
  const url = URL.createObjectURL(new Blob([data], { type: mime }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
  toast('Descargando ' + name);
}

/* ---------------- Inicio (sin PIN, cifrado con llave del dispositivo) ---------------- */
function renderWelcome() {
  $('#app').innerHTML = `<div class="lock">${LEAVES}<div class="box">
    <div class="mark logo">${LOGO_IMG}</div>
    <h1>Inspección de campo</h1><p>${esc((S.cfg && S.cfg.finca) || 'Finca El Silencio')}. Registra el recorrido, los hallazgos y las firmas aunque no haya señal.</p>
    <button class="btn y block" id="wGo">Empezar</button>
    <label class="chk"><input type="checkbox" id="demo" checked> Cargar inspección de ejemplo (semana 49)</label>
    <div class="sec"><span>${ic('wifi', 15)} Funciona sin señal</span><span>${ic('shield', 15)} Cifrado AES-256</span><span>${ic('lock', 15)} Nada sale del celular</span></div>
  </div></div>`;
  $('#wGo').onclick = async () => {
    const demo = $('#demo').checked; $('#wGo').disabled = true;
    S.cfg = DEF_CFG(); await saveCfg(); await DB.put('meta', 'init', { t: Date.now(), v: 2 });
    if (demo) await loadDemo();
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
    await loadAll();
  };
}
// Migración: datos creados con la versión de PIN se re-cifran una sola vez con la llave del dispositivo.
function renderMigrate(msg) {
  $('#app').innerHTML = `<div class="lock">${LEAVES}<div class="box">
    <div class="mark logo">${LOGO_IMG}</div><h1>Actualizar datos</h1>
    <p>La app ya no pide PIN. Escribe una última vez el PIN que usabas para pasar tus inspecciones a la nueva versión.</p>
    <input type="password" id="mPin" inputmode="numeric" maxlength="6" autocomplete="off" aria-label="PIN anterior" style="text-align:center;font-size:22px;letter-spacing:6px">
    <button class="btn y block" id="mGo" style="margin-top:12px">Actualizar</button>
    <div class="err" role="alert">${esc(msg || '')}</div>
    <button class="lnk" id="mNew">Empezar de cero (borra los datos anteriores)</button>
  </div></div>`;
  $('#mGo').onclick = async () => {
    const v = await DB.get('meta', 'vault'); const old = await Vault.derive($('#mPin').value, v.salt, v.iter);
    try { await Vault.dec(v.check, old); } catch (e) { renderMigrate('PIN incorrecto'); return; }
    $('#mGo').textContent = 'Actualizando…';
    const items = []; for (const k of await DB.keys('recs')) { try { items.push([k, await Vault.dec(await DB.get('recs', k), old)]); } catch (e) { } }
    await Vault.device();
    for (const [k, o] of items) await Vault.save(k, o);
    await DB.del('meta', 'vault'); await DB.del('meta', 'fails'); await DB.put('meta', 'init', { t: Date.now(), v: 2 });
    await loadAll();
  };
  $('#mNew').onclick = async () => { if (!await ask('Se borrarán los datos guardados con la versión anterior.', 'Borrar y empezar', true)) return; await DB.clear('recs'); await DB.clear('meta'); boot(); };
}
async function loadAll() {
  await Vault.device();
  S.cfg = Object.assign(DEF_CFG(), (await Vault.load('config').catch(() => null)) || {});
  S.insps.clear(); S.photos.clear();
  for (const k of await DB.keys('recs')) if (String(k).startsWith('insp:')) { try { const i = await Vault.load(k); S.insps.set(i.id, i); } catch (e) { } }
  route();
}
async function boot() {
  if (await DB.get('meta', 'vault')) { renderMigrate(); return; }
  const init = await DB.get('meta', 'init');
  if (!init && !(await DB.keys('recs')).length) { await Vault.device(); renderWelcome(); return; }
  await loadAll();
}

/* ---------------- Datos de ejemplo (del informe semana 49) ---------------- */
async function loadDemo() {
  const id = uid(); const f = '2026-11-30', f2 = '2026-12-01';
  const H = (lote, item, desc, accion, entregable, resp, fc, est, sev, fecha) => ({ id: uid(), lote, cat: ITEM[item].cat, item, desc, accion, entregable, resp, fcierre: fc, estado: est, sev, fotos: [], fecha: fecha || f, fcerrado: est === 'cerrado' ? fc : '', cierreNota: '' });
  const check = {}; CAT.forEach(c => c.items.forEach(([k]) => { check[k] = { r: c.id === 'emp' ? 'na' : 'c', n: '' }; }));
  ['amarre', 'embolse', 'deshije', 'plcanal', 'brujas', 'poblacion', 'sigatoka', 'herbicida'].forEach(k => { check[k].r = 'nc'; });
  const i = {
    id, demo: true, fecha: f, semana: 49, anio: 2026, sector: '', lotes: '4, 5, 8, 12-14', supGen: 'Administrador (ejemplo)', supCampo: 'Supervisor de campo (ejemplo)', obs: 'Inspección de ejemplo tomada del informe semanal 49.', check,
    hallazgos: [
      H('8', 'amarre', 'Amarre y embolse atrasado en la cinta verde y amarilla, en la muela del lote 8, frente al parqueadero.', 'Retroalimentación al parcelero con el supervisor de campo; compromiso de hacer dos vueltas de embolse y amarre para evitar atrasos.', 'Lote al día en embolse y amarre', 'Parcelero lote 8', f, 'cerrado', 'media'),
      H('5 y 13', 'plcanal', 'Plantas dentro del canal CP4 y espacios aprovechables; el operario de resiembra aporcaba sin deshijar.', 'Sacar las plantas del canal, deshijar, aporcar plantas embalconadas y resembrar la semilla aprovechable en los espacios.', 'Canal CP4 libre y espacios resembrados', 'Operario resiembra', '2026-12-01', 'proceso', 'media'),
      H('4 y 5', 'deshije', 'Plantas con hijos estorbo en la vuelta de desmache anterior; muchas plantas sin revisar.', 'Nueva vuelta de desmache: lote 4 y lote 5 con desmachadores asignados.', 'Desmache semana 50 terminado', 'Desmachadores lotes 4 y 5', '2026-12-12', 'abierto', 'media'),
      H('5', 'brujas', 'Plantas de cosecha dejadas como brujas; 2 plantas en orilla de cable con antena suelta y otra rozando el racimo.', 'Informar a supervisores, llamar a descargos al cortador y cortar las plantas brujas. Corregir antenas con el parcelero.', 'Plantas brujas cortadas y antenas corregidas', 'Supervisor de cosecha', '2026-12-04', 'cerrado', 'alta'),
      H('12, 13 y 14', 'poblacion', 'Espacios vacíos en la orilla que pega con fase 2.', 'Plan de resiembra en semana 50 reubicando las plantas que están dentro del canal.', 'Plan de resiembra ejecutado', 'Supervisor de campo', '2026-11-12', 'abierto', 'baja'),
      H('37 a 40', 'sigatoka', 'Fuerte presión de sigatoka en resiembras, puyonería y plantas jóvenes.', 'Realce más profundo y seguimiento semanal al comportamiento del hongo con el supervisor.', 'Registro de seguimiento semanal de sigatoka', 'Operario de realce', '2026-12-05', 'abierto', 'alta', f2),
      H('5, 8, 9, 33-38', 'herbicida', 'Quema de herbicida de contacto en algunas resiembras.', 'Retroalimentación a los operarios de aplicación de herbicida.', 'Charla firmada y equipos calibrados', 'Operarios de herbicida', '2026-12-05', 'cerrado', 'media', f2),
    ],
    firmas: { gen: null, campo: null }, estado: 'borrador', creado: Date.now(), actualizado: Date.now(),
  };
  i.hallazgos[3].fcerrado = '2026-12-03';
  S.insps.set(id, i); await Vault.save('insp:' + id, i);
  // segunda inspección de ejemplo en otro sector para el tablero
  const id2 = uid(); const c2 = {}; CAT.forEach(c => c.items.forEach(([k]) => { c2[k] = { r: c.id === 'emp' ? 'na' : 'c', n: '' }; }));
  ['canales', 'malezas'].forEach(k => { c2[k].r = 'nc'; });
  const j = { id: id2, demo: true, fecha: '2026-12-07', semana: 50, anio: 2026, sector: '', lotes: '33-36', supGen: 'Administrador (ejemplo)', supCampo: 'Supervisor de campo (ejemplo)', obs: '', check: c2,
    hallazgos: [H('34', 'canales', 'Canal secundario con sedimento y maleza que frena el drenaje.', 'Programar limpieza del canal secundario con cuadrilla de drenajes.', 'Canal limpio con registro fotográfico', 'Cuadrilla de drenajes', '2026-12-14', 'abierto', 'media', '2026-12-07'),
      H('35', 'malezas', 'Maleza alta en calles del lote 35.', 'Guadañar y aplicar control según programa.', 'Lote sin maleza competitiva', 'Operario de malezas', '2026-12-10', 'abierto', 'baja', '2026-12-07')],
    firmas: { gen: null, campo: null }, estado: 'borrador', creado: Date.now(), actualizado: Date.now() };
  S.insps.set(id2, j); await Vault.save('insp:' + id2, j);
}

/* ---------------- Enrutado ---------------- */
function route() {
  if (!Vault.key) return;
  const h = (location.hash || '#tablero').slice(1);
  if (h.startsWith('insp-')) { const i = S.insps.get(h.slice(5)); if (i) { if (!S.cur || S.cur.id !== i.id) { S.cur = i; S.step = 0; } S.view = 'insp'; } else S.view = 'inspecciones'; }
  else S.view = ['tablero', 'inspecciones', 'hallazgos', 'ajustes'].includes(h) ? h : 'tablero';
  if (S.view !== 'insp') S.cur = null;
  render();
}
window.addEventListener('hashchange', route);
const go = h => { if (location.hash === '#' + h) route(); else location.hash = h; };

function shell(title, sub, body) {
  const v = S.view, on = n => v === n || (n === 'inspecciones' && v === 'insp') ? 'on' : '';
  return `<header class="top">${LEAVES}<div class="row"><div class="brand"><div class="mark logo">${LOGO_IMG}</div><div><b>Inspección de campo</b><small>${esc(S.cfg.finca || "Finca El Silencio")}</small></div></div></div>
  <h1>${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}</header>
  <main id="main">${S.storeOk ? '' : `<div class="banner red">${ic('alert')} <div>Este navegador no permite guardar datos. Lo que registres se perderá al cerrar.</div></div>`}${body}</main>
  <nav class="tabs" aria-label="Secciones"><div class="in">
    <a href="#tablero" class="${on('tablero')}">${ic('home')}Tablero</a>
    <a href="#inspecciones" class="${on('inspecciones')}">${ic('list')}Inspecciones</a>
    <button class="fab" data-a="newInsp" aria-label="Nueva inspección">${ic('plus', 30, 2.6)}</button>
    <a href="#hallazgos" class="${on('hallazgos')}">${ic('flag')}Hallazgos</a>
    <a href="#ajustes" class="${on('ajustes')}">${ic('gear')}Ajustes</a>
  </div></nav>`;
}
function render() {
  const app = $('#app'); const y = window.scrollY;
  const keep = S.view === S._lastView;
  if (S.view === 'tablero') app.innerHTML = vDash();
  else if (S.view === 'inspecciones') app.innerHTML = vList();
  else if (S.view === 'hallazgos') app.innerHTML = vHall();
  else if (S.view === 'ajustes') app.innerHTML = vCfg();
  else if (S.view === 'insp') { app.innerHTML = vInsp(); mountInsp(); }
  S._lastView = S.view;
  window.scrollTo(0, keep ? y : 0);
}

/* ---------------- Tablero ---------------- */
function dashData() {
  const { per, sec: lot } = S.dash; const tw = isoWeek(today());
  const inPer = i => { if (per === 'all') return true; const n = +per; const d0 = addDays(today(), -7 * n); return i.fecha >= d0; };
  const ins = [...S.insps.values()].filter(i => inPer(i));
  const hs = []; ins.forEach(i => i.hallazgos.forEach(h => { if (!lot || loteKey(h.lote) === lot) hs.push({ h, i }); }));
  return { ins, hs, tw };
}
function vDash() {
  const { ins, hs, tw } = dashData();
  const tot = hs.length, cer = hs.filter(x => x.h.estado === 'cerrado').length, ven = hs.filter(x => vencido(x.h)).length, pro = hs.filter(x => x.h.estado === 'proceso' && !vencido(x.h)).length, abi = tot - cer - ven - pro;
  const pc = tot ? Math.round(cer / tot * 100) : 0;
  const cs = ins.map(cumpl).filter(v => v !== null); const cprom = cs.length ? cs.reduce((a, b) => a + b, 0) / cs.length : null;
  const chips = [['1', 'Esta semana'], ['4', 'Últimas 4 semanas'], ['13', 'Trimestre'], ['all', 'Todo']].map(([v, t]) => `<button class="chip ${S.dash.per === v ? 'on' : ''}" data-a="dper" data-v="${v}">${t}</button>`).join('');
  const lotes = [...new Set(allH().map(z => loteKey(z.h.lote)))].sort(natCmp);
  const secOpts = `<option value="">Todos los lotes</option>` + lotes.map(v => `<option value="${esc(v)}" ${S.dash.sec === v ? 'selected' : ''}>Lote ${esc(v)}</option>`).join('');
  // por lote
  const bySec = [...new Set(hs.map(z => loteKey(z.h.lote)))].map(v => { const x = hs.filter(z => loteKey(z.h.lote) === v); return { s: { n: 'Lote ' + v }, n: x.length, cer: x.filter(z => z.h.estado === 'cerrado').length, ven: x.filter(z => vencido(z.h)).length }; }).sort((a, b) => b.ven - a.ven || b.n - a.n).slice(0, 15);
  const maxS = Math.max(1, ...bySec.map(b => b.n));
  const secBars = !bySec.length ? '<p class="muted">Sin hallazgos en el periodo.</p>' : bySec.map(b => `<div class="bar"><div class="lbl"><b>${esc(b.s.n)}</b><span class="muted small">${b.n} hallazgos · ${b.cer} cerrados${b.ven ? ' · ' + b.ven + ' vencidos' : ''}</span></div><div class="track" style="width:${Math.max(8, b.n / maxS * 100)}%">${b.n ? `<i class="c-ok" style="width:${b.cer / b.n * 100}%"></i><i class="c-amb" style="width:${(b.n - b.cer - b.ven) / b.n * 100}%"></i><i class="c-red" style="width:${b.ven / b.n * 100}%"></i>` : ''}</div></div>`).join('');
  // por categoría
  const byCat = CAT.map(c => ({ c, n: hs.filter(z => z.h.cat === c.id).length, open: hs.filter(z => z.h.cat === c.id && z.h.estado !== 'cerrado').length })).filter(x => x.n).sort((a, b) => b.n - a.n);
  const maxC = Math.max(1, ...byCat.map(b => b.n));
  const catBars = byCat.length ? byCat.map(b => `<div class="bar"><div class="lbl"><b>${esc(b.c.n)}</b><span class="muted small">${b.open} pendientes de ${b.n}</span></div><div class="track"><i class="c-leaf" style="width:${b.n / maxC * 100}%"></i></div></div>`).join('') : '<p class="muted">Sin hallazgos en el periodo.</p>';
  // responsables
  const rm = {}; hs.filter(z => z.h.estado !== 'cerrado').forEach(z => { const k = z.h.resp || 'Sin responsable'; rm[k] = rm[k] || { n: 0, v: 0 }; rm[k].n++; if (vencido(z.h)) rm[k].v++; });
  const rl = Object.entries(rm).sort((a, b) => b[1].v - a[1].v || b[1].n - a[1].n).slice(0, 8);
  const respT = rl.length ? `<table class="stack"><thead><tr><th>Responsable</th><th>Pendientes</th><th>Vencidos</th></tr></thead><tbody>${rl.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v.n}</td><td>${v.v ? `<span class="badge red">${v.v}</span>` : '0'}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Nadie tiene pendientes. Buen trabajo.</p>';
  // próximos / vencidos
  const urg = hs.filter(z => z.h.estado !== 'cerrado').sort((a, b) => (a.h.fcierre || '9').localeCompare(b.h.fcierre || '9')).slice(0, 6);
  const urgL = urg.length ? urg.map(z => hItem(z)).join('') : '<p class="muted">No hay hallazgos pendientes.</p>';
  const body = `
  <div class="card hero"><div class="ring" style="--p:${pc}"><div><span><b>${pc}%</b><small>cerrados</small></span></div></div>
    <div class="kpis"><div class="kpi"><b>${tot}</b><span>Hallazgos</span></div><div class="kpi red"><b>${ven}</b><span>Vencidos</span></div><div class="kpi amb"><b>${abi + pro}</b><span>Abiertos o en proceso</span></div><div class="kpi ok"><b>${cer}</b><span>Cerrados</span></div><div class="kpi"><b>${ins.length}</b><span>Inspecciones</span></div><div class="kpi"><b>${pctTxt(cprom)}</b><span>Cumplimiento prom.</span></div></div></div>
  <div class="chips">${chips}</div>
  <div class="filters"><select id="dsec" aria-label="Lote">${secOpts}</select></div>
  <div class="grid g2">
    <div class="card"><h2>${ic('map')} Hallazgos por lote</h2><div class="bars">${secBars}</div><div class="legend"><span><i class="c-ok"></i>Cerrados</span><span><i class="c-amb"></i>Abiertos / en proceso</span><span><i class="c-red"></i>Vencidos</span></div></div>
    <div class="card"><h2>${ic('leaf')} Por tipo de labor</h2><div class="bars">${catBars}</div></div>
    <div class="card"><h2>${ic('clock')} Por vencer y vencidos</h2><div class="list">${urgL}</div></div>
    <div class="card"><h2>${ic('user')} Responsables con pendientes</h2>${respT}</div>
  </div>
  <div class="card"><h2>${ic('xls')} Informe consolidado</h2><p class="muted small" style="margin-top:-6px">Excel con resumen por lote, todos los hallazgos con su estado, la lista de inspecciones y una pestaña con el informe semanal de cada inspección del periodo.</p><button class="btn y block" data-a="xlsAll">${ic('down')} Exportar consolidado a Excel</button></div>`;
  return shell('Tablero de la finca', `Semana ${tw.w} de ${tw.y} · ${esc(S.dash.sec ? 'lote ' + S.dash.sec : 'todos los lotes')}`, body);
}
function hItem({ h, i }) {
  const v = vencido(h); const cls = h.estado === 'cerrado' ? 'g' : v ? 'r' : 'y';
  const dd = h.fcierre ? (v ? `vencido hace ${daysBetween(h.fcierre, today())} d` : h.estado === 'cerrado' ? 'cerrado ' + fmtD(h.fcerrado || h.fcierre) : `cierra ${fmtD(h.fcierre)}`) : 'sin fecha';
  return `<button class="item" data-a="openH" data-i="${esc(i.id)}" data-h="${esc(h.id)}"><span class="ic ${cls}">${ic(h.estado === 'cerrado' ? 'check' : 'flag')}</span><span class="tx"><b>${esc(ITEM[h.item] ? ITEM[h.item].n : CATN[h.cat] || 'Hallazgo')}</b><span>${esc(h.desc)}</span><span class="meta">${estadoBadge(h)}<span class="badge">Lote ${esc(h.lote || '—')} · sem. ${esc(i.semana)}</span><span class="badge">${esc(dd)}</span></span></span></button>`;
}

/* ---------------- Lista de inspecciones ---------------- */
function vList() {
  const arr = [...S.insps.values()].sort((a, b) => (b.fecha + b.creado).localeCompare(a.fecha + a.creado));
  const body = arr.length ? `<div class="list">${arr.map(i => {
    const c = cumpl(i), ab = i.hallazgos.filter(h => h.estado !== 'cerrado').length;
    return `<button class="item" data-a="openI" data-i="${esc(i.id)}"><span class="ic ${i.estado === 'firmada' ? 'g' : 'y'}">${ic(i.estado === 'firmada' ? 'pen' : 'list')}</span><span class="tx"><b>Semana ${esc(i.semana)} · ${fmtD(i.fecha)}</b><span>Lotes ${esc(i.lotes || '—')}</span><span class="meta"><span class="badge leaf">Cumpl. ${pctTxt(c)}</span><span class="badge ${ab ? 'red' : 'ok'}">${i.hallazgos.length} hallazgos · ${ab} pend.</span>${i.estado === 'firmada' ? '<span class="badge ok">Firmada</span>' : '<span class="badge amb">Borrador</span>'}${i.demo ? '<span class="badge">Ejemplo</span>' : ''}</span></span>${ic('chev', 20)}</button>`;
  }).join('')}</div>` : `<div class="card empty">${BANANA(80)}<h2 style="justify-content:center">Aún no hay inspecciones</h2><p>Empieza tu primer recorrido. La lista de chequeo te guía por cada labor.</p><button class="btn y" data-a="newInsp">${ic('plus')} Nueva inspección</button></div>`;
  return shell('Inspecciones', `${arr.length} registradas en este celular`, body);
}

/* ---------------- Editor de inspección ---------------- */
const STEPS = ['Datos', 'Chequeo', 'Hallazgos', 'Firmas'];
function newInsp() {
  const t = today(), w = isoWeek(t);
  const check = {}; CAT.forEach(c => c.items.forEach(([k]) => { check[k] = { r: '', n: '' }; }));
  const i = { id: uid(), fecha: t, semana: w.w, anio: w.y, sector: '', lotes: '', supGen: S.cfg.supGen[0] || '', supCampo: S.cfg.supCampo[0] || '', obs: '', check, hallazgos: [], firmas: { gen: null, campo: null }, estado: 'borrador', creado: Date.now(), actualizado: Date.now() };
  saveInsp(i, true); S.cur = i; S.step = 0; go('insp-' + i.id);
}
function vInsp() {
  const i = S.cur, lockd = i.estado === 'firmada';
  const done = [!!(i.lotes && i.fecha), Object.values(i.check).some(x => x.r), i.hallazgos.length > 0, !!(i.firmas.gen && i.firmas.campo)];
  const steps = `<div class="steps" role="tablist">${STEPS.map((s, k) => `<button role="tab" class="${S.step === k ? 'on' : ''} ${done[k] ? 'done' : ''}" data-a="step" data-v="${k}"><i>${done[k] && S.step !== k ? ic('check', 14, 3) : k + 1}</i>${s}</button>`).join('')}</div>`;
  let body = '';
  if (lockd) body += `<div class="banner">${ic('lock')}<div>Inspección firmada: los datos quedaron bloqueados. Puedes actualizar el estado de cada hallazgo desde Hallazgos.<br><button class="btn ghost sm" style="margin-top:8px" data-a="reopen">Reabrir para editar (borra las firmas)</button></div></div>`;
  if (S.step === 0) body += stepDatos(i, lockd);
  if (S.step === 1) body += stepCheck(i, lockd);
  if (S.step === 2) body += stepHall(i, lockd);
  if (S.step === 3) body += stepFirmas(i, lockd);
  body += `<div class="actbar">${S.step > 0 ? `<button class="btn ghost" data-a="step" data-v="${S.step - 1}">${ic('back')} Atrás</button>` : `<button class="btn ghost" data-a="goList">${ic('back')} Salir</button>`}${S.step < 3 ? `<button class="btn" data-a="step" data-v="${S.step + 1}">Siguiente</button>` : `<button class="btn y" data-a="xlsOne">${ic('xls')} Excel</button>`}</div>`;
  const c = cumpl(i);
  return shell(`Semana ${esc(i.semana)}${i.lotes ? ' · lotes ' + esc(i.lotes) : ''}`, `${fmtD(i.fecha)} · cumplimiento ${pctTxt(c)} · ${i.hallazgos.length} hallazgos`, steps + body);
}
const dis = l => l ? 'disabled' : '';
function dl(id, arr) { return `<datalist id="${id}">${arr.map(v => `<option value="${esc(v)}">`).join('')}</datalist>`; }
function stepDatos(i, l) {
  return `<div class="card"><h2>${ic('map')} Datos de la inspección</h2>
  <div class="row2"><label class="f"><span>Fecha</span><input type="date" id="fFecha" data-b="fecha" value="${esc(i.fecha)}" ${dis(l)}></label><label class="f"><span>Semana</span><input type="number" id="fSem" data-b="semana" inputmode="numeric" value="${esc(i.semana)}" ${dis(l)}></label></div>

  <label class="f"><span>Lotes recorridos</span><input type="text" id="fLotes" data-b="lotes" list="dlLot" value="${esc(i.lotes)}" placeholder="Ej. 4, 5, 8" autocomplete="off" ${dis(l)}>${dl('dlLot', S.cfg.lotes)}</label>
  <label class="f"><span>Administrador</span><input type="text" id="fSG" data-b="supGen" list="dlSG" value="${esc(i.supGen)}" autocomplete="off" ${dis(l)}></label>
  <label class="f"><span>Supervisor de campo</span><input type="text" id="fSC" data-b="supCampo" list="dlSC" value="${esc(i.supCampo)}" autocomplete="off" ${dis(l)}></label>
  <label class="f"><span>Observaciones generales</span><textarea id="fObs" data-b="obs" ${dis(l)}>${esc(i.obs)}</textarea></label>
  ${dl('dlSG', S.cfg.supGen)}${dl('dlSC', S.cfg.supCampo)}
  ${l ? '' : `<button class="btn ghost sm" data-a="delInsp" style="margin-top:4px">${ic('trash', 18)} Eliminar inspección</button>`}</div>`;
}
function stepCheck(i, l) {
  const c = cumpl(i);
  return `<div class="card" style="padding:14px 16px"><div class="mini"><b style="font-size:16px;color:var(--ink)">Cumplimiento ${pctTxt(c)}</b><span class="track" style="flex:1;width:auto"><i class="c-ok" style="width:${(c || 0) * 100}%"></i></span></div><p class="muted small" style="margin:8px 0 0">Marca cada punto: Cumple, No cumple o No aplica. Al marcar "No cumple" puedes crear el hallazgo de inmediato.</p>${l ? '' : `<button class="btn ghost sm" style="margin-top:10px" data-a="allC">${ic('check', 18)} Marcar pendientes como "Cumple"</button>`}</div>` +
    CAT.map((cat, ci) => {
      const k = catCount(i, cat.id), tot = cat.items.length, mk = k.c + k.n + k.a;
      return `<details class="cat" ${ci === 0 || (S.openCat === cat.id) ? 'open' : ''} data-cat="${cat.id}"><summary><span class="grow">${esc(cat.n)}</span><span class="badge ${k.n ? 'red' : mk === tot ? 'ok' : ''}">${mk}/${tot}${k.n ? ' · ' + k.n + ' NC' : ''}</span><span class="chev">${ic('chev', 20)}</span></summary>
      ${cat.items.map(([id, n]) => { const r = i.check[id] || { r: '', n: '' }; const hs = i.hallazgos.filter(h => h.item === id).length; return `<div class="ck"><div class="q">${esc(n)}${hs ? ` <span class="badge red">${hs} hallazgo${hs > 1 ? 's' : ''}</span>` : ''}</div>
        <div class="tri"><button class="c ${r.r === 'c' ? 'on' : ''}" data-a="ck" data-k="${id}" data-v="c" ${dis(l)}>${ic('check', 16, 3)} Cumple</button><button class="nc ${r.r === 'nc' ? 'on' : ''}" data-a="ck" data-k="${id}" data-v="nc" ${dis(l)}>${ic('x', 16, 3)} No cumple</button><button class="na ${r.r === 'na' ? 'on' : ''}" data-a="ck" data-k="${id}" data-v="na" ${dis(l)}>N/A</button></div>
        ${r.r === 'nc' ? `<input type="text" class="note" id="n_${id}" data-ckn="${id}" placeholder="Nota corta (opcional)" value="${esc(r.n)}" ${dis(l)}>${l ? '' : `<button class="btn sm ghost" style="margin-top:8px" data-a="addH" data-k="${id}">${ic('plus', 18)} Crear hallazgo de este punto</button>`}` : ''}</div>`; }).join('')}</details>`;
    }).join('');
}
function stepHall(i, l) {
  const list = i.hallazgos.length ? `<div class="list">${i.hallazgos.map(h => hItem({ h, i })).join('')}</div>` : `<div class="empty">${ic('flag', 48, 1.5)}<p>Sin hallazgos todavía. Agrega cada novedad encontrada con su plan de mejora.</p></div>`;
  return `<div class="card"><h2>${ic('flag')} <span class="grow">Hallazgos y plan de mejora</span></h2>${list}${l ? '' : `<button class="btn y block" style="margin-top:14px" data-a="addH">${ic('plus')} Agregar hallazgo</button>`}</div>`;
}
function stepFirmas(i, l) {
  const pad2 = (k, t, name) => { const f = i.firmas[k]; return `<div class="card"><h2>${ic('pen')} ${t}</h2><p class="muted small" style="margin:-6px 0 10px">${esc(name || 'Escribe el nombre en Datos')}</p>${f ? `<div class="sigimg"><img alt="Firma ${esc(t)}" src="${esc(f.img)}"></div><div class="signed">${ic('check', 18, 3)} Firmado el ${esc(new Date(f.t).toLocaleString('es-CO'))}</div>${l ? '' : `<button class="btn ghost sm" style="margin-top:10px" data-a="unsign" data-k="${k}">Volver a firmar</button>`}` : `<div class="sig"><canvas id="sig_${k}" aria-label="Área de firma ${esc(t)}"></canvas><div class="ln"></div><div class="hint">Firme aquí con el dedo</div></div><div class="btns" style="margin-top:10px"><button class="btn ghost sm" data-a="sigClr" data-k="${k}">Limpiar</button><button class="btn sm" data-a="sigOk" data-k="${k}">${ic('check', 18)} Guardar firma</button></div>`}</div>`; };
  const ab = i.hallazgos.filter(h => !h.accion || !h.resp || !h.fcierre).length;
  return `${ab ? `<div class="banner">${ic('alert')}<div>${ab} hallazgo(s) sin plan de mejora, responsable o fecha de cierre. Complétalos antes de firmar.</div></div>` : ''}
  <div class="grid g2">${pad2('gen', 'Administrador', i.supGen)}${pad2('campo', 'Supervisor de campo', i.supCampo)}</div>
  ${i.huella ? `<p class="muted small">Huella de integridad: <b>${esc(i.huella)}</b>. Va impresa en el Excel; si alguien cambia los datos firmados, la huella ya no coincide.</p>` : ''}
  <div class="card"><h2>${ic('xls')} Informe en Excel</h2><p class="muted small" style="margin-top:-6px">Formato del informe semanal: fecha, lote, hallazgo, evidencia con foto, acción acordada, entregable, responsable, fecha de cierre, estado y las dos firmas. Incluye hoja con la lista de chequeo.</p><button class="btn y block" data-a="xlsOne">${ic('down')} Descargar Excel de esta inspección</button></div>`;
}
const pads = {};
function mountInsp() {
  if (S.step !== 3) return;
  ['gen', 'campo'].forEach(k => { const c = $('#sig_' + k); if (c) pads[k] = sigPad(c); });
}
function sigPad(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.max(1, window.devicePixelRatio || 1);
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  const x = cv.getContext('2d'); x.scale(dpr, dpr); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#0d2a6b'; x.lineWidth = 3;
  let drawing = false, last = null, dirty = false;
  const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.addEventListener('pointerdown', e => { drawing = true; last = pt(e); cv.setPointerCapture(e.pointerId); x.beginPath(); x.arc(last[0], last[1], 1.1, 0, 7); x.fillStyle = '#0d2a6b'; x.fill(); dirty = true; e.preventDefault(); });
  cv.addEventListener('pointermove', e => { if (!drawing) return; const p = pt(e); x.lineWidth = e.pressure && e.pointerType === 'pen' ? 1.6 + e.pressure * 2.8 : 3; x.beginPath(); x.moveTo(last[0], last[1]); x.lineTo(p[0], p[1]); x.stroke(); last = p; e.preventDefault(); });
  const end = () => { drawing = false; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  return { clear() { x.clearRect(0, 0, cv.width, cv.height); dirty = false; }, get dirty() { return dirty; }, png() { const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const ox = o.getContext('2d'); ox.fillStyle = '#fff'; ox.fillRect(0, 0, o.width, o.height); ox.drawImage(cv, 0, 0); return { img: o.toDataURL('image/png'), w: o.width, h: o.height }; } };
}

/* ---------------- Hoja de hallazgo ---------------- */
async function hallSheet(i, h, presetItem) {
  const isNew = !h; const l = i.estado === 'firmada';
  h = h ? JSON.parse(JSON.stringify(h)) : { id: uid(), lote: '', cat: presetItem ? ITEM[presetItem].cat : CAT[0].id, item: presetItem || '', desc: presetItem && i.check[presetItem] ? i.check[presetItem].n : '', sev: 'media', fotos: [], accion: '', entregable: '', resp: '', fcierre: addDays(today(), 7), estado: 'abierto', fecha: i.fecha, fcerrado: '', cierreNota: '', cierreFotos: [] };
  h.cierreFotos = h.cierreFotos || []; h.cierreDocs = h.cierreDocs || [];
  const itemOpts = c => `<option value="">— General de la categoría —</option>` + CAT.find(x => x.id === c).items.map(([id, n]) => `<option value="${id}" ${h.item === id ? 'selected' : ''}>${esc(n)}</option>`).join('');
  const photoHtml = async (arr, key) => { let o = ''; for (const id of arr) { const p = await getPhoto(id); if (p) o += `<div class="ph"><img alt="Evidencia" src="${esc(p.d)}">${l && key === 'fotos' ? '' : `<button data-rmph="${esc(id)}" data-key="${key}" aria-label="Quitar foto">${ic('x', 14, 3)}</button>`}</div>`; } return o; };
  const body = `
  ${l ? `<div class="banner">${ic('lock')}<div>Inspección firmada: solo puedes actualizar el seguimiento y el cierre.</div></div>` : ''}
  <div class="row2"><label class="f"><span>Lote</span><input type="text" id="hLote" list="dlLot2" value="${esc(h.lote)}" placeholder="Ej. 8" autocomplete="off" ${dis(l)}>${dl('dlLot2', S.cfg.lotes)}</label><label class="f"><span>Severidad</span><select id="hSev" ${dis(l)}>${Object.entries(SEV).map(([k, v]) => `<option value="${k}" ${h.sev === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
  <label class="f"><span>Tipo de labor</span><select id="hCat" ${dis(l)}>${CAT.map(c => `<option value="${c.id}" ${h.cat === c.id ? 'selected' : ''}>${esc(c.n)}</option>`).join('')}</select></label>
  <label class="f"><span>Punto de la lista</span><select id="hItem" ${dis(l)}>${itemOpts(h.cat)}</select></label>
  <label class="f"><span>Hallazgo (qué se evidenció)</span><textarea id="hDesc" placeholder="Describe lo encontrado y dónde" ${dis(l)}>${esc(h.desc)}</textarea></label>
  <div class="f" style="margin-bottom:12px"><span class="muted small" style="font-weight:600;display:block;margin-bottom:5px">Evidencia fotográfica (cámara o galería)</span><div class="photos" id="phF">${await photoHtml(h.fotos, 'fotos')}${l ? '' : `<label class="addph">${ic('cam', 24)}<span>Cámara</span><input type="file" accept="image/*" capture="environment" data-addph="fotos" aria-label="Tomar foto de evidencia"></label><label class="addph">${ic('img', 24)}<span>Galería</span><input type="file" accept="image/*" multiple data-addph="fotos" aria-label="Elegir de la galería de evidencia"></label>`}</div></div>
  <label class="f"><span>Acción acordada (plan de mejora)</span><textarea id="hAcc" placeholder="Qué se va a hacer" ${dis(l)}>${esc(h.accion)}</textarea>${l ? '' : `<div class="quick"><button type="button" data-a="sugg">Usar sugerencia</button></div>`}</label>
  <label class="f"><span>Entregable (cómo se verifica)</span><input type="text" id="hEnt" value="${esc(h.entregable)}" placeholder="Ej. Lote al día, registro fotográfico" ${dis(l)}></label>
  <label class="f"><span>Responsable</span><input type="text" id="hResp" list="dlR" value="${esc(h.resp)}" autocomplete="off" ${dis(l)}></label>${dl('dlR', S.cfg.resp)}
  <label class="f"><span>Fecha de cierre</span><input type="date" id="hFc" value="${esc(h.fcierre)}" ${dis(l)}>${l ? '' : `<div class="quick">${[[1, 'Mañana'], [3, '3 días'], [7, '1 semana'], [15, '15 días'], [30, '1 mes']].map(([d, t]) => `<button type="button" data-fc="${d}">${t}</button>`).join('')}</div>`}</label>
  <div class="card" style="background:var(--card2);box-shadow:none"><h2 style="font-size:16px">${ic('check')} Seguimiento</h2>
    <div class="tri" id="hEst">${Object.entries(ESTADOS).map(([k, v]) => `<button type="button" data-est="${k}" class="${k === 'cerrado' ? 'c' : k === 'abierto' ? 'nc' : 'na'} ${h.estado === k ? 'on' : ''}">${v}</button>`).join('')}</div>
    <div id="hCierre" class="${h.estado === 'cerrado' ? '' : 'hide'}" style="margin-top:12px">
      <label class="f"><span>Fecha en que se cerró</span><input type="date" id="hFcd" value="${esc(h.fcerrado || today())}"></label>
      <label class="f"><span>Nota de cierre</span><input type="text" id="hCn" value="${esc(h.cierreNota)}" placeholder="Cómo se verificó"></label>
      <div class="photos" id="phC">${await photoHtml(h.cierreFotos, 'cierreFotos')}<label class="addph">${ic('cam', 24)}<span>Cámara</span><input type="file" accept="image/*" capture="environment" data-addph="cierreFotos" aria-label="Tomar foto de cierre"></label><label class="addph">${ic('img', 24)}<span>Galería</span><input type="file" accept="image/*" multiple data-addph="cierreFotos" aria-label="Elegir de la galería de cierre"></label><label class="addph">${ic('doc', 24)}<span>Documento</span><input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,image/*" multiple data-adddoc="1" aria-label="Cargar documento o imagen de cierre"></label></div>
      <div class="docs" id="docC">${await docHtml(h.cierreDocs)}</div><p class="muted small" style="margin:6px 0 0">Soporte de cierre: foto, imagen de la galería o documento (PDF, Word, Excel), máximo 15 MB cada uno.</p>
    </div></div>
  <div class="btns" style="margin-top:14px">${isNew || l ? '' : `<button class="btn ghost" id="hDel">${ic('trash', 18)} Eliminar</button>`}<button class="btn" id="hSave">${ic('check')} Guardar hallazgo</button></div>`;
  const newPhotos = [], newDocs = [];
  openSheet(isNew ? 'Nuevo hallazgo' : 'Hallazgo', body, sh => {
    sheetClose = () => { newPhotos.forEach(id => delPhoto(id)); newDocs.forEach(id => DB.del('recs', 'doc:' + id)); };
    const cat = $('#hCat', sh); if (cat) cat.onchange = () => { h.cat = cat.value; h.item = ''; $('#hItem', sh).innerHTML = itemOpts(h.cat); };
    sh.addEventListener('click', async e => {
      const t = e.target.closest('button,[data-rmph]'); if (!t) return;
      if (t.dataset.opendoc) { openDoc(t.dataset.opendoc); return; }
      if (t.dataset.rmdoc) { h.cierreDocs = h.cierreDocs.filter(d => d.id !== t.dataset.rmdoc); t.closest('.doc').remove(); return; }
      if (t.dataset.fc) { $('#hFc', sh).value = addDays(today(), +t.dataset.fc); }
      else if (t.dataset.a === 'sugg') { const a = $('#hAcc', sh); if (!a.value.trim()) a.value = SUGG[$('#hCat', sh).value] || ''; else a.value += ' ' + (SUGG[$('#hCat', sh).value] || ''); }
      else if (t.dataset.est) { h.estado = t.dataset.est; $$('#hEst button', sh).forEach(b => b.classList.toggle('on', b === t)); $('#hCierre', sh).classList.toggle('hide', h.estado !== 'cerrado'); }
      else if (t.dataset.rmph) { const key = t.dataset.key; h[key] = h[key].filter(x => x !== t.dataset.rmph); t.parentElement.remove(); }
    });
    sh.addEventListener('change', async e => {
      const dinp = e.target.closest('[data-adddoc]');
      if (dinp) {
        for (const file of Array.from(dinp.files || []).slice(0, 6)) {
          if (file.size > 15 * 1024 * 1024) { toast('El archivo supera 15 MB: ' + file.name); continue; }
          try {
            if (/^image\//.test(file.type)) { const p = await compress(file); const id = await savePhoto(p.d, p.w, p.h); newPhotos.push(id); h.cierreFotos.push(id); const div = document.createElement('div'); div.className = 'ph'; div.innerHTML = `<img alt="Soporte de cierre" src="${esc(p.d)}"><button data-rmph="${esc(id)}" data-key="cierreFotos" aria-label="Quitar">${ic('x', 14, 3)}</button>`; dinp.closest('.photos').querySelector('.addph').before(div); continue; }
            const meta = await saveDoc(file); newDocs.push(meta.id); h.cierreDocs.push(meta); $('#docC', sh).insertAdjacentHTML('beforeend', docRow(meta));
          } catch (er) { toast('No se pudo leer ' + file.name); }
        }
        dinp.value = ''; return;
      }
      const inp = e.target.closest('[data-addph]'); if (!inp) return; const key = inp.dataset.addph;
      for (const file of Array.from(inp.files || []).slice(0, 6)) {
        try { const p = await compress(file); const id = await savePhoto(p.d, p.w, p.h); newPhotos.push(id); h[key].push(id); const div = document.createElement('div'); div.className = 'ph'; div.innerHTML = `<img alt="Evidencia" src="${esc(p.d)}"><button data-rmph="${esc(id)}" data-key="${key}" aria-label="Quitar foto">${ic('x', 14, 3)}</button>`; inp.closest('.photos').querySelector('.addph').before(div); } catch (er) { toast('No se pudo leer la imagen'); }
      }
      inp.value = '';
    });
    const del = $('#hDel', sh); if (del) del.onclick = async () => { sheetClose = null; closeSheet(); if (await ask('¿Eliminar este hallazgo?', 'Eliminar', true)) { const old = i.hallazgos.find(x => x.id === h.id); if (old) { [...old.fotos, ...(old.cierreFotos || [])].forEach(delPhoto); (old.cierreDocs || []).forEach(d => DB.del('recs', 'doc:' + d.id)); } i.hallazgos = i.hallazgos.filter(x => x.id !== h.id); saveInsp(i, true); render(); } };
    $('#hSave', sh).onclick = () => {
      const v = id => { const el = $(id, sh); return el ? el.value.trim() : ''; };
      if (!l) Object.assign(h, { lote: v('#hLote'), sev: v('#hSev'), cat: v('#hCat'), item: v('#hItem'), desc: v('#hDesc'), accion: v('#hAcc'), entregable: v('#hEnt'), resp: v('#hResp'), fcierre: v('#hFc') });
      if (!h.desc) { toast('Escribe qué se evidenció'); $('#hDesc', sh).focus(); return; }
      if (h.estado === 'cerrado') { h.fcerrado = v('#hFcd') || today(); h.cierreNota = v('#hCn'); } else { h.fcerrado = ''; }
      const oldDocs = (i.hallazgos.find(x => x.id === h.id) || {}).cierreDocs || []; oldDocs.filter(d => !h.cierreDocs.some(n => n.id === d.id)).forEach(d => DB.del('recs', 'doc:' + d.id));
      const old = i.hallazgos.find(x => x.id === h.id);
      if (old) { [...old.fotos, ...(old.cierreFotos || [])].filter(id => !h.fotos.includes(id) && !h.cierreFotos.includes(id)).forEach(delPhoto); Object.assign(old, h); } else i.hallazgos.push(h);
      if (h.resp && !S.cfg.resp.includes(h.resp)) { S.cfg.resp.push(h.resp); saveCfg(); }
      rememberLote(h.lote);
      if (h.item && i.check[h.item] && !l) i.check[h.item].r = 'nc';
      saveInsp(i, true); newPhotos.length = 0; newDocs.length = 0; sheetClose = null; closeSheet(); render(); toast('Hallazgo guardado');
    };
  });
}
function compress(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const im = new Image();
    im.onload = () => { const M = 1280, k = Math.min(1, M / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res({ d: c.toDataURL('image/jpeg', 0.72), w: c.width, h: c.height }); };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); }; im.src = url;
  });
}

/* ---------------- Documentos de cierre (PDF, Word, Excel) ---------------- */
const fileToB64 = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(f); });
async function saveDoc(file) { const id = uid(); const meta = { id, name: file.name.slice(0, 120), type: file.type || '', size: file.size }; await Vault.save('doc:' + id, { ...meta, b64: await fileToB64(file) }); return meta; }
const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const docRow = d => `<div class="doc">${ic('doc', 20)}<span class="dn">${esc(d.name)}<small>${esc(kb(d.size))}</small></span><button type="button" class="btn ghost sm" data-opendoc="${esc(d.id)}">Descargar</button><button type="button" class="x" data-rmdoc="${esc(d.id)}" aria-label="Quitar documento">${ic('x', 16, 3)}</button></div>`;
async function docHtml(arr) { return (arr || []).map(docRow).join(''); }
async function openDoc(id) { const d = await Vault.load('doc:' + id).catch(() => null); if (!d) { toast('No se encontró el documento'); return; } await saveFile(d.name, b64bytes('x,' + d.b64), d.type || 'application/octet-stream'); }

/* ---------------- Seguimiento de hallazgos ---------------- */
function vHall() {
  const f = S.hf; const q = f.q.toLowerCase();
  let arr = allH().filter(({ h, i }) => (f.est === 'all' || (f.est === 'pend' && h.estado !== 'cerrado') || (f.est === 'ven' && vencido(h)) || (f.est === 'cer' && h.estado === 'cerrado')) && (!f.sec || loteKey(h.lote) === f.sec) && (!q || [h.desc, h.resp, h.lote, h.accion, ITEM[h.item] && ITEM[h.item].n].join(' ').toLowerCase().includes(q)));
  arr.sort((a, b) => (vencido(b.h) - vencido(a.h)) || (a.h.fcierre || '9').localeCompare(b.h.fcierre || '9'));
  const all = allH(); const n = { pend: all.filter(x => x.h.estado !== 'cerrado').length, ven: all.filter(x => vencido(x.h)).length, cer: all.filter(x => x.h.estado === 'cerrado').length, all: all.length };
  const chips = [['pend', 'Pendientes'], ['ven', 'Vencidos'], ['cer', 'Cerrados'], ['all', 'Todos']].map(([v, t]) => `<button class="chip ${f.est === v ? 'on' : ''}" data-a="hest" data-v="${v}">${t} · ${n[v]}</button>`).join('');
  const body = `<div class="card" style="padding:14px"><div class="chips">${chips}</div><div class="filters" style="margin:0"><select id="hsec" aria-label="Lote"><option value="">Todos los lotes</option>${[...new Set(allH().map(z => loteKey(z.h.lote)))].sort(natCmp).map(v => `<option value="${esc(v)}" ${f.sec === v ? 'selected' : ''}>Lote ${esc(v)}</option>`).join('')}</select><input type="search" id="hq" placeholder="Buscar responsable, lote, texto…" value="${esc(f.q)}" aria-label="Buscar"></div></div>
  <div class="list" id="hlist">${arr.length ? arr.map(hItem).join('') : `<div class="card empty">${ic('check', 48, 1.5)}<p>No hay hallazgos con este filtro.</p></div>`}</div>`;
  return shell('Seguimiento de hallazgos', `${n.pend} pendientes · ${n.ven} vencidos`, body);
}

/* ---------------- Ajustes ---------------- */
function vCfg() {
  const c = S.cfg;
  const tags = (key, ph) => `<div>${c[key].map((v, k) => `<span class="tag">${esc(v)}<button data-a="rmTag" data-key="${key}" data-k="${k}" aria-label="Quitar">${ic('x', 14, 3)}</button></span>`).join('') || '<p class="muted small">Sin nombres guardados.</p>'}</div><div class="addrow"><input type="text" id="add_${key}" placeholder="${ph}"><button class="btn sm" data-a="addTag" data-key="${key}" aria-label="Agregar">${ic('plus', 18)}</button></div>`;
  const body = `
  <div class="card"><h2>${ic('home')} Finca</h2><label class="f"><span>Empresa</span><input type="text" id="cEmp" data-c="empresa" value="${esc(c.empresa)}"></label><label class="f"><span>Nombre de la finca en el informe</span><input type="text" id="cFin" data-c="finca" value="${esc(c.finca)}"></label></div>
  <div class="card"><h2>${ic('map')} Lotes guardados</h2>${tags('lotes', 'Lote')}</div>
  <div class="grid g2"><div class="card"><h2>${ic('user')} Administradores</h2>${tags('supGen', 'Nombre')}</div><div class="card"><h2>${ic('user')} Supervisores de campo</h2>${tags('supCampo', 'Nombre')}</div></div>
  <div class="card"><h2>${ic('user')} Responsables frecuentes</h2>${tags('resp', 'Nombre o cargo')}</div>
  <div class="card"><h2>${ic('shield')} Seguridad y copias</h2>
    <p class="muted small">Los datos están solo en este celular, cifrados con una llave AES-256 que se crea en el propio equipo y no se puede copiar. La app no envía nada a internet ni a la nube. Si el celular se pierde o se borran los datos del navegador, se pierden: haz copia de seguridad cada semana y guárdala en el computador de la finca. La copia va cifrada con la clave que elijas.</p>
    <div class="btns"><button class="btn" data-a="backup">${ic('down')} Copia de seguridad</button><label class="btn ghost" style="position:relative">${ic('up')} Restaurar copia<input type="file" id="restore" accept=".json,application/json" style="position:absolute;inset:0;opacity:0;cursor:pointer" aria-label="Restaurar copia"></label></div>
    <div class="btns" style="margin-top:10px">${[...S.insps.values()].some(i => i.demo) ? `<button class="btn ghost" data-a="rmDemo">Quitar datos de ejemplo</button>` : ''}<button class="btn danger" data-a="wipe">Borrar todo</button></div></div>
  <p class="muted small" style="text-align:center">Versión 3.0 · Funciona sin conexión · Sin servidores, sin analítica, sin rastreo.</p>`;
  return shell('Ajustes', 'Configura la finca y protege tus datos', body);
}

/* ---------------- Exportar a Excel ---------------- */
function b64bytes(dataUrl) { const b = atob(dataUrl.split(',')[1] || ''); const u = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) u[k] = b.charCodeAt(k); return u; }
function shrink(d, maxW, maxH, png) {
  return new Promise(res => { const im = new Image(); im.onload = () => { const k = Math.min(1, maxW / im.width, maxH / im.height); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); res({ data: b64bytes(c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.8)), w: c.width, h: c.height, ext: png ? 'png' : 'jpeg' }); }; im.onerror = () => res(null); im.src = d; });
}
const colPx = w => Math.round(w * 7 + 5);
function estStyle(h) { const X = XLSX_MINI.S; return vencido(h) ? X.open : h.estado === 'cerrado' ? X.closed : h.estado === 'proceso' ? X.proc : X.open; }
const estTxt = h => vencido(h) ? 'Vencido' : ESTADOS[h.estado] || 'Abierto';
// Recorta el espacio en blanco alrededor de una firma para que llene su celda.
function cropSig(d) {
  return new Promise(res => { const im = new Image(); im.onload = () => {
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const px = x.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y += 2) for (let xx = 0; xx < c.width; xx += 2) { const k = (y * c.width + xx) * 4; if (px[k] < 200 || px[k + 1] < 200 || px[k + 2] < 200) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 <= x0) { res(d); return; } const pd = 12; x0 = Math.max(0, x0 - pd); y0 = Math.max(0, y0 - pd); x1 = Math.min(c.width, x1 + pd); y1 = Math.min(c.height, y1 + pd);
    const o = document.createElement('canvas'); o.width = x1 - x0; o.height = y1 - y0; const ox = o.getContext('2d'); ox.fillStyle = '#fff'; ox.fillRect(0, 0, o.width, o.height); ox.drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height); res(o.toDataURL('image/png'));
  }; im.onerror = () => res(d); im.src = d; });
}
async function informeSheet(i, name) {
  // Réplica del formato guía "INFORME SEMANAL": mismos estilos (índices s=), anchos, combinadas, vista y página.
  const T = { title: 12, sub: 13, logo: 12, r3a: 14, r3: 15, sem: 4, box: 1, head: 5, txt: 2, ctr: 3, date: 6, dTop: 9, dMid: 10, dBot: 11, f: 6 };
  const cols = [11.54296875, 9.81640625, 54.7265625, 35.81640625, 27.1796875, 11.54296875, 15.453125, 14.453125];
  const rows = [], heights = {}, merges = ['A1:B2', 'C1:H1', 'C2:H2', 'A3:H3'], images = [];
  rows[0] = [{ v: '', s: T.logo }, { v: '', s: T.logo }, { v: String(S.cfg.finca || '').toUpperCase(), s: T.title }, ...Array(5).fill({ v: '', s: T.title })]; heights[0] = 23.5;
  rows[1] = [{ v: '', s: T.logo }, { v: '', s: T.logo }, { v: 'INFORME SEMANAL', s: T.sub }, ...Array(5).fill({ v: '', s: T.sub })]; heights[1] = 44.5;
  const info = [i.lotes ? 'LOTES: ' + i.lotes : '', i.supGen ? 'ADMINISTRADOR: ' + i.supGen : '', i.supCampo ? 'SUP. CAMPO: ' + i.supCampo : ''].filter(Boolean).join('     ');
  rows[2] = [{ v: info, s: T.sub }, ...Array(7).fill({ v: '', s: T.sub })]; heights[2] = 31.5;
  rows[3] = [{ v: 'SEMANA', s: T.sem }, { v: +i.semana || i.semana, s: T.sem }, ...Array(6).fill({ v: '', s: T.box })];
  rows[4] = ['FECHA', 'LOTE', 'HALLAZGO', 'EVIDENCIA', 'ACCIÓN ACORDADA Y RESPONSABLE', 'FECHA CIERRE', 'FIRMA ADMINISTRADOR', 'FIRMA SUP. CAMPO'].map(v => ({ v, s: T.head })); heights[4] = 29;
  const W = c => XLSX_MINI.colPxOf({ cols }, c);
  const lg = logoImg(0, 0, 150, 84); if (lg) { lg.dx = Math.max(2, (W(0) + W(1) - lg.w) / 2); lg.dy = Math.max(2, ((23.5 + 44.5) / 0.75 - lg.h) / 2); images.push(lg); }
  const sigs = {};
  for (const k of ['gen', 'campo']) { const f = i.firmas[k]; if (f) sigs[k] = await shrink(await cropSig(f.img), 360, 180, true); }
  const hs = [...i.hallazgos].sort((a, b) => (a.fecha || i.fecha).localeCompare(b.fecha || i.fecha));
  let r = 5; const groups = [];
  const lines = (t, w) => String(t || '').split('\n').reduce((n, ln) => n + Math.max(1, Math.ceil(ln.length / w)), 0);
  for (const h of hs) {
    const fd = h.fecha || i.fecha;
    if (!groups.length || groups[groups.length - 1].d !== fd) groups.push({ d: fd, a: r, b: r }); else groups[groups.length - 1].b = r;
    const parts = [h.accion]; if (h.resp) parts.push('Responsable: ' + h.resp); if (h.entregable) parts.push('Entregable: ' + h.entregable);
    if (h.estado === 'cerrado') parts.push(`Cerrado el ${fmtD(h.fcerrado || h.fcierre)}${h.cierreNota ? ': ' + h.cierreNota : ''}`);
    if ((h.cierreDocs || []).length) parts.push('Soporte de cierre: ' + h.cierreDocs.map(d => d.name).join(', '));
    const acc = parts.filter(Boolean).join('\n');
    rows[r] = [{ v: '', s: T.date }, { v: h.lote, s: T.ctr }, { v: h.desc, s: T.txt }, { v: '', s: T.txt }, { v: acc, s: T.txt }, { v: h.fcierre, s: T.f, t: 'd' }, { v: '', s: T.box }, { v: '', s: T.box }];
    let hpt = Math.max(lines(h.desc, 58), lines(acc, 27)) * 14.5 + 14;
    const fotos = h.fotos.slice(0, 3);
    if (fotos.length) {
      const n = fotos.length, gap = 8, cellH = 200, slotW = Math.floor((W(3) - gap * (n + 1)) / n); let x0 = gap, maxH = 0;
      for (const id of fotos) { const p = await getPhoto(id); const im = p && await shrink(p.d, 900, 900); if (!im) continue; const k = Math.min(slotW / im.w, cellH / im.h); const w = Math.floor(im.w * k), hh = Math.floor(im.h * k); images.push({ c: 3, r, dx: x0 + (slotW - w) / 2, dy: gap, w, h: hh, data: im.data, ext: 'jpeg' }); x0 += slotW + gap; maxH = Math.max(maxH, hh); }
      hpt = Math.max(hpt, Math.ceil((maxH + gap * 2) * 0.75));
    }
    hpt = Math.min(409, Math.max(hpt, 74.25)); heights[r] = hpt;
    const rowPx = Math.round(hpt / 0.75);
    for (const [k, c] of [['gen', 6], ['campo', 7]]) { const im = sigs[k]; if (!im) continue; const cw = W(c); const sc = Math.min((cw - 10) / im.w, Math.min(80, rowPx - 10) / im.h); const w = Math.floor(im.w * sc), hh = Math.floor(im.h * sc); images.push({ c, r, dx: (cw - w) / 2, dy: (rowPx - hh) / 2, w, h: hh, data: im.data, ext: 'png' }); }
    r++;
  }
  if (!hs.length) { groups.push({ d: i.fecha, a: r, b: r }); rows[r] = [{ v: '', s: T.date }, { v: i.lotes, s: T.ctr }, { v: 'Sin hallazgos en el recorrido.', s: T.txt }, { v: '', s: T.txt }, { v: '', s: T.txt }, { v: '', s: T.f }, { v: '', s: T.box }, { v: '', s: T.box }]; heights[r] = 74.25; r++; }
  // Fecha combinada por día, con los bordes del formato (arriba / medio / abajo)
  for (const g of groups) {
    rows[g.a][0] = { v: g.d, s: g.a === g.b ? T.date : T.dTop, t: 'd' };
    for (let k = g.a + 1; k <= g.b; k++) rows[k][0] = { v: '', s: k === g.b ? T.dBot : T.dMid };
    if (g.b > g.a) merges.push(`A${g.a + 1}:A${g.b + 1}`);
  }
  // Filas en blanco con bordes hasta la fila 24, como el formato
  while (r < 24) { rows[r] = [...Array(6).fill({ v: '', s: T.txt }).map((c, k) => ({ v: '', s: k === 1 ? T.ctr : T.txt })), { v: '', s: T.box }, { v: '', s: T.box }]; r++; }
  return { name: name || String(i.semana), cols, rows, heights, merges, images, raw: {
    view: `<sheetView ${name ? '' : 'tabSelected="1" '}view="pageBreakPreview" zoomScale="85" zoomScaleNormal="100" zoomScaleSheetLayoutView="85" workbookViewId="0"><selection activeCell="C2" sqref="C2:H2"/>`,
    fmt: '<sheetFormatPr baseColWidth="10" defaultRowHeight="14.5"/>',
    page: '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/><pageSetup paperSize="9" scale="48" orientation="portrait"/>' } };
}
async function xlsOne(i) {
  toast('Generando Excel…');
  const out = XLSX_MINI.build([await informeSheet(i)], { title: 'Informe semanal ' + i.semana, author: i.supGen || '' }, window.TPL_XLSX || {});
  await saveFile(`Informe_semanal_Sem${i.semana}_${i.fecha}.xlsx`, out, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
async function xlsAll() {
  toast('Generando consolidado…');
  // Mismo estilo del formato guía (s=5 encabezado, 2 texto, 3 centrado, 6 fecha, 4 negrita, 12/13 títulos, 1 caja)
  const T = { head: 5, txt: 2, ctr: 3, date: 6, bold: 4, title: 12, sub: 13, box: 1 };
  const { ins, hs } = dashData();
  const per = { '1': 'esta semana', '4': 'últimas 4 semanas', '13': 'último trimestre', all: 'todo el historial' }[S.dash.per];
  const pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '—';
  const tot = hs.length, cer = hs.filter(x => x.h.estado === 'cerrado').length, ven = hs.filter(x => vencido(x.h)).length;
  const r1 = [[{ v: '', s: T.title }, { v: String(S.cfg.finca || '').toUpperCase(), s: T.title }, ...Array(6).fill({ v: '', s: T.title })], [{ v: '', s: T.title }, { v: `CONSOLIDADO DE INSPECCIONES · ${per}`.toUpperCase(), s: T.sub }, ...Array(6).fill({ v: '', s: T.sub })], []];
  r1.push(['HALLAZGOS', 'CERRADOS', 'PENDIENTES', 'VENCIDOS', '% CIERRE', 'INSPECCIONES', 'CUMPLIMIENTO PROM.'].map(v => ({ v, s: T.head })));
  const cs = ins.map(cumpl).filter(v => v !== null);
  r1.push([tot, cer, tot - cer, ven, pc(cer, tot), ins.length, cs.length ? Math.round(cs.reduce((a, b) => a + b, 0) / cs.length * 100) + '%' : '—'].map(v => ({ v, s: T.ctr })));
  r1.push([]);
  r1.push(['LOTE', 'HALLAZGOS', 'ABIERTOS', 'EN PROCESO', 'CERRADOS', 'VENCIDOS', '% CIERRE'].map(v => ({ v, s: T.head })));
  [...new Set(hs.map(z => loteKey(z.h.lote)))].sort(natCmp).forEach(v => { const x = hs.filter(z => loteKey(z.h.lote) === v); const c = x.filter(z => z.h.estado === 'cerrado').length; r1.push([{ v, s: T.bold }, ...[x.length, x.filter(z => z.h.estado === 'abierto' && !vencido(z.h)).length, x.filter(z => z.h.estado === 'proceso' && !vencido(z.h)).length, c, x.filter(z => vencido(z.h)).length, pc(c, x.length)].map(n => ({ v: n, s: T.ctr }))]); });
  r1.push([]); r1.push(['LABOR', 'HALLAZGOS', 'PENDIENTES', 'CERRADOS'].map(v => ({ v, s: T.head })));
  CAT.forEach(c => { const x = hs.filter(z => z.h.cat === c.id); if (x.length) r1.push([{ v: c.n, s: T.bold }, ...[x.length, x.filter(z => z.h.estado !== 'cerrado').length, x.filter(z => z.h.estado === 'cerrado').length].map(n => ({ v: n, s: T.ctr }))]); });
  const H = ['SEMANA', 'FECHA', 'LOTE', 'LABOR', 'PUNTO', 'HALLAZGO', 'SEVERIDAD', 'ACCIÓN ACORDADA', 'ENTREGABLE', 'RESPONSABLE', 'FECHA CIERRE', 'ESTADO', 'DÍAS VENCIDO', 'FECHA CERRADO', 'SOPORTE DE CIERRE', 'SUP. CAMPO'];
  const r2 = [H.map(v => ({ v, s: T.head }))];
  [...hs].sort((a, b) => (a.h.fecha || a.i.fecha).localeCompare(b.h.fecha || b.i.fecha)).forEach(({ h, i }) => r2.push([{ v: +i.semana || '', s: T.ctr }, { v: h.fecha || i.fecha, s: T.date, t: 'd' }, { v: h.lote, s: T.ctr }, { v: CATN[h.cat] || '', s: T.txt }, { v: ITEM[h.item] ? ITEM[h.item].n : '', s: T.txt }, { v: h.desc, s: T.txt }, { v: SEV[h.sev] || '', s: T.ctr }, { v: h.accion, s: T.txt }, { v: h.entregable, s: T.txt }, { v: h.resp, s: T.txt }, { v: h.fcierre, s: T.date, t: 'd' }, { v: estTxt(h), s: T.bold }, { v: vencido(h) ? daysBetween(h.fcierre, today()) : '', s: T.ctr }, { v: h.fcerrado, s: T.date, t: 'd' }, { v: [(h.cierreFotos || []).length ? (h.cierreFotos.length + ' foto(s)') : '', ...(h.cierreDocs || []).map(d => d.name)].filter(Boolean).join(', '), s: T.txt }, { v: i.supCampo, s: T.txt }]));
  const r3 = [['SEMANA', 'FECHA', 'LOTES', 'ADMINISTRADOR', 'SUP. CAMPO', '% CUMPLIMIENTO', 'HALLAZGOS', 'PENDIENTES', 'ESTADO', 'PESTAÑA DEL INFORME'].map(v => ({ v, s: T.head }))];
  const sorted = [...ins].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const used = new Set(['Resumen', 'Hallazgos', 'Inspecciones']); const tabName = i => { let n = 'Sem ' + i.semana, k = 2; while (used.has(n)) n = `Sem ${i.semana} (${k++})`; used.add(n); return n; };
  const tabs = [];
  for (const i of sorted) { const n = tabName(i); tabs.push(await informeSheet(i, n)); r3.push([{ v: +i.semana || '', s: T.ctr }, { v: i.fecha, s: T.date, t: 'd' }, { v: i.lotes, s: T.txt }, { v: i.supGen, s: T.txt }, { v: i.supCampo, s: T.txt }, { v: pctTxt(cumpl(i)), s: T.ctr }, { v: i.hallazgos.length, s: T.ctr }, { v: i.hallazgos.filter(h => h.estado !== 'cerrado').length, s: T.ctr }, { v: i.estado === 'firmada' ? 'Firmada' : 'Borrador', s: T.bold }, { v: n, s: T.ctr }]); }
  const lg = logoImg(0, 0, 200, 80);
  const sheets = [
    { name: 'Resumen', cols: [30, 14, 14, 14, 14, 14, 18, 4], rows: r1, merges: ['A1:A2', 'B1:G1', 'B2:G2'], heights: { 0: 32, 1: 32, 4: 24 }, images: lg ? [lg] : [], landscape: false },
    { name: 'Hallazgos', cols: [9, 11, 9, 20, 26, 46, 11, 42, 26, 20, 12, 12, 10, 12, 28, 20], rows: r2, freeze: 1, filter: `A1:P${Math.max(2, r2.length)}` },
    { name: 'Inspecciones', cols: [9, 11, 16, 22, 22, 14, 11, 11, 11, 18], rows: r3, freeze: 1, filter: `A1:J${Math.max(2, r3.length)}` },
    ...tabs,
  ];
  const out = XLSX_MINI.build(sheets, { title: 'Consolidado de inspecciones', author: S.cfg.finca }, window.TPL_XLSX || {});
  await saveFile(`Consolidado_inspecciones_${today()}.xlsx`, out, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}

/* ---------------- Copias de seguridad ---------------- */
const toB64 = u => { let s = ''; for (let k = 0; k < u.length; k += 0x8000) s += String.fromCharCode.apply(null, u.subarray(k, k + 0x8000)); return btoa(s); };
const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
// Copia v2: todos los registros descifrados y vueltos a cifrar con una clave de copia (PBKDF2 + AES-GCM).
function backup() {
  openSheet('Copia de seguridad', `<p>La copia queda cifrada. Elige una clave para abrirla después (mínimo 8 caracteres). Guárdala: sin ella la copia no se puede restaurar.</p><label class="f"><span>Clave de la copia</span><input type="password" id="bk1" autocomplete="new-password"></label><label class="f"><span>Repite la clave</span><input type="password" id="bk2" autocomplete="new-password"></label><button class="btn block" id="bkGo">${ic('down')} Crear copia</button>`, sh => {
    $('#bkGo', sh).onclick = async () => {
      const a = $('#bk1', sh).value, b = $('#bk2', sh).value;
      if (a.length < 8 || a !== b) { toast('La clave debe tener 8 caracteres o más y coincidir'); return; }
      $('#bkGo', sh).textContent = 'Cifrando…';
      const recs = []; for (const k of await DB.keys('recs')) { try { recs.push([k, await Vault.load(k)]); } catch (e) { } }
      const salt = crypto.getRandomValues(new Uint8Array(16)); const key = await Vault.derive(a, salt, Vault.ITER);
      const e = await Vault.enc(recs, key);
      const out = JSON.stringify({ app: 'frutesa-inspeccion', v: 2, fecha: new Date().toISOString(), n: recs.filter(r => String(r[0]).startsWith('insp:')).length, salt: toB64(salt), iter: Vault.ITER, iv: toB64(e.iv), ct: toB64(e.ct) });
      closeSheet(); await saveFile(`Copia_inspecciones_${today()}.json`, out, 'application/json');
    };
  });
}
async function restore(file) {
  let j; try { j = JSON.parse(await file.text()); } catch (e) { toast('Archivo no válido'); return; }
  if (!j || j.app !== 'frutesa-inspeccion' || !(j.v === 2 ? j.ct : Array.isArray(j.recs))) { toast('No es una copia de esta app'); return; }
  const n = j.v === 2 ? j.n : j.recs.filter(r => String(r[0]).startsWith('insp:')).length;
  openSheet('Restaurar copia', `<p>La copia tiene ${esc(n)} inspecciones del ${esc(new Date(j.fecha).toLocaleDateString('es-CO'))}. Reemplazará los datos actuales de este celular.</p><label class="f"><span>${j.v === 2 ? 'Clave de la copia' : 'PIN con que se hizo la copia'}</span><input type="password" id="rPin" autocomplete="off"></label><button class="btn block danger" id="rGo">Restaurar y reemplazar</button>`, sh => {
    $('#rGo', sh).onclick = async () => {
      const pw = $('#rPin', sh).value; let items;
      try {
        if (j.v === 2) { const key = await Vault.derive(pw, fromB64(j.salt), j.iter); items = await Vault.dec({ iv: fromB64(j.iv), ct: fromB64(j.ct) }, key); }
        else { const key = await Vault.derive(pw, fromB64(j.vault.salt), j.vault.iter); await Vault.dec({ iv: fromB64(j.vault.check[0]), ct: fromB64(j.vault.check[1]) }, key); items = []; for (const [k, iv, ct] of j.recs) items.push([k, await Vault.dec({ iv: fromB64(iv), ct: fromB64(ct) }, key)]); }
      } catch (e) { toast('Clave incorrecta para esta copia'); return; }
      await DB.clear('recs');
      for (const [k, o] of items) await Vault.save(k, o);
      await DB.put('meta', 'init', { t: Date.now(), v: 2 });
      closeSheet(); await loadAll(); toast('Copia restaurada');
    };
  });
}

/* ---------------- Acciones (delegación) ---------------- */
const A = {
  closeSheet, newInsp,
  goList: () => go('inspecciones'),
  openI: b => go('insp-' + b.dataset.i),
  openH: b => { const i = S.insps.get(b.dataset.i); const h = i && i.hallazgos.find(x => x.id === b.dataset.h); if (h) hallSheet(i, h); },
  dper: b => { S.dash.per = b.dataset.v; render(); },
  hest: b => { S.hf.est = b.dataset.v; render(); },
  step: b => { S.step = +b.dataset.v; render(); },
  ck: b => { const i = S.cur; if (i.estado === 'firmada') return; const k = b.dataset.k, v = b.dataset.v; const c = i.check[k] || (i.check[k] = { r: '', n: '' }); c.r = c.r === v ? '' : v; S.openCat = ITEM[k].cat; saveInsp(i); render(); if (c.r === 'nc' && !i.hallazgos.some(h => h.item === k)) setTimeout(() => { const n = document.getElementById('n_' + k); if (n) n.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 50); },
  allC: () => { const i = S.cur; for (const k in i.check) if (!i.check[k].r) i.check[k].r = 'c'; saveInsp(i); render(); },
  addH: b => hallSheet(S.cur, null, b.dataset.k || ''),
  sigClr: b => pads[b.dataset.k] && pads[b.dataset.k].clear(),
  sigOk: async b => {
    const i = S.cur, k = b.dataset.k, p = pads[k]; if (!p || !p.dirty) { toast('Primero firme en el recuadro'); return; }
    const nm = k === 'gen' ? i.supGen : i.supCampo; if (!nm) { toast(k === 'gen' ? 'Escribe el nombre del administrador en Datos' : 'Escribe el nombre del supervisor de campo en Datos'); return; }
    const s = p.png(); i.firmas[k] = { img: s.img, t: Date.now(), nombre: nm };
    if (i.firmas.gen && i.firmas.campo) { i.estado = 'firmada'; i.huella = await huella(i); [i.supGen].forEach(n => n && !S.cfg.supGen.includes(n) && S.cfg.supGen.push(n)); [i.supCampo].forEach(n => n && !S.cfg.supCampo.includes(n) && S.cfg.supCampo.push(n)); saveCfg(); toast('Inspección firmada y bloqueada'); }
    else toast('Firma guardada');
    saveInsp(i, true); render();
  },
  unsign: b => { const i = S.cur; i.firmas[b.dataset.k] = null; i.estado = 'borrador'; i.huella = ''; saveInsp(i, true); render(); },
  reopen: async () => { if (!await ask('Al reabrir se borran las dos firmas y habrá que firmar de nuevo.', 'Reabrir')) return; const i = S.cur; i.firmas = { gen: null, campo: null }; i.estado = 'borrador'; i.huella = ''; saveInsp(i, true); render(); },
  delInsp: async () => { if (!await ask('¿Eliminar esta inspección y todas sus fotos? No se puede deshacer.', 'Eliminar', true)) return; const i = S.cur; i.hallazgos.forEach(h => { [...h.fotos, ...(h.cierreFotos || [])].forEach(delPhoto); (h.cierreDocs || []).forEach(d => DB.del('recs', 'doc:' + d.id)); }); S.insps.delete(i.id); await DB.del('recs', 'insp:' + i.id); S.cur = null; go('inspecciones'); toast('Inspección eliminada'); },
  xlsOne: () => xlsOne(S.cur).catch(e => { console.error(e); toast('No se pudo generar el Excel'); }),
  xlsAll: () => xlsAll().catch(e => { console.error(e); toast('No se pudo generar el Excel'); }),
  addTag: b => { const key = b.dataset.key; const inp = $('#add_' + key); const v = inp.value.trim(); if (v && !S.cfg[key].includes(v)) { S.cfg[key].push(v); saveCfg(); render(); } },
  rmTag: b => { S.cfg[b.dataset.key].splice(+b.dataset.k, 1); saveCfg(); render(); },
  addSec: () => { S.cfg.sectores.push({ id: uid(), n: 'Sector ' + (S.cfg.sectores.length + 1), lotes: '' }); saveCfg(); render(); },
  rmSec: async b => { const s = S.cfg.sectores[+b.dataset.k]; const used = [...S.insps.values()].some(i => i.sector === s.id); if (used && !await ask(`El ${s.n} tiene inspecciones. Si lo quitas aparecerán como "Sin sector".`, 'Quitar')) return; S.cfg.sectores.splice(+b.dataset.k, 1); saveCfg(); render(); },
  backup: () => backup(),
  rmDemo: async () => { if (!await ask('¿Quitar las inspecciones de ejemplo?', 'Quitar')) return; for (const i of [...S.insps.values()].filter(x => x.demo)) { S.insps.delete(i.id); await DB.del('recs', 'insp:' + i.id); } S.cfg.sectores = S.cfg.sectores.filter(x => !/\(ejemplo\)$/.test(x.n) || [...S.insps.values()].some(i => i.sector === x.id)); await saveCfg(); render(); toast('Ejemplos eliminados'); },
  wipe: async () => { if (!await ask('Se borrarán TODAS las inspecciones y fotos de este celular. Haz una copia antes si la necesitas.', 'Borrar todo', true)) return; await DB.clear('recs'); await DB.clear('meta'); Vault.key = null; S.insps.clear(); location.hash = ""; boot(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const f = A[b.dataset.a]; if (f) { e.preventDefault(); f(b, e); } });
document.addEventListener('input', e => {
  const t = e.target; if (!Vault.key) return;
  if (t.dataset.b && S.cur && S.cur.estado !== 'firmada') { const i = S.cur; i[t.dataset.b] = t.type === 'number' ? (+t.value || '') : t.value; if (t.dataset.b === 'fecha') { const w = isoWeek(t.value); i.semana = w.w; i.anio = w.y; const s = $('#fSem'); if (s) s.value = w.w; } saveInsp(i); }
  else if (t.dataset.ckn && S.cur) { S.cur.check[t.dataset.ckn].n = t.value; saveInsp(S.cur); }
  else if (t.dataset.c) { S.cfg[t.dataset.c] = t.value; clearTimeout(t._t); t._t = setTimeout(saveCfg, 400); }
  else if (t.dataset.sec) { S.cfg.sectores[+t.dataset.sec][t.dataset.f] = t.value; clearTimeout(t._t); t._t = setTimeout(saveCfg, 400); }
  else if (t.id === 'hq') { S.hf.q = t.value; clearTimeout(t._t); t._t = setTimeout(() => { render(); const q = $('#hq'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 250); }
});
document.addEventListener('change', e => {
  const t = e.target; if (!Vault.key) return;
  if (t.id === 'fSecN' && S.cur) { S.cur.sector = sectorId(t.value); saveInsp(S.cur); render(); }
  else if (t.id === 'fLotes' && S.cur) { rememberLote(t.value); }
  else if (t.id === 'dsec') { S.dash.sec = t.value; render(); }
  else if (t.id === 'hsec') { S.hf.sec = t.value; render(); }
  else if (t.id === 'restore' && t.files && t.files[0]) { restore(t.files[0]); t.value = ''; }
  else if (t.dataset.c || t.dataset.sec) saveCfg();
});
document.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('cat') && d.open) S.openCat = d.dataset.cat; }, true);

/* ---------------- Arranque ---------------- */
async function start() {
  if (!window.crypto || !crypto.subtle) { $('#app').innerHTML = '<div class="lock"><div class="box"><h1>Navegador no compatible</h1><p>Abre la app desde Chrome o Safari actualizados (se requiere conexión segura HTTPS para el cifrado).</p></div></div>'; return; }
  S.storeOk = await DB.open();
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.claude) { try { navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { } }
  boot();
}
start();
}
