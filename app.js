/* OBRAS Q – aplicación web (JavaScript) */
(function () {
'use strict';

/* ================= Configuración y utilidades ================= */
const CFG = Object.assign({
  API_URL: '',
  FOTO_URL: 'https://drive.google.com/thumbnail?id={id}&sz=w1600',
  ARCHIVO_URL: 'https://drive.google.com/file/d/{id}/view',
  PLAZO_DIAS: 2
}, window.OBRASQ_CONFIG || {});

const TIPOS = ['Vereda', 'Pista / asfalto', 'Calidad de acabado', 'Compactación', 'Señalización', 'Limpieza de zona', 'Buzón / tapa', 'Poste / retenida', 'Otro'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIA = 864e5;

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const hora = (d) => pad(d.getHours()) + ':' + pad(d.getMinutes());
function fD(iso) { if (!iso) return ''; const d = new Date(iso); return d.getDate() + ' ' + MESES[d.getMonth()]; }
function fDT(iso) { if (!iso) return ''; const d = new Date(iso); return fD(iso) + ' · ' + hora(d); }
function fDTy(iso) { if (!iso) return ''; const d = new Date(iso); return d.getDate() + ' ' + MESES[d.getMonth()] + ' ' + d.getFullYear() + ', ' + hora(d); }
function fNum(iso) { const d = iso ? new Date(iso) : new Date(); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + hora(d); }
const mismoDia = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const fotoUrl = (id) => id ? CFG.FOTO_URL.replace('{id}', encodeURIComponent(id)) : '';
const archivoUrl = (id) => CFG.ARCHIVO_URL.replace('{id}', encodeURIComponent(id));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const corto = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; };
const iniciales = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

function guardarLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin espacio */ } }
function leerLS(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }

const ICON = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  chart: '<path d="M5 20V12M10 20V6M15 20v-9M20 20V9"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c2 .8 3 2.6 3 5.2"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  camera: '<path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.5z"/><circle cx="12" cy="13" r="3.5"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  pin: '<path d="M12 22s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'
};
const ic = (n) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + '</svg>';

/* ================= Estado ================= */
const S = {
  token: leerLS('oq.token', null),
  user: leerLS('oq.user', null),
  obs: leerLS('oq.obs', null),
  obsT: 0,
  empresas: null,
  reg: leerLS('oq.borrador', null),
  des: null,
  det: null,
  f: { q: '', distrito: '', estado: 'abiertas', empresa: '', mias: true },
  rep: { periodo: '', empresa: '' },
  hist: 'todas',
  mapDistrito: '',
  mapSel: null,
  sols: null,
  usuarios: null,
  cola: 0,
  instalar: null,
  despues: null,
  renderN: 0
};

/* ================= UI básica ================= */
let toastT;
function toast(msg, ms) {
  let t = document.querySelector('.toast');
  if (t) t.remove();
  t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t);
  clearTimeout(toastT); toastT = setTimeout(() => t.remove(), ms || 3800);
}
let cargas = 0;
function carga(on) {
  cargas += on ? 1 : -1;
  let l = document.querySelector('.loading');
  if (cargas > 0 && !l) { l = document.createElement('div'); l.className = 'loading'; l.innerHTML = '<div class="spin" role="progressbar" aria-label="Cargando"></div>'; document.body.appendChild(l); }
  if (cargas <= 0) { cargas = 0; if (l) l.remove(); }
}
async function conCarga(fn) { carga(true); try { return await fn(); } finally { carga(false); } }

/* ================= API ================= */
function apiConfigurada() { return CFG.API_URL && !/PEGA/i.test(CFG.API_URL); }

async function api(accion, datos) {
  if (!apiConfigurada()) throw new Error('La app aún no está conectada. Falta pegar el enlace de Apps Script en config.js.');
  let r;
  try {
    r = await fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ accion: accion, datos: datos || {}, token: S.token }), redirect: 'follow' });
  } catch (e) {
    const err = new Error('Sin conexión. Revisa tu internet e inténtalo de nuevo.'); err.offline = true; throw err;
  }
  let j;
  try { j = await r.json(); } catch (e) { throw new Error('El servidor no respondió como se esperaba (' + r.status + '). Revisa que la implementación de Apps Script tenga acceso "Cualquier persona".'); }
  if (!j.ok) {
    if (j.error === 'SESION') { cerrarSesionLocal(); toast('Tu sesión venció. Ingresa de nuevo.'); go('#login'); const e = new Error('Tu sesión venció.'); e.sesion = true; throw e; }
    throw new Error(j.error);
  }
  return j.data;
}

function guardarSesion(r) {
  S.token = r.token; S.user = r.usuario;
  guardarLS('oq.token', S.token); guardarLS('oq.user', S.user);
}
function cerrarSesionLocal() {
  S.token = null; S.user = null; S.obs = null; S.sols = null; S.usuarios = null;
  ['oq.token', 'oq.user', 'oq.obs'].forEach((k) => { try { localStorage.removeItem(k); } catch (e) { /* nada */ } });
}

async function cargarObs(forzar) {
  if (!forzar && S.obs && Date.now() - S.obsT < 30000) return S.obs;
  try {
    S.obs = await api('listarObservaciones');
    S.obsT = Date.now();
    S.tg = null;
    guardarLS('oq.obs', S.obs);
  } catch (e) {
    if (e.offline && S.obs) { toast('Sin conexión: se muestran los últimos datos guardados.'); return S.obs; }
    throw e;
  }
  return S.obs;
}
function invalidarObs() { S.obsT = 0; }

async function cargarEmpresas() {
  if (S.empresas) return S.empresas;
  try { S.empresas = await api('empresas'); guardarLS('oq.empresas', S.empresas); }
  catch (e) { S.empresas = leerLS('oq.empresas', ['PLUZ', 'ALFACO', 'ARCE', 'COBRA', 'CREC 10', 'DOMINION', 'INMEL', 'LARI', 'PA PERU', 'PERT']); }
  return S.empresas;
}

/* ================= Cola sin conexión (IndexedDB) ================= */
const Cola = {
  db: null,
  abrir() {
    return new Promise((res, rej) => {
      if (this.db) return res(this.db);
      const r = indexedDB.open('obrasq', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('cola', { keyPath: 'clienteId' });
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async tx(modo, fn) {
    const db = await this.abrir();
    return new Promise((res, rej) => {
      const t = db.transaction('cola', modo); const st = t.objectStore('cola'); let out;
      const q = fn(st); if (q) q.onsuccess = () => { out = q.result; };
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error);
    });
  },
  poner(x) { return this.tx('readwrite', (st) => st.put(x)); },
  todos() { return this.tx('readonly', (st) => st.getAll()).then((x) => x || []); },
  quitar(id) { return this.tx('readwrite', (st) => st.delete(id)); }
};
async function contarCola() { try { S.cola = (await Cola.todos()).length; } catch (e) { S.cola = 0; } return S.cola; }

let sincronizando = false;
async function sincronizarCola(avisar) {
  if (sincronizando || !S.token) return;
  sincronizando = true;
  let ok = 0, fallos = 0;
  try {
    const items = await Cola.todos();
    for (const it of items) {
      try { await api(it.accion, it.datos); await Cola.quitar(it.clienteId); ok++; }
      catch (e) {
        if (e.offline || e.sesion) break;
        it.error = e.message; await Cola.poner(it); fallos++;
      }
    }
  } catch (e) { /* sin IndexedDB */ }
  sincronizando = false;
  await contarCola();
  if (ok) { invalidarObs(); toast(ok === 1 ? 'Se sincronizó 1 registro guardado en el celular.' : 'Se sincronizaron ' + ok + ' registros guardados en el celular.'); }
  else if (avisar && !fallos) toast(S.cola ? 'Aún sin conexión. Se enviará cuando vuelva el internet.' : 'No hay registros pendientes de envío.');
  if (fallos) toast('Hay registros que no se pudieron enviar. Revísalos en el menú de tu cuenta.');
  if (ok || fallos) render();
}

/* ================= Fotos, cámara y GPS ================= */
function gps(ms) {
  return new Promise((res) => {
    if (!navigator.geolocation) return res(null);
    let listo = false;
    const fin = (v) => { if (!listo) { listo = true; res(v); } };
    setTimeout(() => fin(null), ms || 10000);
    try {
      navigator.geolocation.getCurrentPosition((p) => fin({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), acc: Math.round(p.coords.accuracy) }),
        () => fin(null), { enableHighAccuracy: true, timeout: ms || 10000, maximumAge: 20000 });
    } catch (e) { fin(null); }
  });
}

function abrirCamara(opts) {
  opts = opts || {};
  return new Promise((resolve) => {
    const m = document.createElement('div');
    m.className = 'cam'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Cámara');
    document.body.appendChild(m);
    let stream = null;
    const cerrar = (r) => { if (stream) stream.getTracks().forEach((t) => t.stop()); m.remove(); resolve(r); };
    const tp = '<div class="tp"><b>' + esc(opts.titulo || 'Tomar foto') + '</b><button class="x" data-c="x" aria-label="Cerrar">✕</button></div>';
    const alterno = () => {
      m.innerHTML = '<div class="vf" style="display:flex">' + tp + '<div class="fb">' +
        (opts.ref ? '<p><b style="color:#fff">Encuadra igual que esta foto:</b> mismo lado, mismo ángulo y misma distancia.</p><div class="photo"><img src="' + esc(opts.ref) + '" alt="Foto de referencia"></div>' : '<p>Toma la foto en el momento. La app sellará la fecha, la hora y la ubicación.</p>') +
        '<label class="btn cta" for="cam-in">' + ic('camera') + ' Abrir cámara</label><input class="vis" id="cam-in" type="file" accept="image/*" capture="environment"></div></div>';
      m.querySelector('[data-c=x]').onclick = () => cerrar(null);
      m.querySelector('#cam-in').onchange = (ev) => {
        const f = ev.target.files[0]; if (!f) return;
        const url = URL.createObjectURL(f); const img = new Image();
        img.onload = () => cerrar({ fuente: img, url: url, vivo: false, fecha: new Date(), modificado: f.lastModified ? new Date(f.lastModified) : null });
        img.onerror = () => toast('No se pudo leer la foto.');
        img.src = url;
      };
    };
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) return alterno();
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } }, audio: false }).then((s) => {
      stream = s;
      m.innerHTML = '<div class="vf">' + tp + '<video autoplay playsinline muted></video>' + (opts.ref ? '<img class="ghost" src="' + esc(opts.ref) + '" alt="" style="opacity:.4">' : '') + '</div>' +
        '<div class="ctl">' + (opts.ref ? '<label class="op" for="g-op">Foto anterior <input type="range" id="g-op" min="0" max="90" value="40"></label>' : '') +
        '<button class="sh" data-c="s" aria-label="Tomar foto"></button></div>';
      const v = m.querySelector('video'); v.srcObject = s;
      m.querySelector('[data-c=x]').onclick = () => cerrar(null);
      const op = m.querySelector('#g-op'); if (op) op.oninput = () => { m.querySelector('.ghost').style.opacity = op.value / 100; };
      m.querySelector('[data-c=s]').onclick = () => {
        if (!v.videoWidth) return;
        const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
        c.getContext('2d').drawImage(v, 0, 0);
        cerrar({ fuente: c, vivo: true, fecha: new Date() });
      };
    }).catch(alterno);
  });
}

function sellarFoto(shot, lineas) {
  const sw = shot.fuente.naturalWidth || shot.fuente.width, sh = shot.fuente.naturalHeight || shot.fuente.height;
  const sc = Math.min(1, 1280 / Math.max(sw, sh));
  const c = document.createElement('canvas'); c.width = Math.round(sw * sc); c.height = Math.round(sh * sc);
  const g = c.getContext('2d'); g.drawImage(shot.fuente, 0, 0, c.width, c.height);
  const w = c.width, fs = Math.max(14, Math.round(w * 0.028)), padd = Math.round(fs * 0.7);
  g.font = '600 ' + fs + 'px Inter, Arial, sans-serif';
  const anchoTxt = Math.max.apply(null, lineas.map((l) => g.measureText(l).width));
  const bw = Math.min(w - padd * 2, anchoTxt + padd * 2), bh = lineas.length * fs * 1.3 + padd * 1.2;
  const x = w - bw - padd, y = c.height - bh - padd;
  g.fillStyle = 'rgba(255,255,255,0.92)';
  if (g.roundRect) { g.beginPath(); g.roundRect(x, y, bw, bh, fs * 0.5); g.fill(); } else g.fillRect(x, y, bw, bh);
  g.fillStyle = '#13254F'; g.textBaseline = 'top';
  lineas.forEach((l, i) => { g.font = (i === 0 ? '700 ' : '600 ') + fs + 'px Inter, Arial, sans-serif'; g.fillText(l, x + padd, y + padd * 0.6 + i * fs * 1.3, bw - padd * 2); });
  if (shot.url) URL.revokeObjectURL(shot.url);
  return c.toDataURL('image/jpeg', 0.72);
}

function leerArchivo(f) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(f); });
}

function cargarScript(src) {
  return new Promise((res, rej) => {
    if (document.querySelector('script[src="' + src + '"]')) return res();
    const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('No se pudo cargar ' + src)); document.head.appendChild(s);
  });
}

/* ================= Estados de observación ================= */
function vis(o) {
  if (o.estado === 'Validada') return 'validada';
  if (o.estado === 'En descargo') return 'descargo';
  if (new Date(o.fechaLimite) < new Date()) return 'vencida';
  return o.estado === 'Rechazada' ? 'rechazada' : 'pendiente';
}
const abierta = (o) => vis(o) !== 'validada';
const porAtender = (o) => ['pendiente', 'rechazada', 'vencida'].indexOf(vis(o)) >= 0;
function estadoBarra(o) {
  const v = vis(o), lim = new Date(o.fechaLimite), ahora = new Date();
  if (v === 'validada') return { c: 'ok', t: 'Cerrada · ' + fD(o.fechaCierre) };
  if (v === 'descargo') return { c: 'info', t: 'En validación' + (o.ultimoDescargo && o.ultimoDescargo.fueraDePlazo ? ' · Fuera de plazo' : '') };
  if (v === 'vencida') { const d = Math.max(1, Math.floor((ahora - lim) / DIA)); return { c: 'bad', t: 'Vencida · ' + d + (d === 1 ? ' día' : ' días') }; }
  if (v === 'rechazada') return { c: 'bad', t: 'Rechazada · Requiere corrección' };
  return { c: 'warn', t: mismoDia(lim, ahora) ? 'Pendiente · Vence hoy' : 'Pendiente · Vence el ' + fD(o.fechaLimite) };
}
function tamGrupo(o) {
  if (!S.tg) { S.tg = {}; (S.obs || []).forEach((x) => { const g = x.grupoId || x.id; S.tg[g] = (S.tg[g] || 0) + 1; }); }
  return S.tg[o.grupoId || o.id] || 1;
}
function tarjetaObs(o, extra) {
  const b = estadoBarra(o);
  const tg = tamGrupo(o);
  return '<button class="card click" data-go="#obs/' + esc(o.id) + '">' +
    '<div class="bar ' + b.c + '">' + esc(b.t) + '</div>' +
    '<h3>' + esc(corto(o.descripcion, 70)) + '</h3>' +
    '<div class="code">' + esc(o.id) + ' · ODM ' + esc(o.odm) + '</div>' +
    '<p class="meta">' + esc(o.empresa) + (o.distrito ? ' · ' + esc(o.distrito) : '') + (o.direccion ? '<br>' + esc(o.direccion) : '') + '</p>' +
    (tg > 1 ? '<p class="meta" style="font-size:13px">Inspección ' + esc(o.grupoId) + ' · ' + tg + ' observaciones</p>' : '') +
    (extra || '') + '</button>';
}
const lista = (arr, vacio) => arr.length ? arr.map((o) => tarjetaObs(o)).join('') : '<div class="empty">' + esc(vacio || 'No hay observaciones aquí.') + '</div>';
const esInspector = () => S.user && (S.user.rol === 'inspector' || S.user.rol === 'admin');
const esAdmin = () => S.user && S.user.rol === 'admin';
const esContratista = () => S.user && S.user.rol === 'contratista';
const misObs = (todas) => esAdmin() ? todas : todas.filter((o) => o.inspectorId === S.user.id);

function cabecera(eyebrow, titulo, sub) {
  return '<div class="head">' + (eyebrow ? '<p class="eyebrow">' + esc(eyebrow) + '</p>' : '') + '<h1>' + titulo + '</h1>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div>';
}
const errorBox = (msg) => '<div class="box bad" role="alert"><b class="t">No se pudo completar</b><p>' + esc(msg) + '</p></div>';

/* ================= Vistas públicas ================= */
function vSinConfig() {
  return cabecera('Configuración', 'Falta conectar la app', 'Abre el archivo <b>config.js</b> y pega el enlace de la implementación de Apps Script en <b>API_URL</b>.') +
    '<div class="box info"><b class="t">¿Dónde está ese enlace?</b><p>En Apps Script: Implementar → Administrar implementaciones → copia la URL de la aplicación web (termina en /exec).</p></div>';
}

function vLogin() {
  return cabecera('Acceso autorizado', 'Hola de nuevo', 'Ingresa con el ID asignado por tu administrador.') +
    '<form novalidate data-form="login" class="head" style="gap:16px">' +
    '<label class="f" for="l-id">ID de acceso<input class="in-t" id="l-id" name="id" autocomplete="username" autocapitalize="characters" placeholder="OQ-INS-0024" required></label>' +
    '<label class="f" for="l-pw">Contraseña<span class="pwd"><input class="in-t" id="l-pw" name="password" type="password" autocomplete="current-password" required><button type="button" data-act="verPw" aria-label="Mostrar contraseña">' + ic('eye') + '</button></span></label>' +
    '<div id="l-err"></div>' +
    '<button class="btn pri" type="submit">Ingresar</button></form>' +
    '<button class="btn sec" data-go="#recuperar">Olvidé mi ID o contraseña</button>' +
    '<div class="box warn"><b class="t">Si no puedes ingresar</b><p>Verifica tu ID y contraseña. Si tu cuenta está pendiente o deshabilitada, contacta al administrador.</p></div>' +
    '<p style="margin:0">¿Es tu primera vez?</p>' +
    '<button class="btn sec" data-go="#solicitar">Solicitar acceso</button>' +
    '<button class="btn sec" data-go="#estado">Consultar mi solicitud</button>';
}

async function vSolicitar() {
  const emp = await cargarEmpresas();
  const d = S.solForm || { perfil: 'Inspector', empresa: '' };
  const e = S.solErr || {};
  return cabecera('Bienvenido a OBRAS Q', Object.keys(e).length ? 'Revisa tus datos' : 'Crea tu cuenta', Object.keys(e).length ? 'Completa los campos indicados para continuar.' : 'Solicita acceso para gestionar la calidad de tus obras.') +
    '<div class="steps">1 Registro → 2 Aprobación → 3 Acceso</div>' +
    '<form novalidate data-form="solicitar" class="head" style="gap:16px">' +
    '<label class="f" for="s-nom">Nombres y apellidos *<input class="in-t' + (e.nombre ? ' err' : '') + '" id="s-nom" name="nombre" autocomplete="name" placeholder="Ingresa tu nombre completo" value="' + esc(d.nombre) + '"></label>' + (e.nombre ? '<div class="ferr">' + e.nombre + '</div>' : '') +
    '<label class="f" for="s-cor">Correo corporativo *<input class="in-t' + (e.correo ? ' err' : '') + '" id="s-cor" name="correo" type="email" inputmode="email" autocomplete="email" placeholder="Ingresa tu correo" value="' + esc(d.correo) + '"></label>' + (e.correo ? '<div class="ferr">' + e.correo + '</div>' : '') +
    '<label class="f" for="s-emp">Empresa *<select class="in-t' + (e.empresa ? ' err' : '') + '" id="s-emp" name="empresa"><option value="">Selecciona tu empresa</option>' + emp.map((x) => '<option' + (x === d.empresa ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></label>' + (e.empresa ? '<div class="ferr">' + e.empresa + '</div>' : '') +
    '<label class="f" for="s-per">Perfil solicitado *<select class="in-t" id="s-per" name="perfil">' + ['Inspector', 'Contratista'].map((x) => '<option' + (x === d.perfil ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label>' +
    '<label class="chk"><input type="checkbox" name="acepta" ' + (d.acepta ? 'checked' : '') + '> Acepto el tratamiento de mis datos para la gestión de obras.</label>' + (e.acepta ? '<div class="ferr">' + e.acepta + '</div>' : '') +
    (e.existe ? '<div class="box warn"><b class="t">Ya existe una solicitud</b><p>Si tu correo ya está registrado, consulta el estado o recupera tu acceso.</p></div>' : '<div class="box info"><b class="t">Acceso autorizado</b><p>El administrador revisará tu solicitud. Tu ID se generará después de aprobarla.</p></div>') +
    (e.general ? errorBox(e.general) : '') +
    '<button class="btn pri" type="submit">' + (Object.keys(e).length ? 'Corregir y enviar' : 'Solicitar acceso') + '</button></form>' +
    (e.existe ? '<button class="btn sec" data-go="#estado">Consultar mi solicitud</button>' : '<button class="btn sec" data-go="#login">Ya tengo un ID · Iniciar sesión</button>');
}

function tarjetaSolicitud(s) {
  return '<div class="card"><h3>' + esc(s.nombre) + '</h3><p class="meta" style="color:var(--navy)">' + esc(s.correo) + '</p>' +
    '<p class="meta" style="color:var(--navy)">Perfil solicitado · ' + esc(s.perfil) + '<br>Empresa · ' + esc(s.empresa) + '<br>Solicitud · ' + esc(s.sol) + '</p></div>';
}

function vEnviada() {
  const s = S.solicitud;
  if (!s) return vLogin();
  return cabecera('Registro recibido', 'Tu acceso está en revisión', 'Aún no puedes ingresar a las obras.') +
    '<div class="bar warn">Pendiente de aprobación</div>' + tarjetaSolicitud(s) +
    '<div class="box info"><b class="t">¿Qué sigue?</b><p>El administrador confirmará tu perfil y asignará tu ID. Recibirás la respuesta en tu correo.</p></div>' +
    '<button class="btn sec" data-act="consultarEstado">Consultar estado</button><button class="btn sec" data-go="#login">Volver al inicio</button>';
}

async function vEstado() {
  const r = S.estadoRes;
  let res = '';
  if (r && r.estado === 'Pendiente') {
    res = '<div class="bar warn">Pendiente de aprobación</div>' + tarjetaSolicitud(r) + '<div class="box info"><b class="t">¿Qué sigue?</b><p>El administrador confirmará tu perfil y asignará tu ID. Recibirás la respuesta en tu correo.</p></div>';
  } else if (r && r.estado === 'Aprobada') {
    res = '<div class="bar ok">Aprobada · ' + esc(r.usuarioId) + '</div><div class="box ok"><b class="t">Tu acceso fue aprobado</b><p>Te enviamos al correo tu ID y el enlace para crear tu contraseña. Si no lo encuentras, revisa el correo no deseado o usa "Olvidé mi ID o contraseña".</p></div><button class="btn pri" data-go="#login">Iniciar sesión</button>';
  } else if (r && r.estado === 'Rechazada') {
    const emp = await cargarEmpresas();
    return cabecera('Respuesta de solicitud', 'Acceso no aprobado', 'No se ha creado un ID de acceso.') +
      '<div class="bar bad">Requiere corrección</div><div class="box bad"><b class="t">Motivo del administrador</b><p>' + esc(r.motivo) + '</p></div>' +
      '<form novalidate data-form="actualizarSol" class="head" style="gap:16px">' +
      '<label class="f" for="u-emp">Empresa<select class="in-t" id="u-emp" name="empresa"><option value="">Selecciona la empresa correcta</option>' + emp.map((x) => '<option' + (x === r.empresa ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></label>' +
      '<label class="f" for="u-com">Comentario para el administrador<input class="in-t" id="u-com" name="comentario" placeholder="Ingresa información adicional"></label>' +
      '<button class="btn pri" type="submit">Actualizar solicitud</button></form><button class="btn sec" data-act="nuevaSolicitud">Volver al registro</button>';
  }
  return cabecera('Registro', 'Consulta tu solicitud', 'Escribe el correo con el que solicitaste acceso.') +
    '<form novalidate data-form="estado" class="head" style="gap:16px"><label class="f" for="e-cor">Correo<input class="in-t" id="e-cor" name="correo" type="email" inputmode="email" required value="' + esc((r && r.correo) || (S.solicitud && S.solicitud.correo) || '') + '"></label>' +
    '<button class="btn pri" type="submit">Consultar</button></form>' + res +
    '<button class="btn sec" data-go="#login">Volver al inicio</button>';
}

async function vActivar(token, modo) {
  let info;
  try { info = await api('infoToken', { token: token }); }
  catch (e) {
    return cabecera('Enlace', 'Este enlace ya no sirve', '') + errorBox(e.message) + '<button class="btn pri" data-go="#recuperar">Pedir un enlace nuevo</button><button class="btn sec" data-go="#login">Volver al inicio</button>';
  }
  const act = info.activacion;
  return cabecera(act ? 'Solicitud aprobada' : 'Recupera tu acceso', act ? 'Tu cuenta está lista' : 'Crea una nueva contraseña', act ? 'Ahora puedes activar tu acceso a OBRAS Q.' : 'Elige una contraseña nueva para tu ID.') +
    (act ? '<div class="bar ok">Autorizado por el administrador</div>' : '') +
    '<div class="card"><p class="eyebrow" style="color:var(--muted)">Tu ID de acceso</p><div style="font-size:30px;font-weight:700;color:var(--blue)">' + esc(info.id) + '</div>' +
    '<p class="meta" style="color:var(--navy)">' + esc(info.nombre) + ' · ' + esc(rolTxt(info.rol)) + '<br>' + esc(info.empresa) + ' · ' + esc(info.ambito) + '</p></div>' +
    '<form novalidate data-form="definirPw" data-token="' + esc(token) + '" class="head" style="gap:16px">' +
    '<label class="f" for="p1">Crea una contraseña *<span class="pwd"><input class="in-t" id="p1" name="p1" type="password" autocomplete="new-password"><button type="button" data-act="verPw" aria-label="Mostrar contraseña">' + ic('eye') + '</button></span></label>' +
    '<label class="f" for="p2">Confirma tu contraseña *<input class="in-t" id="p2" name="p2" type="password" autocomplete="new-password"></label>' +
    '<p class="meta" style="font-size:14px">Usa 8 o más caracteres e incluye letras y números.</p><div id="p-err"></div>' +
    '<button class="btn pri" type="submit">' + (act ? 'Activar cuenta e ingresar' : 'Guardar e ingresar') + '</button></form>';
}

function vRecuperar() {
  return cabecera('Ayuda de acceso', 'Recupera tu cuenta', 'Te enviaremos instrucciones a tu correo registrado.') +
    '<form novalidate data-form="recuperar" class="head" style="gap:16px"><label class="f" for="r-cor">Correo corporativo<input class="in-t" id="r-cor" name="correo" type="email" inputmode="email" required placeholder="nombre@empresa.com"></label>' +
    '<button class="btn pri" type="submit">Enviar instrucciones</button></form>' +
    (S.recEnviado ? '<div class="box ok"><b class="t">Revisa tu correo</b><p>Si existe una cuenta autorizada con este correo, recibirás tu ID y un enlace para restablecer tu contraseña.</p></div>' : '') +
    '<p class="meta" style="font-size:15px">Si no recibes el mensaje, revisa correo no deseado o contacta al administrador.</p>' +
    '<button class="btn sec" data-go="#login">Volver a iniciar sesión</button>';
}

/* ================= Inspector ================= */
function bannerCola() {
  if (!S.cola) return '';
  return '<div class="box warn"><b class="t">' + S.cola + (S.cola === 1 ? ' registro guardado' : ' registros guardados') + ' en el celular</b><p>Se enviarán cuando haya internet.</p><button class="btn sec" data-act="sincronizar" style="min-height:46px;margin-top:6px">Reintentar sincronización</button></div>';
}

async function vInicio() {
  const todas = await cargarObs(true);
  await contarCola();
  if (esContratista()) return vInicioCon(todas);
  const mias = misObs(todas);
  const pend = mias.filter(porAtender), venc = mias.filter((o) => vis(o) === 'vencida'), porVal = mias.filter((o) => vis(o) === 'descargo'), cerr = mias.filter((o) => vis(o) === 'validada');
  const prio = pend.slice().sort((a, b) => new Date(a.fechaLimite) - new Date(b.fechaLimite)).slice(0, 3);
  const hoy = new Date();
  return cabecera(rolTxt(S.user.rol) + ' · ' + S.user.nombre, 'La calidad empieza en campo.', 'Resumen de ' + (esAdmin() ? 'todas las obras' : 'tus obras') + ' · ' + hoy.getDate() + ' ' + MESES[hoy.getMonth()] + ' ' + hoy.getFullYear()) +
    bannerCola() + bannerInstalar() +
    '<button class="hero" data-act="filtro" data-e="abiertas"><b>' + pend.length + '</b><span>observaciones pendientes</span><small>' + (venc.length ? venc.length + (venc.length === 1 ? ' vencida requiere' : ' vencidas requieren') + ' atención prioritaria' : 'Ninguna vencida') + '</small></button>' +
    '<div class="kpis"><button class="kpi ok" data-act="filtro" data-e="cerradas"><b>' + cerr.length + '</b><span>Cerradas</span></button><button class="kpi" data-go="#descargos"><b>' + porVal.length + '</b><span>Por validar</span></button></div>' +
    '<button class="btn cta" data-act="nuevaObs">＋ Registrar observación</button>' +
    '<h2>Atención prioritaria</h2>' + lista(prio, 'No hay observaciones pendientes. Buen trabajo.') +
    '<button class="btn sec" data-go="#mapa">Ver pendientes y mapa</button>' +
    '<button class="btn sec" data-go="#descargos">Revisar descargos · ' + porVal.length + '</button>' +
    '<button class="btn sec" data-go="#liquidacion">Liquidación parcial</button>';
}

function bannerInstalar() {
  const standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
  if (standalone || leerLS('oq.noInstalar', false)) return '';
  if (S.instalar) return '<div class="box info"><b class="t">Instala OBRAS Q en tu celular</b><p>Queda con su ícono en la pantalla de inicio, como una app.</p><div class="row2" style="margin-top:6px"><button class="btn pri" data-act="instalar" style="min-height:46px">Instalar</button><button class="btn sec" data-act="noInstalar" style="min-height:46px">Ahora no</button></div></div>';
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) return '<div class="box info"><b class="t">Instala OBRAS Q en tu iPhone</b><p>Toca <b>Compartir</b> y luego <b>Agregar a pantalla de inicio</b>.</p><button class="btn sec" data-act="noInstalar" style="min-height:46px;margin-top:6px">Entendido</button></div>';
  return '';
}

function nuevoItem() { return { tipo: '', descripcion: '', comentario: '', foto: null, fechaFoto: null, gps: null, manualUbic: false, gpsIntentado: false }; }
function nuevoReg() { return { clienteId: uid(), odm: null, manual: false, items: [], cur: nuevoItem() }; }
const mapsPunto = (lat, lng) => 'https://www.google.com/maps/search/?api=1&query=' + lat + ',' + lng;
function distancia(a, b) {
  const R = 6371000, rad = (x) => x * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

async function vRegistrar() {
  const emp = await cargarEmpresas();
  if (S.reg && !S.reg.cur) S.reg = null;
  const r = S.reg || (S.reg = nuevoReg());
  const c = r.cur, n = r.items.length, fija = n > 0;
  const o = r.odm;
  let odmHtml;
  if (o && !r.manual) {
    odmHtml = '<div class="card" style="gap:4px"><div class="code">ODM ' + esc(o.odm) + (o.distrito ? ' · ' + esc(o.distrito) : '') + '</div><p class="meta" style="color:var(--navy)">' + esc(o.cliente || '') + (o.direccion ? '<br>' + esc(o.direccion) : '') + (o.ov ? '<br>OV ' + esc(o.ov) : '') + '</p>' + (fija ? '' : '<button class="btn sec" data-act="cambiarODM" style="min-height:44px;margin-top:6px">Cambiar ODM</button>') + '</div>';
  } else if (r.manual) {
    odmHtml = '<input class="in-t" id="r-odmm" data-in="regCampo" data-k="odmManual" placeholder="N° de ODM" inputmode="numeric" value="' + esc(r.odmManual || '') + '"' + (fija ? ' disabled' : '') + '>' +
      '<label class="f" for="r-dis">Distrito<input class="in-t" id="r-dis" data-in="regCampo" data-k="distrito" value="' + esc(r.distrito || '') + '"' + (fija ? ' disabled' : '') + '></label>' +
      (fija ? '' : '<button class="btn sec" data-act="cambiarODM" style="min-height:44px">Buscar en la lista de ODM</button>');
  } else {
    odmHtml = '<input class="in-t" id="r-odm" data-in="buscarODM" placeholder="Escribe parte del N° de ODM, OV o cliente" autocomplete="off" inputmode="search" value="' + esc(r.q || '') + '"><div id="sugg"></div>';
  }
  const empSel = o && !r.manual ? o.empresa : (r.empresa || '');
  const lista = n ? '<h2>Observaciones de esta inspección (' + n + ')</h2>' + r.items.map((it, i) =>
    '<div class="card" style="flex-direction:row;gap:12px;align-items:center;padding:12px"><img src="' + it.foto + '" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:10px;flex:none"><div style="flex:1;min-width:0"><b>' + (i + 1) + '. ' + esc(it.tipo) + '</b><p class="meta" style="font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(it.descripcion) + '</p></div><button class="btn danger" data-act="quitarItem" data-i="' + i + '" style="width:auto;min-height:40px;font-size:14px;padding:6px 12px">Quitar</button></div>').join('') : '';
  return cabecera(n ? 'Observación ' + (n + 1) + ' · 1 de 2' : 'Nueva observación · 1 de 2', n ? 'Siguiente hallazgo' : 'Describe el hallazgo', n ? 'Misma ODM. Describe la siguiente observación.' : 'Los campos con * son obligatorios.') +
    '<div class="steps">1 Datos de obra → 2 Evidencia</div>' +
    '<label class="f" for="r-emp">Contratista *<select class="in-t" id="r-emp" data-in="regCampo" data-k="empresa"' + ((o && !r.manual) || fija ? ' disabled' : '') + '><option value="">Selecciona la contratista</option>' + emp.filter((x) => x !== 'PLUZ').map((x) => '<option' + (norm(x) === norm(empSel) ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + (empSel && !emp.some((x) => norm(x) === norm(empSel)) ? '<option selected>' + esc(empSel) + '</option>' : '') + '</select></label>' +
    '<div class="f" style="display:flex;flex-direction:column;gap:7px;font-weight:700;font-size:15px">ODM / Obra *' + odmHtml + '</div>' +
    lista +
    '<label class="f" for="r-tipo">Tipo de observación *<select class="in-t" id="r-tipo" data-in="regCampo" data-k="cur.tipo"><option value="">Selecciona el tipo</option>' + TIPOS.map((t) => '<option' + (t === c.tipo ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
    '<label class="f" for="r-desc">Descripción *<textarea class="in-t" id="r-desc" data-in="regCampo" data-k="cur.descripcion" placeholder="Ej. Fisura en vereda con desprendimiento de concreto.">' + esc(c.descripcion) + '</textarea></label>' +
    '<label class="f" for="r-com">Comentario del inspector<input class="in-t" id="r-com" data-in="regCampo" data-k="cur.comentario" placeholder="Ej. Se requiere reparación inmediata." value="' + esc(c.comentario) + '"></label>' +
    '<div class="box info"><b class="t">Trazabilidad desde el origen</b><p>Cada observación guarda tu ID, fecha, hora y la ubicación GPS donde tomaste la foto.</p></div>' +
    '<div id="r-err"></div>' +
    '<button class="btn pri" data-act="continuarReg">Continuar con evidencia</button>' +
    (n ? '<button class="btn sec" data-act="terminarSinOtra">Registrar solo las ' + n + ' anteriores</button>' : '<button class="btn sec" data-act="guardarBorrador">Guardar borrador</button>');
}

function vRegistrar2() {
  const r = S.reg;
  if (!r || !r.cur || (!r.odm && !r.odmManual)) { setTimeout(() => go('#registrar'), 0); return ''; }
  const c = r.cur, n = r.items.length;
  const odm = r.manual ? r.odmManual : r.odm.odm;
  const emp = r.manual ? r.empresa : r.odm.empresa;
  if (r.direccion === undefined) r.direccion = r.manual ? (r.distrito || '') : [r.odm.direccion, r.odm.distrito].filter(Boolean).join(' · ');
  const g = c.gps;
  const gpsBar = c.manualUbic ? '<div class="bar info">Ubicación manual · completa la dirección</div>' :
    g ? '<div class="bar ok">GPS activado · Ubicación detectada' + (g.acc ? ' (±' + g.acc + ' m)' : '') + '</div>' :
      c.gpsBuscando ? '<div class="bar info">Buscando tu ubicación…</div>' : '<div class="bar warn">No se pudo obtener el GPS. Activa la ubicación o completa la dirección.</div>';
  const listo = c.foto && (r.direccion || '').trim();
  const total = n + (c.foto ? 1 : 0);
  if (!c.gps && !c.manualUbic && !c.gpsIntentado) S.despues = () => { c.gpsIntentado = true; buscarGPS(); };
  return cabecera((n ? 'Observación ' + (n + 1) : 'Nueva observación') + ' · 2 de 2', 'Evidencia en campo', 'ODM ' + esc(odm) + ' · ' + esc(emp) + ' · ' + esc(c.tipo)) +
    (c.foto ? '<div class="card"><b>Foto capturada · ' + esc(fDTy(c.fechaFoto)) + '</b><div class="photo"><img src="' + c.foto + '" alt="Foto de la observación"></div></div><button class="btn sec" data-act="fotoReg">Tomar otra foto</button>'
      : '<button class="shot" data-act="fotoReg">' + ic('camera') + 'Tomar foto<span class="meta" style="font-weight:400;font-size:14px">La fecha, hora y ubicación se sellan en la foto</span></button>') +
    gpsBar +
    (g && !c.manualUbic ? '<a class="btn sec" href="' + esc(mapsPunto(g.lat, g.lng)) + '" target="_blank" rel="noopener">' + ic('pin') + ' Ver ubicación de la foto en Google Maps</a>' : '') +
    '<label class="f" for="r-dir">Dirección de la obra *<input class="in-t" id="r-dir" data-in="regCampo" data-k="direccion" value="' + esc(r.direccion) + '" placeholder="Calle, número y distrito"></label>' +
    (c.manualUbic ? '<button class="btn sec" data-act="usarGPS">Usar el GPS del celular</button>' : '<button class="btn sec" data-act="ubicManual">Ingresar ubicación manual</button>') +
    '<div class="box warn"><b class="t">Permisos de cámara y ubicación</b><p>Si deniegas el GPS, completa la dirección manualmente. La foto debe tomarse desde la aplicación.</p></div>' +
    '<div id="r2-err"></div>' +
    '<button class="btn cta" data-act="agregarOtra"' + (c.foto ? '' : ' disabled') + '>＋ Añadir otra observación en esta ODM</button>' +
    '<button class="btn pri" data-act="registrarObs"' + (listo ? '' : ' disabled') + '>' + (total > 1 ? 'Registrar las ' + total + ' observaciones' : 'Registrar observación') + '</button>' +
    '<p class="meta" style="font-size:14px;margin:0">Fecha y hora automáticas. Las fotos se guardan en la carpeta OBRAS Q de Google Drive. La contratista recibe un solo correo con todas.</p>' +
    '<button class="btn sec" data-go="#registrar">Volver al paso 1</button>';
}

function vRegistrada() {
  const u = S.ultimo;
  if (!u) { setTimeout(() => go('#inicio'), 0); return ''; }
  if (u.local) {
    return cabecera('Guardado local', u.cantidad > 1 ? 'Observaciones registradas' : 'Observación registrada', 'Tu hallazgo está protegido en este dispositivo.') +
      '<div class="bar warn">Pendiente de sincronización</div>' +
      '<div class="card"><div style="font-size:26px;font-weight:700;color:var(--blue)">Por enviar · ' + u.cantidad + '</div><p class="meta" style="color:var(--navy)">ODM ' + esc(u.odm) + '<br>' + esc(corto(u.descripcion, 60)) + '<br>' + esc(fDTy(u.fecha)) + '</p><div class="bar warn">Datos y fotos guardados · Por enviar</div></div>' +
      '<div class="box warn"><b class="t">Sin conexión</b><p>Se enviará automáticamente cuando vuelva el internet. También puedes reintentar ahora.</p></div>' +
      '<button class="btn pri" data-act="sincronizar">Reintentar sincronización</button><button class="btn sec" data-go="#inicio">Volver al inicio</button>' +
      '<div class="box ok"><b class="t">Estado al completar el envío</b><p>Sincronizado: registro en la hoja OBRAS Q y fotos en Google Drive. La contratista recibirá el aviso por correo.</p></div>';
  }
  const lista = u.res.observaciones, o = lista[0];
  return cabecera('Sincronizado', lista.length > 1 ? lista.length + ' observaciones registradas' : 'Observación registrada', 'Se avisó por correo a ' + esc(o.empresa) + '.') +
    '<div class="bar ok">Guardado en la nube · Plazo hasta el ' + esc(fDT(o.fechaLimite)) + '</div>' +
    '<div class="card"><div style="font-size:28px;font-weight:700;color:var(--blue)">' + esc(lista.length > 1 ? 'Inspección ' + u.res.grupoId : o.id) + '</div><p class="meta" style="color:var(--navy)">ODM ' + esc(o.odm) + ' · ' + esc(fDTy(o.fechaRegistro)) + '</p>' +
    lista.map((x) => '<a class="code" href="#obs/' + esc(x.id) + '">' + esc(x.id) + '</a><span class="meta" style="font-size:14px;margin-top:-6px">' + esc(x.tipo) + ' · ' + esc(corto(x.descripcion, 60)) + '</span>').join('') + '</div>' +
    '<button class="btn pri" data-go="#obs/' + esc(o.id) + '">Ver observación' + (lista.length > 1 ? 'es' : '') + '</button><button class="btn cta" data-act="nuevaObs">＋ Registrar en otra ODM</button><button class="btn sec" data-go="#inicio">Volver al inicio</button>';
}

function filtrarObs(todas) {
  const f = S.f, q = norm(f.q);
  let arr = todas;
  if (esInspector() && f.mias && !esAdmin()) arr = arr.filter((o) => o.inspectorId === S.user.id);
  return arr.filter((o) => {
    const v = vis(o);
    if (f.estado === 'abiertas' && !porAtender(o)) return false;
    if (f.estado === 'vencidas' && v !== 'vencida') return false;
    if (f.estado === 'validacion' && v !== 'descargo') return false;
    if (f.estado === 'rechazadas' && v !== 'rechazada') return false;
    if (f.estado === 'cerradas' && v !== 'validada') return false;
    if (f.distrito && o.distrito !== f.distrito) return false;
    if (f.empresa && o.empresa !== f.empresa) return false;
    if (q && norm([o.id, o.odm, o.descripcion, o.tipo, o.cliente, o.direccion, o.empresa].join(' ')).indexOf(q) < 0) return false;
    return true;
  });
}

function resumenFiltro(arr) {
  const venc = arr.filter((o) => vis(o) === 'vencida').length;
  return '<div class="bar ' + (venc ? 'warn' : 'info') + '">' + arr.length + (arr.length === 1 ? ' observación' : ' observaciones') + (venc ? ' · ' + venc + (venc === 1 ? ' vencida incluida' : ' vencidas incluidas') : '') + '</div>';
}

async function vConsulta() {
  const todas = await cargarObs();
  const f = S.f;
  const base = esInspector() && f.mias && !esAdmin() ? todas.filter((o) => o.inspectorId === S.user.id) : todas;
  const dist = Array.from(new Set(base.map((o) => o.distrito).filter(Boolean))).sort();
  const emps = Array.from(new Set(base.map((o) => o.empresa).filter(Boolean))).sort();
  const arr = filtrarObs(todas);
  return cabecera('Consulta y seguimiento', 'Observaciones', 'Encuentra hallazgos por obra, distrito o contratista.') +
    '<label class="f" for="c-q">Buscar<input class="in-t" id="c-q" data-in="filtroQ" placeholder="ODM, obra o descripción" value="' + esc(f.q) + '" autocomplete="off"></label>' +
    '<div class="row2"><label class="f" for="c-dis">Distrito<select class="in-t" id="c-dis" data-in="filtroSel" data-k="distrito"><option value="">Todos</option>' + dist.map((d) => '<option' + (d === f.distrito ? ' selected' : '') + '>' + esc(d) + '</option>').join('') + '</select></label>' +
    '<label class="f" for="c-est">Estado<select class="in-t" id="c-est" data-in="filtroSel" data-k="estado">' + [['todas', 'Todas'], ['abiertas', 'Pendientes'], ['vencidas', 'Vencidas'], ['validacion', 'En validación'], ['rechazadas', 'Rechazadas'], ['cerradas', 'Cerradas']].map((e) => '<option value="' + e[0] + '"' + (e[0] === f.estado ? ' selected' : '') + '>' + e[1] + '</option>').join('') + '</select></label></div>' +
    (esContratista() ? '' : '<label class="f" for="c-emp">Contratista<select class="in-t" id="c-emp" data-in="filtroSel" data-k="empresa"><option value="">Todos</option>' + emps.map((d) => '<option' + (d === f.empresa ? ' selected' : '') + '>' + esc(d) + '</option>').join('') + '</select></label>') +
    (esInspector() && !esAdmin() ? '<div class="chips"><button class="chip' + (f.mias ? ' on' : '') + '" data-act="mias" data-v="1">Registradas por mí</button><button class="chip' + (!f.mias ? ' on' : '') + '" data-act="mias" data-v="0">Todos los inspectores</button></div>' : '') +
    '<div id="res" class="head" style="gap:16px">' + resumenFiltro(arr) + lista(arr, 'Sin resultados: ajusta los filtros o limpia la búsqueda.') + '</div>' +
    '<button class="btn sec" data-go="#mapa">Ver en el mapa</button>';
}

async function vMapa() {
  const todas = await cargarObs();
  const base = esContratista() ? todas : (esAdmin() ? todas : todas);
  const abiertas = base.filter(abierta);
  const dist = Array.from(new Set(abiertas.map((o) => o.distrito).filter(Boolean))).sort();
  const enDist = abiertas.filter((o) => !S.mapDistrito || o.distrito === S.mapDistrito);
  const conGps = enDist.filter((o) => o.lat && o.lng);
  const sel = enDist.find((o) => o.id === S.mapSel) || enDist.slice().sort((a, b) => new Date(a.fechaLimite) - new Date(b.fechaLimite))[0];
  S.despues = () => pintarMapa(conGps, sel);
  return cabecera('Ubicación de hallazgos', 'Mapa de pendientes', esc(S.mapDistrito || 'Todos los distritos') + ' · ' + enDist.length + (enDist.length === 1 ? ' pendiente' : ' pendientes')) +
    '<label class="f" for="m-dis">Distrito<select class="in-t" id="m-dis" data-in="mapDistrito"><option value="">Todos</option>' + dist.map((d) => '<option' + (d === S.mapDistrito ? ' selected' : '') + '>' + esc(d) + '</option>').join('') + '</select></label>' +
    '<div id="mapa" role="region" aria-label="Mapa de observaciones"></div>' +
    (conGps.length < enDist.length ? '<p class="meta" style="font-size:14px;margin-top:-6px">' + (enDist.length - conGps.length) + ' sin coordenadas GPS no aparecen en el mapa.</p>' : '') +
    '<div class="legend"><span><i style="background:#B42335"></i>Rojo · Vencidas</span><span><i style="background:#4360AC"></i>Azul · En plazo o en validación</span></div>' +
    '<div id="map-sel">' + (sel ? tarjetaObs(sel) : '<div class="empty">No hay pendientes en este distrito.</div>') + '</div>' +
    (sel ? '<button class="btn pri" data-go="#obs/' + esc(sel.id) + '" id="map-ver">Ver detalle de observación</button>' : '');
}

async function pintarMapa(arr, sel) {
  const div = document.getElementById('mapa');
  if (!div) return;
  try { await cargarScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'); }
  catch (e) { div.innerHTML = '<div class="empty" style="margin:16px">No se pudo cargar el mapa. Revisa tu conexión.</div>'; return; }
  if (!document.getElementById('mapa')) return;
  const L = window.L;
  const map = L.map(div, { zoomControl: true });
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(map);
  if (!arr.length) { map.setView([-12.02, -77.06], 11); return; }
  const pts = [];
  arr.forEach((o) => {
    const col = vis(o) === 'vencida' ? '#B42335' : '#4360AC';
    const mk = L.circleMarker([o.lat, o.lng], { radius: o === sel ? 12 : 9, color: '#fff', weight: 2, fillColor: col, fillOpacity: 0.95 }).addTo(map);
    mk.on('click', () => { S.mapSel = o.id; const c = document.getElementById('map-sel'); if (c) c.innerHTML = tarjetaObs(o); const b = document.getElementById('map-ver'); if (b) b.setAttribute('data-go', '#obs/' + o.id); });
    pts.push([o.lat, o.lng]);
  });
  if (pts.length === 1) map.setView(pts[0], 16); else map.fitBounds(pts, { padding: [30, 30] });
}

async function cargarDetalle(id, forzar) {
  if (!forzar && S.det && S.det.obs.id === id && Date.now() - S.det.t < 15000) return S.det;
  const d = await api('obtenerObservacion', { id: id });
  d.t = Date.now(); S.det = d;
  return d;
}

function bloqueFoto(titulo, id, fecha) {
  return '<div class="card"><b>' + esc(titulo) + (fecha ? ' · ' + esc(fDT(fecha)) : '') + '</b><div class="photo">' +
    (id ? '<img src="' + esc(fotoUrl(id)) + '" alt="' + esc(titulo) + '" loading="lazy" onerror="this.onerror=null;this.src=\'https://lh3.googleusercontent.com/d/' + esc(id) + '\'">' : '<span class="ph">Sin foto</span>') + '</div></div>';
}

function linkMapa(o) {
  if (o.lat && o.lng) return 'https://www.google.com/maps/dir/?api=1&destination=' + o.lat + ',' + o.lng;
  return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent([o.direccion, o.distrito, 'Lima, Perú'].filter(Boolean).join(', '));
}

function botonesUbicacion(o) {
  return (o.lat && o.lng ? '<a class="btn sec" href="' + esc(mapsPunto(o.lat, o.lng)) + '" target="_blank" rel="noopener">' + ic('pin') + ' Ver dónde se tomó la foto (GPS exacto)</a>' : '') +
    '<a class="btn sec" href="' + esc(linkMapa(o)) + '" target="_blank" rel="noopener">Cómo llegar' + (o.lat && o.lng ? '' : ' (por dirección)') + '</a>';
}
function textoDistancia(o, x) {
  if (!(o.lat && o.lng && x && x.lat && x.lng)) return '';
  const m = distancia({ lat: o.lat, lng: o.lng }, { lat: x.lat, lng: x.lng });
  return '<div class="bar ' + (m <= 50 ? 'ok' : 'warn') + '">Fotos tomadas a ' + (m < 1000 ? m + ' m' : (m / 1000).toFixed(1) + ' km') + ' de distancia' + (m <= 50 ? ' · mismo lugar' : ' · revisa que sea el mismo punto') + '</div>';
}

async function vObs(id) {
  const d = await cargarDetalle(id, true);
  const o = d.obs, b = estadoBarra(o), v = vis(o);
  const ult = d.descargos[d.descargos.length - 1];
  const grupo = d.grupo || [o];
  const g = o.grupoId || o.id;
  const grupoHtml = grupo.length > 1 ? '<div class="card"><h3>Inspección ' + esc(g) + ' · ' + grupo.length + ' observaciones</h3>' +
    grupo.map((x) => { const bb = estadoBarra(x); return '<a href="#obs/' + esc(x.id) + '" style="text-decoration:none;color:inherit;display:flex;gap:10px;align-items:center;justify-content:space-between;padding:8px 0;border-top:1px solid var(--line)"><span><b class="code">' + esc(x.id) + '</b> ' + esc(corto(x.descripcion, 40)) + (x.id === o.id ? ' <span class="meta" style="font-size:13px">(esta)</span>' : '') + '</span><span class="bar ' + bb.c + '" style="padding:4px 8px;font-size:12px;white-space:nowrap">' + esc(bb.t.split(' · ')[0]) + '</span></a>'; }).join('') +
    (esContratista() && grupo.filter(porAtender).length > 1 ? '<button class="btn cta" data-go="#descargo/' + esc(g) + '">Registrar descargo de las ' + grupo.filter(porAtender).length + '</button>' : '') +
    (esInspector() && grupo.filter((x) => vis(x) === 'descargo').length > 1 ? '<button class="btn pri" data-go="#validar/' + esc(g) + '">Revisar las ' + grupo.filter((x) => vis(x) === 'descargo').length + ' juntas</button>' : '') + '</div>' : '';
  return '<p class="eyebrow">' + esc(o.id) + ' · ODM ' + esc(o.odm) + '</p><h1>' + esc(corto(o.descripcion, 90)) + '</h1>' +
    '<p class="sub">' + esc(o.empresa) + (o.direccion ? ' · ' + esc(o.direccion) : '') + (o.distrito && (o.direccion || '').indexOf(o.distrito) < 0 ? ', ' + esc(o.distrito) : '') + '</p>' +
    '<div class="bar ' + b.c + '">' + esc(b.t) + (v === 'pendiente' || v === 'rechazada' ? ' · ' + hora(new Date(o.fechaLimite)) + (v === 'rechazada' ? ' · Vence el ' + esc(fD(o.fechaLimite)) : '') : '') + '</div>' +
    bloqueFoto('Evidencia del inspector', o.fotoId, o.fechaFoto) +
    '<p style="margin:0;font-size:17px">' + esc(o.tipo) + ' · ' + esc(o.descripcion) + '</p>' + (o.comentario ? '<p class="meta">' + esc(o.comentario) + '</p>' : '') +
    botonesUbicacion(o) +
    (ult ? bloqueFoto('Descargo del contratista', ult.fotoId, ult.fecha) + textoDistancia(o, ult) +
      (ult.lat && ult.lng ? '<a class="btn sec" href="' + esc(mapsPunto(ult.lat, ult.lng)) + '" target="_blank" rel="noopener">' + ic('pin') + ' Ver dónde se tomó la foto del descargo</a>' : '') +
      '<div class="card"><b>Descargo · ' + esc(ult.resultado) + (ult.fueraDePlazo ? ' · Fuera de plazo' : '') + '</b><p style="margin:0">' + esc(ult.comentario) + '</p>' +
      (ult.adjuntoId ? '<a class="code" href="' + esc(archivoUrl(ult.adjuntoId)) + '" target="_blank" rel="noopener">Ver adjunto: ' + esc(ult.adjuntoNombre) + '</a>' : '') +
      (ult.resultado === 'Rechazado' ? '<div class="box bad"><b class="t">Motivo del rechazo</b><p>' + esc(ult.motivoRechazo) + '</p><p><b>Indicaciones:</b> ' + esc(ult.indicaciones) + '</p></div>' : '') +
      (ult.comentarioInspector && ult.resultado === 'Validado' ? '<p class="meta">Inspector: ' + esc(ult.comentarioInspector) + '</p>' : '') + '</div>' : '') +
    (esContratista() && porAtender(o) ? '<button class="btn cta" data-go="#descargo/' + esc(o.id) + '">' + (v === 'rechazada' ? 'Volver a registrar descargo' : 'Registrar descargo') + '</button>' : '') +
    (esInspector() && v === 'descargo' ? '<button class="btn pri" data-go="#validar/' + esc(o.id) + '">Revisar evidencia</button>' : '') +
    grupoHtml +
    '<div class="card"><h3>Trazabilidad</h3><div class="tl">' + d.historial.map((h) => '<div><small>' + esc(fDT(h.fecha)) + '</small><b>' + esc(h.usuario) + ' · ' + esc(h.accion) + '</b>' + (h.detalle ? '<span class="meta" style="font-size:14px">' + esc(h.detalle) + '</span>' : '') + '</div>').join('') + '</div></div>' +
    (esInspector() ? '<button class="btn sec" data-go="#liquidacion/' + esc(o.odm) + '">Consultar liquidación parcial</button>' : '');
}

function agrupar(arr) {
  const m = {}, orden = [];
  arr.forEach((o) => { const g = o.grupoId || o.id; if (!m[g]) { m[g] = []; orden.push(g); } m[g].push(o); });
  return orden.map((g) => ({ g: g, items: m[g] }));
}
const PESO = { vencida: 4, rechazada: 3, pendiente: 2, descargo: 1, validada: 0 };
function tarjetaGrupo(gr, boton) {
  if (gr.items.length === 1) return tarjetaObs(gr.items[0]) + boton(gr.items[0].id, 1, gr.items[0]);
  const peor = gr.items.slice().sort((a, b) => PESO[vis(b)] - PESO[vis(a)])[0];
  const b = estadoBarra(peor), o = gr.items[0];
  return '<div class="card"><div class="bar ' + b.c + '">' + esc(b.t) + '</div><h3>ODM ' + esc(o.odm) + ' · ' + gr.items.length + ' observaciones</h3><div class="code">Inspección ' + esc(gr.g) + '</div>' +
    '<p class="meta">' + esc(o.empresa) + (o.distrito ? ' · ' + esc(o.distrito) : '') + (o.direccion ? '<br>' + esc(o.direccion) : '') + '</p>' +
    gr.items.map((x) => '<a href="#obs/' + esc(x.id) + '" style="text-decoration:none;color:inherit;padding:6px 0;border-top:1px solid var(--line)"><b class="code">' + esc(x.id) + '</b> ' + esc(corto(x.descripcion, 55)) + '</a>').join('') + '</div>' + boton(gr.g, gr.items.length, o);
}

async function vDescargos() {
  const todas = await cargarObs();
  const arr = todas.filter((o) => vis(o) === 'descargo');
  const q = norm(S.qDes || '');
  const fil = arr.filter((o) => !q || norm(o.odm + ' ' + o.empresa + ' ' + o.id + ' ' + (o.grupoId || '')).indexOf(q) >= 0);
  const fuera = arr.filter((o) => o.ultimoDescargo && o.ultimoDescargo.fueraDePlazo).length;
  return cabecera('Inspector · Validación', 'Descargos por revisar', 'Evalúa la evidencia antes de cerrar cada hallazgo.') +
    '<div class="bar ' + (arr.length ? 'warn' : 'info') + '">' + arr.length + ' por validar' + (fuera ? ' · ' + fuera + ' fuera de plazo' : '') + '</div>' +
    '<label class="f" for="d-q">Buscar por ODM o contratista<input class="in-t" id="d-q" data-in="qDes" value="' + esc(S.qDes || '') + '" autocomplete="off"></label>' +
    '<div id="res-des" class="head" style="gap:16px">' + listaDescargos(fil) + '</div>';
}
function listaDescargos(arr) {
  if (!arr.length) return '<div class="empty">No hay descargos pendientes de revisión.</div>';
  return agrupar(arr).map((gr) => tarjetaGrupo(gr, (id, n, o) => '<p class="meta" style="font-size:14px;margin:-6px 0 0">Descargo enviado · ' + esc(fDT(o.ultimoDescargo && o.ultimoDescargo.fecha)) + '</p><button class="btn pri" data-go="#validar/' + esc(id) + '">Revisar evidencia' + (n > 1 ? ' (' + n + ')' : '') + '</button>')).join('');
}

async function vValidar(id) {
  const g = await api('obtenerGrupo', id.indexOf('G-') === 0 ? { grupo: id } : { id: id });
  const items = g.items.filter((it) => vis(it.obs) === 'descargo' && it.descargos.length);
  if (!items.length) return cabecera('Validación', 'No hay descargos por revisar', 'Estas observaciones no tienen descargos pendientes.') + '<button class="btn sec" data-go="#descargos">Volver a validaciones</button>';
  if (!S.val || S.val.key !== id) S.val = { key: id, dec: {}, comun: '' };
  S.valItems = items;
  const o0 = items[0].obs, n = items.length;
  const bloques = items.map((it, k) => {
    const o = it.obs, x = it.descargos[it.descargos.length - 1];
    const dec = S.val.dec[o.id] || (S.val.dec[o.id] = { accion: 'validar', motivo: '', indicaciones: '' });
    return '<div class="card" style="gap:10px"><h3>' + (n > 1 ? (k + 1) + '. ' : '') + esc(o.tipo) + '</h3><div class="code">' + esc(o.id) + '</div><p class="meta" style="color:var(--navy)">' + esc(o.descripcion) + '</p>' +
      (x.fueraDePlazo ? '<div class="bar warn">Descargo enviado fuera del plazo de ' + CFG.PLAZO_DIAS + ' días</div>' : '') +
      '<div class="row2"><div><b style="font-size:14px">Antes · ' + esc(fD(o.fechaFoto)) + '</b><div class="photo" style="margin-top:4px">' + imgFoto(o.fotoId, 'Antes') + '</div></div>' +
      '<div><b style="font-size:14px">Después · ' + esc(fD(x.fecha)) + '</b><div class="photo" style="margin-top:4px">' + imgFoto(x.fotoId, 'Después') + '</div></div></div>' +
      textoDistancia(o, x) +
      '<p style="margin:0"><b>Descargo:</b> ' + esc(x.comentario) + '</p>' + (x.adjuntoId ? '<a class="code" href="' + esc(archivoUrl(x.adjuntoId)) + '" target="_blank" rel="noopener">Ver adjunto: ' + esc(x.adjuntoNombre) + '</a>' : '') +
      '<div class="chips"><button class="chip' + (dec.accion === 'validar' ? ' on' : '') + '" data-act="decidir" data-id="' + esc(o.id) + '" data-v="validar">✓ Validar</button><button class="chip' + (dec.accion === 'rechazar' ? ' on' : '') + '" data-act="decidir" data-id="' + esc(o.id) + '" data-v="rechazar" style="' + (dec.accion === 'rechazar' ? 'background:var(--bad);border-color:var(--bad)' : '') + '">✕ Rechazar</button></div>' +
      (dec.accion === 'rechazar' ? '<label class="f" for="m-' + esc(o.id) + '">Motivo del rechazo *<textarea class="in-t" id="m-' + esc(o.id) + '" data-in="valCampo" data-id="' + esc(o.id) + '" data-k="motivo" placeholder="Ej. La foto no corresponde al encuadre original.">' + esc(dec.motivo) + '</textarea></label>' +
        '<label class="f" for="i-' + esc(o.id) + '">Indicaciones al contratista *<textarea class="in-t" id="i-' + esc(o.id) + '" data-in="valCampo" data-id="' + esc(o.id) + '" data-k="indicaciones" placeholder="Ej. Vuelve a tomar la foto desde el mismo punto.">' + esc(dec.indicaciones) + '</textarea></label>' : '') + '</div>';
  }).join('');
  const nVal = items.filter((it) => S.val.dec[it.obs.id].accion === 'validar').length;
  return cabecera('Validación · ' + (n > 1 ? 'Inspección ' + g.grupoId : o0.id), 'Compara y valida', 'ODM ' + esc(o0.odm) + ' · ' + esc(o0.empresa) + (o0.distrito ? ' · ' + esc(o0.distrito) : '') + (n > 1 ? ' · ' + n + ' descargos' : '')) +
    bloques +
    (nVal ? '<label class="f" for="v-com">Comentario del inspector para las validadas *<textarea class="in-t" id="v-com" data-in="valComun" placeholder="Ej. Se verificó en campo la corrección del hallazgo.">' + esc(S.val.comun) + '</textarea></label>' +
      '<label class="chk"><input type="checkbox" id="v-ang"> La evidencia validada corresponde al mismo ángulo y encuadre.</label>' : '') +
    '<div class="box info"><b class="t">Decisión trazable</b><p>Se guardarán tu ID, comentarios, fecha y hora. La contratista recibirá un correo con el resultado de cada observación.</p></div>' +
    '<div id="v-err"></div>' +
    '<button class="btn pri" data-act="guardarRevision">' + (n === 1 ? (nVal ? 'Validar y cerrar observación' : 'Confirmar rechazo') : 'Guardar revisión · ' + nVal + ' validadas, ' + (n - nVal) + ' rechazadas') + '</button>' +
    '<button class="btn sec" data-go="#descargos">Volver</button>';
}
function imgFoto(id, alt) {
  return id ? '<img src="' + esc(fotoUrl(id)) + '" alt="' + esc(alt) + '" loading="lazy" onerror="this.onerror=null;this.src=\'https://lh3.googleusercontent.com/d/' + esc(id) + '\'">' : '<span class="ph">Sin foto</span>';
}

function vRechazar(id) {
  return cabecera('Validación · ' + id, 'Solicita una corrección', 'El descargo regresará al contratista.') +
    '<div class="bar warn">La observación permanecerá abierta</div>' +
    '<form novalidate data-form="rechazar" data-id="' + esc(id) + '" class="head" style="gap:16px">' +
    '<label class="f" for="x-mot">Motivo del rechazo *<textarea class="in-t" id="x-mot" name="motivo" placeholder="Ej. La foto no corresponde al encuadre original." required></textarea></label>' +
    '<label class="f" for="x-ind">Indicaciones al contratista *<textarea class="in-t" id="x-ind" name="indicaciones" placeholder="Ej. Vuelve a tomar la foto desde el mismo punto y muestra el paño completo." required></textarea></label>' +
    '<div class="box info"><b class="t">Decisión trazable</b><p>Se guardarán tu ID, comentario, fecha y hora. El contratista recibirá la solicitud de corrección por correo.</p></div><div id="x-err"></div>' +
    '<button class="btn pri" type="submit">Confirmar rechazo</button></form>' +
    '<button class="btn sec" data-go="#validar/' + esc(id) + '">Volver a la evidencia</button>';
}

async function vCerrada(id) {
  const d = await cargarDetalle(id, true);
  const o = d.obs, ult = d.descargos[d.descargos.length - 1] || {};
  return cabecera('Validación finalizada', 'Observación cerrada', 'La corrección ha sido validada por el inspector.') +
    '<div class="bar ok">Cerrada · ' + esc(fDTy(o.fechaCierre)) + '</div>' +
    bloqueFoto('Corrección validada', ult.fotoId, ult.fecha) +
    '<div class="card"><h3>' + esc(o.id) + ' · ODM ' + esc(o.odm) + '</h3><p class="meta" style="color:var(--navy)">Validó · ' + esc(ult.revisorNombre || S.user.nombre) + '<br>ID · ' + esc(S.user.id) + '<br>Contratista · ' + esc(o.empresa) + '</p><p style="margin:0">' + esc(ult.comentarioInspector || '') + '</p></div>' +
    '<button class="btn sec" data-go="#obs/' + esc(id) + '">Ver historial completo</button><button class="btn pri" data-go="#descargos">Volver a validaciones</button>';
}

function estadoODMs(todas) {
  const m = {};
  todas.forEach((o) => { (m[o.odm] = m[o.odm] || []).push(o); });
  const ahora = Date.now(), plazo = CFG.PLAZO_DIAS * DIA;
  return Object.keys(m).map((odm) => {
    const l = m[odm], ab = l.filter(abierta);
    const bloq = ab.filter((o) => ahora - new Date(o.fechaRegistro).getTime() >= plazo);
    return { odm: odm, empresa: l[0].empresa, distrito: l[0].distrito, cliente: l[0].cliente, total: l.length, abiertas: ab.length, bloquean: bloq.length, cerradas: l.length - ab.length,
      estado: bloq.length ? 'bloqueada' : (ab.length ? 'plazo' : 'habilitada') };
  }).sort((a, b) => ({ bloqueada: 0, plazo: 1, habilitada: 2 }[a.estado] - { bloqueada: 0, plazo: 1, habilitada: 2 }[b.estado]) || a.odm.localeCompare(b.odm));
}
function tarjetaLiq(e) {
  const bar = e.estado === 'bloqueada' ? '<div class="bar bad">Bloqueada · ' + e.bloquean + (e.bloquean === 1 ? ' observación' : ' observaciones') + ' con ' + CFG.PLAZO_DIAS + '+ días</div>'
    : e.estado === 'plazo' ? '<div class="bar warn">Habilitada por ahora · ' + e.abiertas + ' abierta' + (e.abiertas === 1 ? '' : 's') + ' dentro del plazo</div>'
      : '<div class="bar ok">Habilitada · ' + (e.total ? e.cerradas + ' cerrada' + (e.cerradas === 1 ? '' : 's') : 'sin observaciones') + '</div>';
  return '<button class="card click" data-go="#liquidacion/' + esc(e.odm) + '">' + bar + '<h3>ODM ' + esc(e.odm) + '</h3><p class="meta">' + esc(e.empresa || '') + (e.distrito ? ' · ' + esc(e.distrito) : '') + (e.cliente ? '<br>' + esc(e.cliente) : '') + '</p></button>';
}
function filtrarLiq(lista, q) {
  q = norm(q);
  return lista.filter((e) => !q || norm(e.odm + ' ' + e.empresa + ' ' + e.distrito + ' ' + e.cliente).indexOf(q) >= 0);
}

async function vLiquidacion(odm) {
  const todas = await cargarObs();
  const hoy = new Date();
  const titulo = 'Revisión del estado de la ODM · ' + hoy.getDate() + ' ' + MESES[hoy.getMonth()] + ' ' + hoy.getFullYear();
  if (!odm) {
    const lista = estadoODMs(todas);
    S.liqLista = lista;
    const fil = filtrarLiq(lista, S.qLiq || '');
    const nb = lista.filter((e) => e.estado === 'bloqueada').length;
    return cabecera('Control de calidad', 'Liquidación parcial', titulo) +
      '<label class="f" for="q-liq">Buscar ODM<input class="in-t" id="q-liq" data-in="liqQ" placeholder="Parte del N° de ODM, cliente, contratista o distrito" autocomplete="off" value="' + esc(S.qLiq || '') + '"></label>' +
      '<div class="bar ' + (nb ? 'bad' : 'ok') + '">' + lista.length + ' ODM con observaciones · ' + nb + ' bloqueada' + (nb === 1 ? '' : 's') + '</div>' +
      '<div id="liq-res" class="head" style="gap:16px">' + (fil.length ? fil.map(tarjetaLiq).join('') : '<div class="empty">Ninguna ODM con observaciones coincide.</div>') + '</div>' +
      '<div id="liq-cat" class="head" style="gap:12px"></div>' +
      '<div class="box info"><b class="t">Regla de negocio</b><p>Si la ODM tiene observaciones abiertas con antigüedad de ' + CFG.PLAZO_DIAS + ' días o más, no se autoriza la liquidación parcial. Las ODM sin observaciones están habilitadas.</p></div>';
  }
  let r;
  try { r = await api('liquidacion', { odm: odm }); }
  catch (e) { return cabecera('Control de calidad', 'Liquidación parcial', titulo) + errorBox(e.message) + '<button class="btn sec" data-go="#liquidacion">Ver todas las ODM</button>'; }
  const info = '<div class="card" style="gap:4px"><div class="code">ODM ' + esc(r.odm.odm) + '</div><p class="meta" style="color:var(--navy)">' + esc(r.odm.empresa || '') + (r.odm.distrito ? ' · ' + esc(r.odm.distrito) : '') + (r.odm.cliente ? '<br>' + esc(r.odm.cliente) : '') + '</p></div>';
  if (r.bloqueada) {
    return cabecera('Control de calidad', 'Liquidación parcial', titulo) + info +
      '<div class="box bad"><b class="t">Liquidación bloqueada</b><p>Esta ODM tiene observaciones pendientes con antigüedad de ' + r.plazoDias + ' días o más. No se autoriza la liquidación parcial.</p></div>' +
      '<h2>' + r.bloquean.length + (r.bloquean.length === 1 ? ' observación que bloquea' : ' observaciones que bloquean') + '</h2>' +
      r.bloquean.map((o) => '<button class="card click" data-go="#obs/' + esc(o.id) + '"><div class="bar bad">' + o.dias + ' días · ' + esc(o.estado) + '</div><h3>' + esc(corto(o.descripcion, 60)) + '</h3><div class="code">' + esc(o.id) + ' · Ver observación →</div></button>').join('') +
      '<button class="btn" disabled>Liquidación no disponible</button>' +
      '<button class="btn sec" data-act="verODM" data-odm="' + esc(odm) + '">Ver observaciones pendientes</button><button class="btn sec" data-go="#liquidacion">Ver todas las ODM</button>';
  }
  return cabecera('Control de calidad', 'Liquidación habilitada', titulo) + info +
    '<div class="box ok"><b class="t">Sin bloqueo por calidad</b><p>No hay observaciones pendientes con antigüedad de ' + r.plazoDias + ' días o más.</p></div>' +
    '<div class="card"><div style="font-size:52px;font-weight:700;color:var(--ok);line-height:1">' + r.enPlazo.length + '</div><span style="font-size:19px">observaciones pendientes' + (r.enPlazo.length ? ' (dentro del plazo)' : '') + '</span><p class="meta" style="color:var(--navy)">' + r.cerradas + (r.cerradas === 1 ? ' observación cerrada y validada' : ' observaciones cerradas y validadas') + (r.ultimaValidacion ? '<br>Última validación · ' + esc(fDT(r.ultimaValidacion)) : '') + '</p></div>' +
    '<div class="box info"><b class="t">Control de liquidación</b><p>La habilitación por calidad no sustituye las demás aprobaciones administrativas.</p></div>' +
    '<button class="btn sec" data-act="verODM" data-odm="' + esc(odm) + '" data-todas="1">Ver historial de la ODM</button><button class="btn sec" data-go="#liquidacion">Ver todas las ODM</button>';
}

async function vReportes() {
  const todas = await cargarObs();
  const meses = Array.from(new Set(todas.map((o) => (o.fechaRegistro || '').slice(0, 7)).filter(Boolean))).sort().reverse();
  const emps = Array.from(new Set(todas.map((o) => o.empresa).filter(Boolean))).sort();
  const p = S.rep;
  const arr = todas.filter((o) => (!p.periodo || (o.fechaRegistro || '').slice(0, 7) === p.periodo) && (!p.empresa || o.empresa === p.empresa));
  const pend = arr.filter(abierta).length, cerr = arr.filter((o) => vis(o) === 'validada').length, venc = arr.filter((o) => vis(o) === 'vencida').length;
  const nombreMes = (m) => { const [y, mm] = m.split('-'); return MESES[+mm - 1].replace(/^./, (c) => c.toUpperCase()) + ' ' + y; };
  return cabecera('Reportes e indicadores', 'Calidad en cifras', 'Datos al ' + fDTy(new Date().toISOString())) +
    '<label class="f" for="p-per">Periodo<select class="in-t" id="p-per" data-in="repSel" data-k="periodo"><option value="">Todo</option>' + meses.map((m) => '<option value="' + m + '"' + (m === p.periodo ? ' selected' : '') + '>' + nombreMes(m) + '</option>').join('') + '</select></label>' +
    '<label class="f" for="p-emp">Contratista<select class="in-t" id="p-emp" data-in="repSel" data-k="empresa"><option value="">Todos</option>' + emps.map((e) => '<option' + (e === p.empresa ? ' selected' : '') + '>' + esc(e) + '</option>').join('') + '</select></label>' +
    '<div class="kpis"><div class="kpi warn"><b>' + pend + '</b><span>Pendientes</span></div><div class="kpi ok"><b>' + cerr + '</b><span>Cerradas</span></div></div>' +
    (venc ? '<div class="bar bad">' + venc + (venc === 1 ? ' vencida · Incluida' : ' vencidas · Incluidas') + ' en las ' + pend + ' pendientes</div>' : '') +
    barras(arr.length + (arr.length === 1 ? ' observación' : ' observaciones') + ' por distrito', arr, (o) => o.distrito || 'Sin distrito') +
    barras('Por contratista', arr, (o) => o.empresa || 'Sin contratista') +
    '<button class="btn pri" data-act="enviarmeExcel">Enviarme el Excel por correo</button>' +
    '<button class="btn sec" data-act="exportar">Descargar Excel en este equipo</button>' +
    '<div class="box info"><b class="t">Excel de obras y observaciones</b><p>Trae dos hojas: <b>Obras</b> (cada ODM con sus totales y si está habilitada o bloqueada para la liquidación parcial) y <b>Observaciones</b> (todas, incluidas las validadas). También te llega automáticamente por correo.</p></div>' +
    '<p class="meta" style="font-size:14px">Indicadores para ejecución y liquidación de obras.</p>';
}
function barras(titulo, arr, clave) {
  const m = {};
  arr.forEach((o) => { const k = clave(o); m[k] = m[k] || { t: 0, v: 0, a: 0 }; m[k].t++; if (vis(o) === 'vencida') m[k].v++; else if (abierta(o)) m[k].a++; });
  const filas = Object.entries(m).sort((a, b) => b[1].t - a[1].t).slice(0, 10);
  const max = filas.length ? filas[0][1].t : 1;
  return '<div class="card"><h3>' + esc(titulo) + '</h3>' + (filas.length ? '<div class="bars">' + filas.map(([k, v]) =>
    '<div><div class="l"><span>' + esc(k) + ' · ' + v.t + '</span><span class="meta" style="font-size:13px">' + (v.v ? v.v + ' venc.' : '') + '</span></div><div class="t"><i style="width:' + (v.v / max * 100) + '%;background:#B42335"></i><i style="width:' + (v.a / max * 100) + '%;background:#F6C945"></i><i style="width:' + ((v.t - v.v - v.a) / max * 100) + '%;background:#4360AC"></i></div></div>').join('') + '</div><p class="meta" style="font-size:13px">Rojo vencidas · Amarillo abiertas en plazo · Azul cerradas</p>' : '<div class="empty">Sin datos para este periodo.</div>') + '</div>';
}

/* ================= Contratista ================= */
function vInicioCon(todas) {
  const atender = todas.filter(porAtender).sort((a, b) => new Date(a.fechaLimite) - new Date(b.fechaLimite));
  const enVal = todas.filter((o) => vis(o) === 'descargo');
  return cabecera('Contratista · ' + S.user.empresa, 'Tus observaciones', 'Atiende los hallazgos y sustenta cada corrección.') +
    bannerCola() + bannerInstalar() +
    '<div class="kpis"><button class="kpi" data-act="filtro" data-e="abiertas"><b>' + atender.length + '</b><span>Por atender</span></button><button class="kpi" data-act="filtro" data-e="validacion"><b>' + enVal.length + '</b><span>En validación</span></button></div>' +
    (atender.length ? agrupar(atender).map((gr) => tarjetaGrupo(gr, (id, n, o) => '<button class="btn cta" data-go="#descargo/' + esc(id) + '">' + (n > 1 ? 'Registrar descargo de las ' + n : (vis(o) === 'rechazada' ? 'Volver a registrar descargo' : 'Registrar descargo')) + '</button>')).join('') : '<div class="empty">No tienes observaciones por atender.</div>') +
    '<button class="btn sec" data-go="#historial">Consultar historial</button>' +
    '<div class="box info"><b class="t">Cierre por el inspector</b><p>Enviar un descargo no cierra la observación. Debe ser revisado y validado.</p></div>';
}

async function vDescargo(id) {
  if (!id) {
    const todas = await cargarObs();
    const atender = todas.filter(porAtender).sort((a, b) => new Date(a.fechaLimite) - new Date(b.fechaLimite));
    return cabecera('Descargo', 'Elige la observación', 'Selecciona el hallazgo que ya corregiste.') +
      (atender.length ? agrupar(atender).map((gr) => tarjetaGrupo(gr, (gid, n) => '<button class="btn cta" data-go="#descargo/' + esc(gid) + '">' + (n > 1 ? 'Registrar descargo de las ' + n : 'Registrar descargo') + '</button>')).join('') : '<div class="empty">No tienes observaciones por atender.</div>');
  }
  if (!S.des || S.des.key !== id || !S.desItems) {
    const g = await api('obtenerGrupo', id.indexOf('G-') === 0 ? { grupo: id } : { id: id });
    S.desItems = g.items.filter((it) => porAtender(it.obs)).map((it) => it.obs);
    if (!S.des || S.des.key !== id) S.des = { key: id, clienteId: uid(), items: {}, adjunto: null };
  }
  const items = S.desItems, x = S.des;
  if (!items.length) return cabecera('Descargo', 'No hay observaciones por atender', 'Estas observaciones ya tienen descargo o están cerradas.') + '<button class="btn sec" data-go="#inicio">Volver al inicio</button>';
  const o0 = items[0], n = items.length;
  const listos = items.filter((o) => x.items[o.id] && x.items[o.id].foto).length;
  const venc = items.filter((o) => vis(o) === 'vencida').length;
  return cabecera('Descargo · ' + (n > 1 ? 'Inspección ' + (o0.grupoId || o0.id) : o0.id), 'Sustenta la corrección', 'ODM ' + esc(o0.odm) + ' · ' + esc(o0.empresa) + (n > 1 ? ' · ' + n + ' observaciones' : '')) +
    (venc ? '<div class="bar bad">El plazo venció el ' + esc(fDT(o0.fechaLimite)) + '. Los descargos quedarán como fuera de plazo.</div>' : '') +
    '<div class="box warn"><b class="t">Mismo ángulo y encuadre</b><p>Toma cada foto después de corregir el hallazgo, desde el mismo punto de la foto original. La cámara te muestra la foto anterior para guiarte.</p></div>' +
    items.map((o, k) => {
      const it = x.items[o.id] || {};
      const b = estadoBarra(o);
      return '<div class="card" style="gap:10px"><div class="bar ' + b.c + '">' + esc(b.t) + '</div><h3>' + (n > 1 ? (k + 1) + '. ' : '') + esc(o.tipo) + '</h3><div class="code">' + esc(o.id) + '</div><p class="meta" style="color:var(--navy)">' + esc(o.descripcion) + '</p>' +
        '<div class="row2"><div><b style="font-size:14px">Antes</b><div class="photo" style="margin-top:4px">' + imgFoto(o.fotoId, 'Antes') + '</div></div>' +
        '<div><b style="font-size:14px">Después</b><div class="photo" style="margin-top:4px">' + (it.foto ? '<img src="' + it.foto + '" alt="Después">' : '<span class="ph">Falta la foto</span>') + '</div></div></div>' +
        (it.gps ? '<a class="code" href="' + esc(mapsPunto(it.gps.lat, it.gps.lng)) + '" target="_blank" rel="noopener">📍 Ver ubicación de esta foto</a>' : '') +
        '<button class="btn ' + (it.foto ? 'sec' : 'cta') + '" data-act="fotoDes" data-id="' + esc(o.id) + '">' + ic('camera') + (it.foto ? ' Tomar otra foto' : ' Tomar foto del descargo') + '</button>' +
        '<label class="f" for="c-' + esc(o.id) + '">Comentario del contratista *<textarea class="in-t" id="c-' + esc(o.id) + '" data-in="desCampo" data-id="' + esc(o.id) + '" placeholder="Ej. Se repuso el paño de concreto y se corrigió la fisura.">' + esc(it.comentario || '') + '</textarea></label></div>';
    }).join('') +
    '<label class="f" for="x-adj">Adjunto adicional · Opcional<input class="in-t" id="x-adj" data-in="desAdj" type="file" accept="application/pdf,video/*,image/*"></label>' +
    (x.adjunto ? '<p class="meta" style="font-size:14px;margin-top:-8px">Adjunto: ' + esc(x.adjunto.nombre) + '</p>' : '<p class="meta" style="font-size:14px;margin-top:-8px">＋ Agregar PDF o video (máximo 10 MB)</p>') +
    '<p class="meta" style="font-size:14px;margin:0">Fecha, hora, usuario y ubicación se registran automáticamente.' + (n > 1 ? ' Puedes enviar ahora solo las que ya corregiste.' : '') + '</p><div id="x-err2"></div>' +
    '<button class="btn pri" data-act="enviarDes"' + (listos ? '' : ' disabled') + '>' + (n > 1 ? 'Enviar ' + listos + ' de ' + n + ' descargos al inspector' : 'Enviar al inspector') + '</button>' +
    '<div class="box info"><b class="t">Después del envío</b><p>El estado cambiará a «En validación» y la observación continuará abierta hasta que el inspector la valide.</p></div>';
}

async function vHistorial() {
  const todas = await cargarObs();
  const h = S.hist;
  const arr = todas.filter((o) => h === 'todas' || (h === 'abiertas' ? abierta(o) : !abierta(o)));
  return cabecera('Contratista · ' + S.user.empresa, 'Historial', 'Todas las observaciones de tu empresa.') +
    '<div class="chips">' + [['todas', 'Todas'], ['abiertas', 'Abiertas'], ['cerradas', 'Cerradas']].map((c) => '<button class="chip' + (h === c[0] ? ' on' : '') + '" data-act="hist" data-v="' + c[0] + '">' + c[1] + '</button>').join('') + '</div>' +
    lista(arr, 'No hay observaciones en esta vista.');
}

/* ================= Administración ================= */
async function vAccesos() {
  S.sols = await api('listarSolicitudes');
  const q = norm(S.qSol || '');
  const pend = S.sols.filter((s) => s.estado === 'Pendiente' && (!q || norm(s.nombre + ' ' + s.correo + ' ' + s.empresa).indexOf(q) >= 0));
  const rev = S.sols.filter((s) => s.estado !== 'Pendiente').slice(0, 5);
  return cabecera('Administración', 'Solicitudes de acceso', 'Solo tú autorizas el acceso y defines el perfil.') +
    '<div class="bar ' + (pend.length ? 'warn' : 'ok') + '">' + pend.length + (pend.length === 1 ? ' solicitud pendiente' : ' solicitudes pendientes') + '</div>' +
    '<label class="f" for="a-q">Buscar persona o correo<input class="in-t" id="a-q" data-in="qSol" value="' + esc(S.qSol || '') + '" placeholder="Buscar solicitud" autocomplete="off"></label>' +
    (pend.length ? pend.map((s) => '<button class="card click" data-go="#autorizar/' + esc(s.sol) + '"><h3>' + esc(s.nombre) + ' →</h3><p class="meta" style="color:var(--navy)">' + esc(s.perfil) + ' · ' + esc(s.empresa) + '</p><p class="meta" style="font-size:14px">' + esc(fDT(s.fecha)) + ' · ' + esc(s.correo) + '</p></button>').join('') : '<div class="empty">No hay solicitudes pendientes.</div>') +
    (rev.length ? '<h2>Revisadas recientemente</h2>' + rev.map((s) => '<div class="card"><b>' + esc(s.nombre) + '</b><div class="bar ' + (s.estado === 'Aprobada' ? 'ok' : 'bad') + '">' + esc(s.estado) + (s.usuarioId ? ' · ' + esc(s.usuarioId) : '') + '</div><p class="meta" style="font-size:14px">' + esc(s.perfil) + ' · ' + esc(s.empresa) + ' · ' + esc(fDT(s.fechaRevision)) + '</p></div>').join('') : '') +
    '<button class="btn sec" data-go="#usuarios">Ver usuarios autorizados</button>';
}

async function vAutorizar(sol) {
  if (!S.sols) S.sols = await api('listarSolicitudes');
  const s = S.sols.find((x) => x.sol === sol);
  if (!s) return cabecera('Administración', 'Solicitud no encontrada', '') + '<button class="btn sec" data-go="#accesos">Volver</button>';
  if (s.estado !== 'Pendiente') return cabecera('Administración · ' + s.sol, 'Solicitud ya revisada', esc(s.estado)) + '<button class="btn sec" data-go="#accesos">Volver</button>';
  const emp = await cargarEmpresas();
  const rol = s.perfil === 'Contratista' ? 'contratista' : 'inspector';
  const pref = { inspector: 'OQ-INS', contratista: 'OQ-CON', admin: 'OQ-ADM' };
  return cabecera('Administración · ' + s.sol, 'Autorizar acceso', 'Revisa los datos antes de asignar un ID.') +
    '<div class="card"><h3>' + esc(s.nombre) + '</h3><p class="meta" style="color:var(--navy)">' + esc(s.correo) + '<br>Empresa · ' + esc(s.empresa) + '<br>Solicitado · ' + esc(fDTy(s.fecha)) + '</p>' + (s.comentario ? '<p class="meta">Comentario: ' + esc(s.comentario) + '</p>' : '') + '</div>' +
    '<form novalidate data-form="aprobar" data-sol="' + esc(s.sol) + '" class="head" style="gap:16px">' +
    '<label class="f" for="z-rol">Perfil autorizado *<select class="in-t" id="z-rol" name="rol" data-in="rolPref">' + [['inspector', 'Inspector'], ['contratista', 'Contratista'], ['admin', 'Administrador']].map((r) => '<option value="' + r[0] + '"' + (r[0] === rol ? ' selected' : '') + '>' + r[1] + '</option>').join('') + '</select></label>' +
    '<label class="f" for="z-emp">Empresa *<select class="in-t" id="z-emp" name="empresa">' + emp.map((x) => '<option' + (x === s.empresa ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></label>' +
    '<label class="f" for="z-amb">Ámbito de acceso *<input class="in-t" id="z-amb" name="ambito" value="Todas las obras"></label>' +
    '<div class="box info"><b class="t">ID generado al aprobar</b><p>Formato: <span id="z-pref">' + pref[rol] + '</span>-0001. El ID será único y el usuario establecerá su contraseña desde el enlace que le llegará por correo.</p></div>' +
    '<button class="btn pri" type="submit">Aprobar y generar ID</button></form>' +
    '<div id="z-rech" hidden class="head" style="gap:12px"><label class="f" for="z-mot">Motivo para el solicitante *<textarea class="in-t" id="z-mot" placeholder="Ej. No se pudo verificar la empresa indicada."></textarea></label><button class="btn danger" data-act="confirmarRechazoSol" data-sol="' + esc(s.sol) + '">Confirmar: no aprobar</button></div>' +
    '<button class="btn sec" data-act="mostrarRechazoSol" id="z-btn-rech">No aprobar solicitud</button>' +
    '<p class="meta" style="font-size:14px">La decisión y tu usuario quedarán en el historial.</p>';
}

async function vUsuarios() {
  S.usuarios = await api('listarUsuarios');
  const q = norm(S.qUsu || '');
  const arr = S.usuarios.filter((u) => !q || norm(u.nombre + ' ' + u.correo + ' ' + u.id + ' ' + u.empresa).indexOf(q) >= 0);
  const est = { activo: ['ok', 'Activo'], pendiente: ['warn', 'Pendiente de activar'], deshabilitado: ['bad', 'Deshabilitado'] };
  return cabecera('Administración', 'Usuarios autorizados', S.usuarios.length + ' cuentas') +
    '<label class="f" for="u-q">Buscar<input class="in-t" id="u-q" data-in="qUsu" value="' + esc(S.qUsu || '') + '" placeholder="Nombre, correo, ID o empresa" autocomplete="off"></label>' +
    arr.map((u) => { const e = est[u.estado] || ['info', u.estado]; return '<div class="card"><h3>' + esc(u.nombre) + '</h3><div class="code">' + esc(u.id) + '</div><p class="meta" style="color:var(--navy)">' + esc(rolTxt(u.rol)) + ' · ' + esc(u.empresa) + '<br>' + esc(u.correo) + '</p><div class="bar ' + e[0] + '">' + esc(e[1]) + (u.ultimoIngreso ? ' · Último ingreso ' + esc(fDT(u.ultimoIngreso)) : '') + '</div>' +
      (u.id !== S.user.id ? '<div class="row2"><button class="btn ' + (u.estado === 'deshabilitado' ? 'sec' : 'danger') + '" style="min-height:46px;font-size:15px" data-act="estadoUsu" data-id="' + esc(u.id) + '" data-e="' + (u.estado === 'deshabilitado' ? 'activo' : 'deshabilitado') + '">' + (u.estado === 'deshabilitado' ? 'Habilitar' : 'Deshabilitar') + '</button><button class="btn sec" style="min-height:46px;font-size:15px" data-act="reenviar" data-id="' + esc(u.id) + '">' + (u.estado === 'pendiente' ? 'Reenviar activación' : 'Enviar nueva clave') + '</button></div>' : '') + '</div>'; }).join('');
}

async function vAjustes() {
  const e = await api('estadoODM');
  return cabecera('Administración', 'Conexiones y datos', 'Catálogo de ODM y almacenamiento del piloto.') +
    '<div class="card"><h3>Catálogo de ODM</h3><div style="font-size:40px;font-weight:700;color:var(--blue);line-height:1.1">' + e.total + '</div><p class="meta" style="color:var(--navy)">ODM disponibles para búsqueda' + (e.ultima ? '<br>Última actualización · ' + esc(e.ultima) : '') + '</p>' +
    '<label class="btn pri" for="aj-arch" style="margin-top:6px">Importar archivo de ODM (Excel o CSV)</label><input class="vis" id="aj-arch" data-in="importar" type="file" accept=".csv,.xlsx,.xls,text/csv">' +
    '<button class="btn sec" data-act="syncCorreo">Sincronizar desde el correo ahora</button>' +
    '<p class="meta" style="font-size:14px">Exporta la lista "OBRAS DE DISTRIBUCIÓN" desde SharePoint (Exportar → CSV) y súbela aquí. Las ODM nuevas se agregan y las existentes se actualizan; las observaciones no se tocan.</p></div>' +
    '<div class="box info"><b class="t">Actualización automática diaria</b><p>Un flujo de Power Automate puede enviar cada mañana la lista completa de ODM a <b>' + esc(e.cuenta) + '</b> con el asunto exacto <b>' + esc(e.asunto) + '</b> y un archivo CSV adjunto. OBRAS Q lo revisa cada hora.</p></div>' +
    '<div class="card"><h3>Dónde se guardan los datos</h3><p class="meta" style="color:var(--navy)">Registros: hoja de cálculo "OBRAS Q" en Google Drive de ' + esc(e.cuenta) + '.<br>Fotos y adjuntos: carpeta OBRAS Q → Fotos y Descargos.<br>Avisos: correos automáticos desde esa cuenta.</p></div>';
}

/* ================= Router y render ================= */
const RUTAS = {
  login: vLogin, solicitar: vSolicitar, enviada: vEnviada, estado: vEstado, activar: (t) => vActivar(t), clave: (t) => vActivar(t), recuperar: vRecuperar,
  inicio: vInicio, registrar: vRegistrar, registrar2: vRegistrar2, registrada: vRegistrada, consulta: vConsulta, mapa: vMapa, obs: vObs,
  validar: vValidar, rechazar: vRechazar, cerrada: vCerrada, descargos: vDescargos, descargo: vDescargo, liquidacion: vLiquidacion,
  reportes: vReportes, historial: vHistorial, accesos: vAccesos, autorizar: vAutorizar, usuarios: vUsuarios, ajustes: vAjustes
};
const PUBLICAS = ['login', 'solicitar', 'enviada', 'estado', 'activar', 'clave', 'recuperar'];
const PERMISOS = {
  registrar: 'ins', registrar2: 'ins', registrada: 'ins', validar: 'ins', rechazar: 'ins', cerrada: 'ins', descargos: 'ins', liquidacion: 'ins', reportes: 'ins',
  descargo: 'con', historial: 'con', accesos: 'adm', autorizar: 'adm', usuarios: 'adm', ajustes: 'adm'
};

function rolTxt(r) { return { inspector: 'Inspector', contratista: 'Contratista', admin: 'Administrador' }[r] || r; }
function go(h) { if (location.hash === h) render(); else location.hash = h; }
function ruta() {
  const h = decodeURIComponent((location.hash || '').replace(/^#/, ''));
  const i = h.indexOf('/');
  return i < 0 ? [h, ''] : [h.slice(0, i), h.slice(i + 1)];
}

function pintarTabs(nombre) {
  const t = $('#tabs'), me = $('#btn-me'), foot = $('#foot'), main = $('#vista');
  if (!S.user || PUBLICAS.indexOf(nombre) >= 0) { t.hidden = true; me.hidden = true; foot.hidden = false; main.classList.add('pub'); return; }
  foot.hidden = true; main.classList.remove('pub');
  me.hidden = false; me.textContent = iniciales(S.user.nombre);
  let items;
  if (esContratista()) items = [['inicio', 'home', 'Inicio', ['inicio']], ['descargo', 'plus', 'Descargo', ['descargo']], ['consulta', 'search', 'Consulta', ['consulta', 'mapa', 'obs']], ['historial', 'clock', 'Historial', ['historial']]];
  else if (esAdmin()) items = [['inicio', 'home', 'Inicio', ['inicio', 'registrar', 'registrar2', 'registrada', 'consulta', 'mapa', 'obs', 'validar', 'rechazar', 'cerrada', 'descargos', 'liquidacion', 'reportes']], ['accesos', 'check', 'Accesos', ['accesos', 'autorizar']], ['usuarios', 'users', 'Usuarios', ['usuarios']], ['ajustes', 'sliders', 'Ajustes', ['ajustes']]];
  else items = [['inicio', 'home', 'Inicio', ['inicio', 'descargos', 'validar', 'rechazar', 'cerrada', 'liquidacion']], ['registrar', 'plus', 'Registrar', ['registrar', 'registrar2', 'registrada']], ['consulta', 'search', 'Consulta', ['consulta', 'mapa', 'obs']], ['reportes', 'chart', 'Reportes', ['reportes']]];
  t.innerHTML = items.map((x) => '<button class="tab' + (x[3].indexOf(nombre) >= 0 ? ' on' : '') + '" data-go="#' + x[0] + '"' + (x[3].indexOf(nombre) >= 0 ? ' aria-current="page"' : '') + '>' + ic(x[1]) + x[2] + '</button>').join('');
  t.hidden = false;
}

async function render() {
  const n = ++S.renderN;
  let [nombre, param] = ruta();
  const main = $('#vista');
  if (!apiConfigurada()) { pintarTabs('login'); main.innerHTML = vSinConfig(); return; }
  if (!RUTAS[nombre]) nombre = S.token ? 'inicio' : 'login';
  if (PUBLICAS.indexOf(nombre) < 0 && !S.token) {
    try { sessionStorage.setItem('oq.volver', location.hash); } catch (e) { /* nada */ }
    return go('#login');
  }
  if (nombre === 'login' && S.token) return go('#inicio');
  const perm = PERMISOS[nombre];
  if (perm && S.user && ((perm === 'ins' && !esInspector()) || (perm === 'con' && !esContratista() && !esAdmin()) || (perm === 'adm' && !esAdmin()))) return go('#inicio');
  pintarTabs(nombre);
  S.despues = null;
  let html;
  try {
    const r = RUTAS[nombre](param);
    if (r && typeof r.then === 'function') { carga(true); try { html = await r; } finally { carga(false); } }
    else html = r;
  } catch (e) {
    if (e.sesion) return;
    html = errorBox(e.message) + '<button class="btn sec" data-act="reintentar">Reintentar</button>';
  }
  if (n !== S.renderN) return;
  main.innerHTML = html;
  window.scrollTo(0, 0);
  if (S.despues) { const f = S.despues; S.despues = null; f(); }
}

/* ================= Acciones ================= */
function errEn(sel, msg) { const el = $(sel); if (el) { el.innerHTML = msg ? errorBox(msg) : ''; if (msg) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }

const ACT = {
  reintentar: () => render(),
  verPw: (el) => { const i = el.parentNode.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; },
  consultarEstado: () => { S.estadoRes = null; go('#estado'); setTimeout(() => { const f = document.querySelector('[data-form=estado]'); if (f && S.solicitud) f.requestSubmit(); }, 50); },
  nuevaSolicitud: () => { S.estadoRes = null; S.solErr = null; go('#solicitar'); },
  filtro: (el) => { S.f.estado = el.dataset.e; S.f.mias = !esAdmin(); S.f.q = ''; S.f.distrito = ''; S.f.empresa = ''; go('#consulta'); },
  mias: (el) => { S.f.mias = el.dataset.v === '1'; render(); },
  hist: (el) => { S.hist = el.dataset.v; render(); },
  verODM: (el) => { S.f = { q: el.dataset.odm, distrito: '', estado: el.dataset.todas ? 'todas' : 'abiertas', empresa: '', mias: false }; go('#consulta'); },
  nuevaObs: () => { S.reg = null; try { localStorage.removeItem('oq.borrador'); } catch (e) { /* nada */ } go('#registrar'); },
  cambiarODM: () => { S.reg.odm = null; S.reg.manual = false; S.reg.direccion = undefined; render(); setTimeout(() => { const i = $('#r-odm'); if (i) i.focus(); }, 30); },
  elegirODM: (el) => { const o = S.sugg[+el.dataset.i]; S.reg.odm = o; S.reg.manual = false; S.reg.empresa = o.empresa; S.reg.direccion = undefined; render(); },
  odmManual: () => { S.reg.manual = true; S.reg.odm = null; S.reg.odmManual = S.reg.q || ''; S.reg.direccion = undefined; render(); },
  guardarBorrador: () => { const r = S.reg; guardarLS('oq.borrador', { clienteId: r.clienteId, odm: r.odm, manual: r.manual, odmManual: r.odmManual, empresa: r.empresa, distrito: r.distrito, items: [], cur: Object.assign(nuevoItem(), { tipo: r.cur.tipo, descripcion: r.cur.descripcion, comentario: r.cur.comentario }) }); toast('Borrador guardado en este celular (sin fotos).'); },
  quitarItem: (el) => { S.reg.items.splice(+el.dataset.i, 1); render(); },
  continuarReg: () => {
    const r = S.reg, c = r.cur;
    const falta = [];
    if (r.manual) { if (!(r.odmManual || '').trim()) falta.push('N° de ODM'); if (!r.empresa) falta.push('contratista'); }
    else if (!r.odm) falta.push('ODM (búscala y selecciónala de la lista)');
    if (!c.tipo) falta.push('tipo de observación');
    if (!(c.descripcion || '').trim()) falta.push('descripción');
    if (falta.length) return errEn('#r-err', 'Completa: ' + falta.join(', ') + '.');
    go('#registrar2');
  },
  terminarSinOtra: () => { S.reg.cur = nuevoItem(); ACT.registrarObs(); },
  agregarOtra: () => {
    const r = S.reg, c = r.cur;
    if (!c.foto) return errEn('#r2-err', 'Toma la foto de esta observación antes de añadir otra.');
    r.items.push(c);
    r.cur = nuevoItem();
    toast('Observación ' + r.items.length + ' agregada. Describe la siguiente.');
    go('#registrar');
  },
  ubicManual: () => { S.reg.cur.manualUbic = true; render(); setTimeout(() => { const i = $('#r-dir'); if (i) i.focus(); }, 30); },
  usarGPS: () => { S.reg.cur.manualUbic = false; buscarGPS(); },
  fotoReg: async () => {
    const r = S.reg, c = r.cur;
    const shot = await abrirCamara({ titulo: 'Foto de la observación' });
    if (!shot) return;
    if (!c.manualUbic) { carga(true); const g = await gps(8000); carga(false); if (g) c.gps = g; }
    const odm = r.manual ? r.odmManual : r.odm.odm, emp = r.manual ? r.empresa : r.odm.empresa;
    c.fechaFoto = shot.fecha.toISOString();
    c.foto = sellarFoto(shot, [fNum(c.fechaFoto), corto(r.direccion || (c.gps ? c.gps.lat + ', ' + c.gps.lng : 'Sin GPS'), 46), 'ODM ' + odm + ' · ' + emp]);
    if (!shot.vivo && shot.modificado && Date.now() - shot.modificado.getTime() > 2 * 3600e3) toast('Atención: la foto parece antigua. Debe tomarse en el momento, en campo.', 6000);
    render();
  },
  registrarObs: async () => {
    const r = S.reg, c = r.cur;
    const lista = r.items.slice();
    if (c.foto && c.tipo && (c.descripcion || '').trim()) lista.push(c);
    if (!lista.length) return errEn('#r2-err', 'Toma la foto de la observación.');
    if (!(r.direccion || '').trim()) return errEn('#r2-err', 'Completa la dirección de la obra.');
    const datos = {
      clienteId: r.clienteId, odm: r.manual ? r.odmManual.trim() : r.odm.odm, direccion: (r.direccion || '').trim(),
      empresa: r.manual ? r.empresa : undefined, distrito: r.manual ? r.distrito : undefined,
      items: lista.map((it) => ({ tipo: it.tipo, descripcion: it.descripcion.trim(), comentario: (it.comentario || '').trim(), foto: it.foto, fechaFoto: it.fechaFoto,
        lat: it.gps && !it.manualUbic ? it.gps.lat : null, lng: it.gps && !it.manualUbic ? it.gps.lng : null }))
    };
    try {
      const res = await conCarga(() => api('registrarInspeccion', datos));
      S.ultimo = { res: res }; S.reg = null; try { localStorage.removeItem('oq.borrador'); } catch (e) { /* nada */ }
      invalidarObs(); go('#registrada/' + res.grupoId);
    } catch (e) {
      if (!e.offline) return errEn('#r2-err', e.message);
      try {
        await Cola.poner({ clienteId: r.clienteId, accion: 'registrarInspeccion', datos: datos, creado: new Date().toISOString(), titulo: lista.length + ' observación(es) ODM ' + datos.odm });
        S.ultimo = { local: true, odm: datos.odm, descripcion: datos.items[0].descripcion, fecha: datos.items[0].fechaFoto, cantidad: lista.length }; S.reg = null;
        try { localStorage.removeItem('oq.borrador'); } catch (er) { /* nada */ }
        await contarCola(); go('#registrada/local');
      } catch (er) { errEn('#r2-err', 'Sin conexión y no se pudo guardar en el celular. Inténtalo cuando tengas internet.'); }
    }
  },
  sincronizar: () => sincronizarCola(true),
  fotoDes: async (el) => {
    const o = S.desItems.find((x) => x.id === el.dataset.id); if (!o) return;
    const it = S.des.items[o.id] || (S.des.items[o.id] = { comentario: '' });
    const shot = await abrirCamara({ titulo: 'Foto del descargo · ' + o.id, ref: fotoUrl(o.fotoId) });
    if (!shot) return;
    carga(true); const g = await gps(8000); carga(false);
    if (g) it.gps = g;
    it.fechaFoto = shot.fecha.toISOString();
    it.foto = sellarFoto(shot, [fNum(it.fechaFoto), corto(o.direccion || o.distrito || 'ODM ' + o.odm, 46), 'DESCARGO · ' + o.id]);
    if (!shot.vivo && shot.modificado && Date.now() - shot.modificado.getTime() > 2 * 3600e3) toast('Atención: la foto parece antigua. Debe tomarse después de la corrección.', 6000);
    render();
  },
  enviarDes: async () => {
    const x = S.des;
    const listos = S.desItems.filter((o) => x.items[o.id] && x.items[o.id].foto);
    if (!listos.length) return errEn('#x-err2', 'Toma al menos una foto del descargo.');
    const sinCom = listos.filter((o) => !(x.items[o.id].comentario || '').trim());
    if (sinCom.length) return errEn('#x-err2', 'Escribe el comentario de: ' + sinCom.map((o) => o.id).join(', ') + '.');
    const datos = {
      adjunto: x.adjunto,
      items: listos.map((o) => { const it = x.items[o.id]; return { clienteId: x.clienteId + ':' + o.id, id: o.id, comentario: it.comentario.trim(), foto: it.foto, fechaFoto: it.fechaFoto, lat: it.gps ? it.gps.lat : null, lng: it.gps ? it.gps.lng : null }; })
    };
    const destino = '#obs/' + listos[0].id;
    try {
      await conCarga(() => api('registrarDescargos', datos));
      S.des = null; S.desItems = null; S.det = null; invalidarObs();
      toast(listos.length > 1 ? listos.length + ' descargos enviados. El inspector recibió el aviso.' : 'Descargo enviado. El inspector recibió el aviso.');
      go(destino);
    } catch (e) {
      if (!e.offline) return errEn('#x-err2', e.message);
      try {
        await Cola.poner({ clienteId: x.clienteId, accion: 'registrarDescargos', datos: datos, creado: new Date().toISOString(), titulo: listos.length + ' descargo(s) ODM ' + listos[0].odm });
        S.des = null; S.desItems = null; await contarCola(); toast('Sin conexión: los descargos se guardaron en el celular y se enviarán al volver el internet.', 6000); go('#inicio');
      } catch (er) { errEn('#x-err2', 'Sin conexión y no se pudo guardar en el celular.'); }
    }
  },
  decidir: (el) => { S.val.dec[el.dataset.id].accion = el.dataset.v; render(); },
  guardarRevision: async () => {
    const items = S.valItems, v = S.val;
    const decs = items.map((it) => { const d = v.dec[it.obs.id]; return { id: it.obs.id, accion: d.accion, motivo: (d.motivo || '').trim(), indicaciones: (d.indicaciones || '').trim() }; });
    const val = decs.filter((d) => d.accion === 'validar'), rech = decs.filter((d) => d.accion === 'rechazar');
    const falt = rech.filter((d) => !d.motivo || !d.indicaciones);
    if (falt.length) return errEn('#v-err', 'Completa el motivo y las indicaciones de: ' + falt.map((d) => d.id).join(', ') + '.');
    if (val.length) {
      if (!(v.comun || '').trim()) return errEn('#v-err', 'Escribe el comentario del inspector para las observaciones validadas.');
      if (!$('#v-ang').checked) return errEn('#v-err', 'Confirma que la evidencia validada corresponde al mismo ángulo y encuadre.');
      val.forEach((d) => { d.comentario = v.comun.trim(); d.mismoAngulo = true; });
    }
    try {
      await conCarga(() => api('revisarVarios', { decisiones: decs }));
      invalidarObs(); S.det = null; S.val = null;
      if (decs.length === 1 && val.length) return go('#cerrada/' + decs[0].id);
      toast('Revisión guardada: ' + val.length + ' validada' + (val.length === 1 ? '' : 's') + ' y ' + rech.length + ' rechazada' + (rech.length === 1 ? '' : 's') + '. La contratista recibió el correo.', 6000);
      go(decs.length === 1 ? '#obs/' + decs[0].id : '#descargos');
    } catch (e) { errEn('#v-err', e.message); }
  },
  enviarmeExcel: async () => {
    try { const r = await conCarga(() => api('enviarmeExcel')); toast('Listo. Te enviamos el Excel a ' + r.correo + '.', 6000); }
    catch (e) { toast(e.message, 6000); }
  },
  exportar: async () => {
    try {
      await conCarga(() => cargarScript('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'));
      const todas = await cargarObs();
      const p = S.rep;
      const arr = todas.filter((o) => (!p.periodo || (o.fechaRegistro || '').slice(0, 7) === p.periodo) && (!p.empresa || o.empresa === p.empresa));
      const txt = { pendiente: 'Pendiente', vencida: 'Vencida', descargo: 'En validación', rechazada: 'Rechazada', validada: 'Cerrada' };
      const filas = arr.map((o) => ({ 'Observación': o.id, 'Inspección': o.grupoId || o.id, 'ODM': o.odm, 'Estado': txt[vis(o)], 'Contratista': o.empresa, 'Distrito': o.distrito, 'Dirección': o.direccion, 'Tipo': o.tipo, 'Descripción': o.descripcion, 'Inspector': o.inspectorNombre, 'Registrada': fNum(o.fechaRegistro), 'Fecha límite': fNum(o.fechaLimite), 'Cerrada': o.fechaCierre ? fNum(o.fechaCierre) : '', 'Ubicación de la foto': o.lat && o.lng ? mapsPunto(o.lat, o.lng) : '' }));
      const XLSX = window.XLSX; const wb = XLSX.utils.book_new(); const ws = XLSX.utils.json_to_sheet(filas);
      const obras = estadoODMs(arr).map((e) => ({ 'ODM': e.odm, 'Contratista': e.empresa, 'Distrito': e.distrito, 'Cliente': e.cliente, 'Observaciones': e.total, 'Abiertas': e.abiertas, 'Validadas': e.cerradas, 'Liquidación parcial': e.estado === 'bloqueada' ? 'BLOQUEADA' : 'HABILITADA', 'Detalle': e.estado === 'bloqueada' ? e.bloquean + ' con ' + CFG.PLAZO_DIAS + '+ días' : (e.abiertas ? e.abiertas + ' abiertas en plazo' : 'Todas cerradas') }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(obras), 'Obras');
      XLSX.utils.book_append_sheet(wb, ws, 'Observaciones');
      XLSX.writeFile(wb, 'OBRAS_Q_reporte_' + new Date().toISOString().slice(0, 10) + '.xlsx');
    } catch (e) { toast(e.message); }
  },
  mostrarRechazoSol: () => { $('#z-rech').hidden = false; $('#z-btn-rech').hidden = true; $('#z-mot').focus(); },
  confirmarRechazoSol: async (el) => {
    const motivo = $('#z-mot').value.trim();
    if (!motivo) return toast('Escribe el motivo para el solicitante.');
    try { await conCarga(() => api('rechazarSolicitud', { sol: el.dataset.sol, motivo: motivo })); toast('Solicitud no aprobada. Se avisó por correo al solicitante.'); go('#accesos'); }
    catch (e) { toast(e.message); }
  },
  estadoUsu: async (el) => {
    try { await conCarga(() => api('cambiarEstadoUsuario', { id: el.dataset.id, estado: el.dataset.e })); toast(el.dataset.e === 'deshabilitado' ? 'Cuenta deshabilitada.' : 'Cuenta habilitada.'); render(); }
    catch (e) { toast(e.message); }
  },
  reenviar: async (el) => {
    try { await conCarga(() => api('reenviarActivacion', { id: el.dataset.id })); toast('Se envió el enlace por correo.'); }
    catch (e) { toast(e.message); }
  },
  syncCorreo: async () => {
    try { const r = await conCarga(() => api('sincronizarODM')); toast(r.mensaje + (r.archivos ? ' Nuevas: ' + r.nuevos + ', actualizadas: ' + r.actualizados + '.' : ''), 6000); render(); }
    catch (e) { toast(e.message, 6000); }
  },
  instalar: async () => { if (!S.instalar) return; S.instalar.prompt(); await S.instalar.userChoice; S.instalar = null; cerrarMenu(); render(); },
  noInstalar: () => { guardarLS('oq.noInstalar', true); render(); },
  salir: async () => {
    try { await api('logout', { token: S.token }); } catch (e) { /* igual se cierra */ }
    cerrarSesionLocal(); cerrarMenu(); go('#login');
  },
  cerrarMenu: () => cerrarMenu()
};

async function buscarGPS(silencioso) {
  const r = S.reg; if (!r || !r.cur) return;
  const c = r.cur;
  c.gpsBuscando = true; if (!silencioso) render();
  const g = await gps(10000);
  c.gpsBuscando = false;
  if (g) c.gps = g;
  if (location.hash.indexOf('#registrar2') === 0 && !silencioso) render();
}

const FORM = {
  login: async (f) => {
    const id = f.id.value.trim(), pw = f.password.value;
    if (!id || !pw) return errEn('#l-err', 'Escribe tu ID y tu contraseña.');
    try {
      const r = await conCarga(() => api('login', { id: id, password: pw }));
      guardarSesion(r); invalidarObs();
      let v = ''; try { v = sessionStorage.getItem('oq.volver') || ''; sessionStorage.removeItem('oq.volver'); } catch (e) { /* nada */ }
      go(v && v.indexOf('#login') < 0 ? v : '#inicio');
      sincronizarCola(false);
    } catch (e) { errEn('#l-err', e.message); }
  },
  solicitar: async (f) => {
    const d = { nombre: f.nombre.value.trim(), correo: f.correo.value.trim(), empresa: f.empresa.value, perfil: f.perfil.value, acepta: f.acepta.checked };
    const e = {};
    if (!d.nombre) e.nombre = 'Este campo es obligatorio.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.correo)) e.correo = 'Ingresa un correo válido.';
    if (!d.empresa) e.empresa = 'Selecciona tu empresa.';
    if (!d.acepta) e.acepta = 'Debes aceptar el tratamiento de datos.';
    S.solForm = d;
    if (Object.keys(e).length) { S.solErr = e; return render(); }
    try {
      S.solicitud = await conCarga(() => api('solicitarAcceso', d));
      S.solErr = null; S.solForm = null; go('#enviada');
    } catch (er) {
      S.solErr = er.message === 'YA_EXISTE' ? { existe: true } : { general: er.message };
      S.solicitud = { correo: d.correo };
      render();
    }
  },
  estado: async (f) => {
    try { S.estadoRes = await conCarga(() => api('consultarSolicitud', { correo: f.correo.value.trim() })); render(); }
    catch (e) { toast(e.message); }
  },
  actualizarSol: async (f) => {
    try { S.estadoRes = await conCarga(() => api('actualizarSolicitud', { correo: S.estadoRes.correo, empresa: f.empresa.value, comentario: f.comentario.value })); toast('Solicitud actualizada. El administrador la revisará.'); render(); }
    catch (e) { toast(e.message); }
  },
  definirPw: async (f) => {
    const p1 = f.p1.value, p2 = f.p2.value;
    if (p1.length < 8 || !/[A-Za-z]/.test(p1) || !/\d/.test(p1)) return errEn('#p-err', 'La contraseña debe tener al menos 8 caracteres, con letras y números.');
    if (p1 !== p2) return errEn('#p-err', 'Las contraseñas no coinciden.');
    try {
      const r = await conCarga(() => api('definirPassword', { token: f.dataset.token, password: p1 }));
      guardarSesion(r); toast('Listo. Ya puedes usar OBRAS Q. Tu ID es ' + r.usuario.id + '.', 6000); go('#inicio');
    } catch (e) { errEn('#p-err', e.message); }
  },
  recuperar: async (f) => {
    try { await conCarga(() => api('recuperar', { correo: f.correo.value.trim() })); S.recEnviado = true; render(); }
    catch (e) { toast(e.message); }
  },
  validar: async (f) => {
    const com = f.comentario.value.trim();
    if (!com) return errEn('#v-err', 'Escribe el comentario del inspector.');
    if (!f.mismoAngulo.checked) return errEn('#v-err', 'Confirma que la evidencia corresponde al mismo ángulo y encuadre.');
    try { await conCarga(() => api('validar', { id: f.dataset.id, comentario: com, mismoAngulo: true })); invalidarObs(); S.det = null; go('#cerrada/' + f.dataset.id); }
    catch (e) { errEn('#v-err', e.message); }
  },
  rechazar: async (f) => {
    const m = f.motivo.value.trim(), i = f.indicaciones.value.trim();
    if (!m || !i) return errEn('#x-err', 'Completa el motivo y las indicaciones.');
    try { await conCarga(() => api('rechazar', { id: f.dataset.id, motivo: m, indicaciones: i })); invalidarObs(); S.det = null; toast('Descargo rechazado. La contratista recibió las indicaciones.'); go('#obs/' + f.dataset.id); }
    catch (e) { errEn('#x-err', e.message); }
  },
  liquidacion: (f) => { const v = f.odm.value.trim(); if (v) go('#liquidacion/' + v); },
  aprobar: async (f) => {
    try {
      const r = await conCarga(() => api('aprobarSolicitud', { sol: f.dataset.sol, rol: f.rol.value, empresa: f.empresa.value, ambito: f.ambito.value.trim() }));
      toast('Aprobado con el ID ' + r.id + '. Se envió el enlace de activación por correo.', 6000); go('#accesos');
    } catch (e) { toast(e.message); }
  }
};

let tBuscar;
const IN = {
  regCampo: (el) => {
    const k = el.dataset.k;
    if (k.indexOf('cur.') === 0) S.reg.cur[k.slice(4)] = el.value; else S.reg[k] = el.value;
    if (k === 'direccion') { const b = document.querySelector('[data-act=registrarObs]'); if (b) b.disabled = !((S.reg.cur.foto || S.reg.items.length) && el.value.trim()); }
  },
  buscarODM: (el) => {
    S.reg.q = el.value;
    clearTimeout(tBuscar);
    const q = el.value.trim();
    const box = $('#sugg');
    if (q.length < 3) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="sugg"><button disabled>Buscando…</button></div>';
    tBuscar = setTimeout(async () => {
      try {
        const res = await api('buscarODM', { q: q });
        if (S.reg.q !== el.value) return;
        S.sugg = res;
        box.innerHTML = '<div class="sugg">' + (res.length ? res.map((o, i) => '<button data-act="elegirODM" data-i="' + i + '"><b>' + esc(o.odm) + '</b> · ' + esc(o.empresa) + (o.distrito ? ' · ' + esc(o.distrito) : '') + '<small>' + esc(o.cliente) + (o.ov ? ' · OV ' + esc(o.ov) : '') + '</small></button>').join('') : '<button disabled>No se encontró en la lista de ODM.</button>') +
          '<button data-act="odmManual"><b>Registrar la ODM manualmente</b><small>Si aún no está en la lista</small></button></div>';
      } catch (e) {
        box.innerHTML = '<div class="sugg"><button disabled>' + esc(e.offline ? 'Sin conexión para buscar.' : e.message) + '</button><button data-act="odmManual"><b>Registrar la ODM manualmente</b></button></div>';
      }
    }, 350);
  },
  filtroQ: (el) => { S.f.q = el.value; const arr = filtrarObs(S.obs || []); $('#res').innerHTML = resumenFiltro(arr) + lista(arr, 'Sin resultados: ajusta los filtros o limpia la búsqueda.'); },
  filtroSel: (el) => { S.f[el.dataset.k] = el.value; render(); },
  repSel: (el) => { S.rep[el.dataset.k] = el.value; render(); },
  mapDistrito: (el) => { S.mapDistrito = el.value; S.mapSel = null; render(); },
  qDes: (el) => { S.qDes = el.value; const q = norm(el.value); const arr = (S.obs || []).filter((o) => vis(o) === 'descargo' && (!q || norm(o.odm + ' ' + o.empresa + ' ' + o.id).indexOf(q) >= 0)); $('#res-des').innerHTML = listaDescargos(arr); },
  qSol: (el) => { S.qSol = el.value; clearTimeout(tBuscar); tBuscar = setTimeout(render, 400); },
  qUsu: (el) => { S.qUsu = el.value; clearTimeout(tBuscar); tBuscar = setTimeout(render, 400); },
  desCampo: (el) => { const id = el.dataset.id; (S.des.items[id] = S.des.items[id] || { comentario: '' }).comentario = el.value; },
  valCampo: (el) => { S.val.dec[el.dataset.id][el.dataset.k] = el.value; },
  valComun: (el) => { S.val.comun = el.value; },
  liqQ: (el) => {
    S.qLiq = el.value;
    const fil = filtrarLiq(S.liqLista || [], el.value);
    $('#liq-res').innerHTML = fil.length ? fil.map(tarjetaLiq).join('') : '<div class="empty">Ninguna ODM con observaciones coincide.</div>';
    clearTimeout(tBuscar);
    const q = el.value.trim(), cat = $('#liq-cat');
    if (q.length < 3) { cat.innerHTML = ''; return; }
    tBuscar = setTimeout(async () => {
      try {
        const conObs = {}; (S.liqLista || []).forEach((e) => { conObs[e.odm] = true; });
        const res = (await api('buscarODM', { q: q })).filter((o) => !conObs[o.odm]);
        if (S.qLiq !== el.value) return;
        cat.innerHTML = res.length ? '<h2>Otras ODM del catálogo</h2>' + res.map((o) => tarjetaLiq({ odm: o.odm, empresa: o.empresa, distrito: o.distrito, cliente: o.cliente, total: 0, abiertas: 0, bloquean: 0, cerradas: 0, estado: 'habilitada' })).join('') : '';
      } catch (e) { cat.innerHTML = ''; }
    }, 400);
  },
  desAdj: async (el) => {
    const f = el.files[0]; if (!f) { S.des.adjunto = null; return; }
    if (f.size > 10 * 1024 * 1024) { el.value = ''; return toast('El archivo pesa más de 10 MB. Usa uno más liviano.'); }
    S.des.adjunto = { nombre: f.name, data: await leerArchivo(f) };
    toast('Adjunto listo: ' + f.name);
  },
  rolPref: (el) => { const p = $('#z-pref'); if (p) p.textContent = { inspector: 'OQ-INS', contratista: 'OQ-CON', admin: 'OQ-ADM' }[el.value]; },
  importar: async (el) => {
    const f = el.files[0]; if (!f) return;
    try {
      await conCarga(() => cargarScript('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'));
      const XLSX = window.XLSX;
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array', raw: false });
      const filas = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: false });
      const mapeadas = mapearODM(filas);
      let nuevos = 0, act = 0;
      await conCarga(async () => {
        for (let i = 0; i < mapeadas.length; i += 800) {
          const r = await api('importarODM', { filas: mapeadas.slice(i, i + 800) });
          nuevos += r.nuevos; act += r.actualizados;
        }
      });
      toast('Catálogo actualizado: ' + nuevos + ' ODM nuevas y ' + act + ' actualizadas.', 6000);
      render();
    } catch (e) { toast(e.message, 7000); }
    el.value = '';
  }
};

const SINONIMOS = {
  ODM: ['odm', 'odmobrlclingot', 'odmobr', 'odmobrlcling'], OV: ['ov', 'ordendeventa', 'ordenventa'], LCL: ['lcl', 'lclobras'],
  Cliente: ['cliente', 'clientedescripcion'], Distrito: ['distrito', 'distritos'], Empresa: ['empresa', 'empresacolaboradora', 'contratista'],
  Direccion: ['direccion', 'ubicaciondeltrabajo', 'ubicacion'], Inspector: ['inspector', 'inspectorpluz'], TipoObra: ['tipodeobra', 'tipoobra'], EstadoObra: ['estadodelaobra', 'estadoobra']
};
function mapearODM(filas) {
  if (!filas.length) throw new Error('El archivo está vacío.');
  const claves = Object.keys(filas[0]);
  const mapa = {};
  Object.keys(SINONIMOS).forEach((c) => { const k = claves.find((x) => SINONIMOS[c].indexOf(norm(x)) >= 0); if (k) mapa[c] = k; });
  if (!mapa.ODM) throw new Error('No encontré la columna de ODM. Debe llamarse como en SharePoint ("ODM OBR / LCL ING / OT") o "ODM".');
  return filas.map((o) => { const r = {}; Object.keys(mapa).forEach((c) => { r[c] = String(o[mapa[c]] === undefined ? '' : o[mapa[c]]).trim(); }); return r; }).filter((r) => r.ODM);
}

/* ================= Menú de cuenta ================= */
async function abrirMenu() {
  await contarCola();
  let pend = [];
  try { pend = await Cola.todos(); } catch (e) { /* nada */ }
  const m = document.createElement('div');
  m.className = 'menu';
  m.innerHTML = '<div class="pan" role="dialog" aria-label="Mi cuenta"><h2>' + esc(S.user.nombre) + '</h2><div class="code">' + esc(S.user.id) + '</div><p class="meta">' + esc(rolTxt(S.user.rol)) + ' · ' + esc(S.user.empresa) + '<br>' + esc(S.user.correo) + '</p>' +
    (pend.length ? '<div class="box warn"><b class="t">' + pend.length + ' por enviar</b>' + pend.map((p) => '<p>' + esc(p.titulo) + (p.error ? ' · Error: ' + esc(p.error) : '') + '</p>').join('') + '<button class="btn sec" data-act="sincronizar" style="min-height:44px">Reintentar ahora</button></div>' : '') +
    (S.instalar ? '<button class="btn pri" data-act="instalar">Instalar la app</button>' : '') +
    '<button class="btn danger" data-act="salir">Cerrar sesión</button><button class="btn sec" data-act="cerrarMenu">Cerrar</button></div>';
  document.body.appendChild(m);
}
function cerrarMenu() { const m = document.querySelector('.menu'); if (m) m.remove(); }

/* ================= Eventos ================= */
document.addEventListener('click', (ev) => {
  const menu = ev.target.closest('.menu');
  if (menu && ev.target === menu) return cerrarMenu();
  if (ev.target.closest('#btn-me')) return abrirMenu();
  const g = ev.target.closest('[data-go]');
  if (g) { ev.preventDefault(); cerrarMenu(); return go(g.getAttribute('data-go')); }
  const a = ev.target.closest('[data-act]');
  if (a && ACT[a.dataset.act] && !(a === menu)) { ev.preventDefault(); ACT[a.dataset.act](a, ev); }
});
document.addEventListener('submit', (ev) => {
  const f = ev.target.closest('form[data-form]');
  if (f && FORM[f.dataset.form]) { ev.preventDefault(); FORM[f.dataset.form](f, ev); }
});
document.addEventListener('input', (ev) => { const el = ev.target; if (el.dataset && el.dataset.in && IN[el.dataset.in] && el.type !== 'file' && el.tagName !== 'SELECT') IN[el.dataset.in](el); });
document.addEventListener('change', (ev) => { const el = ev.target; if (el.dataset && el.dataset.in && IN[el.dataset.in] && (el.type === 'file' || el.tagName === 'SELECT')) IN[el.dataset.in](el); });
window.addEventListener('hashchange', render);
window.addEventListener('online', () => sincronizarCola(false));
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.instalar = e; if (ruta()[0] === 'inicio') render(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { /* sin modo sin conexión */ }); });
}

render();
if (S.token) setTimeout(() => sincronizarCola(false), 1500);
})();
