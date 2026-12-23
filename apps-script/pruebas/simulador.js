// Google y Trello simulados, para probar el mismo código sin conexión.
var SIM = (() => {
  const props = { TRELLO_BOARD: 'TABLERO' }, libros = {}; let email = 'qa@ejemplo.com', uid = 0;
  const hoja = (n) => { const f = []; const H = {
    _n: n, f, getLastColumn: () => Math.max(...f.map((r) => r.length)), setFrozenRows() {},
    getDataRange: () => ({ getValues: () => f.map((r) => H.fila(r)) }), fila: (r) => Array.from({ length: f[0].length }, (_, i) => r[i] ?? ''),
    appendRow: (r) => f.push(r.map(q)), deleteRow: (i) => f.splice(i - 1, 1),
    getRange: (r, c, nr = 1, nc = 1) => { const R = { getValues: () => f.slice(r - 1, r - 1 + nr).map((x) => x.slice(c - 1, c - 1 + nc)), setValues: (v) => { v.forEach((x, i) => { f[r - 1 + i] = f[r - 1 + i] || []; x.forEach((y, j) => f[r - 1 + i][c - 1 + j] = q(y)); }); return R; }, setValue: (v) => { f[r - 1][c - 1] = q(v); return R; }, setFontWeight: () => R }; return R; } }; return H; };
  const q = (v) => typeof v === 'string' && v[0] === "'" ? v.slice(1) : v;
  const conZona = (L) => L && Object.assign(L, { getSpreadsheetTimeZone: () => 'America/Argentina/Buenos_Aires' }); const T = { listas: ['Backlog', 'To Do', 'Doing', 'Testing', 'Done 🎉'].map((n, i) => ({ id: 'L' + i, name: n })), etiquetas: [{ id: 'E1', name: 'APROBADO POR QA' }, { id: 'E2', name: 'Permiso de Construcción' }], cards: [], autor: 'Desarrollador de ejemplo', falla: false };
  const nueva = (o) => { const n = 480 + T.cards.length; const c = { id: 'C' + n, idShort: n, shortLink: 'Demo' + n, shortUrl: 'https://trello.com/c/Demo' + n, labels: [], ...o }; T.cards.push(c); return c; };
  const api = (m, ruta, p) => {
    let x; const card = (k) => T.cards.find((c) => c.shortLink === k);
    if (/lists$/.test(ruta)) return T.listas; if (/labels$/.test(ruta)) return T.etiquetas; if (/cards\/all$/.test(ruta)) return T.cards;
    if (/actions$/.test(ruta)) return [{ memberCreator: { fullName: T.autor } }];
    if (m === 'post' && ruta === '/cards') return nueva({ idList: p.idList, name: p.name });
    if (x = ruta.match(/^\/cards\/(\w+)\/idLabels\/(\w+)$/)) { const c = card(x[1]); c.labels = c.labels.filter((e) => e.id !== x[2]); return {}; }
    if (x = ruta.match(/^\/cards\/(\w+)\/idLabels$/)) { card(x[1]).labels.push(T.etiquetas.find((e) => e.id === p.value)); return {}; }
    if (x = ruta.match(/^\/cards\/(\w+)$/)) { const c = card(x[1]); if (!c) return null; if (m === 'put') Object.assign(c, p); return c; }
    return null; };
  return { T, props, libros, nueva, set email(v) { email = v; }, g: {
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) },
    Session: { getActiveUser: () => ({ getEmail: () => email }) },
    Utilities: { getUuid: () => 'id-' + (++uid), formatDate: (d, z, f) => f === 'yyyy-MM-dd-HH-mm-ss' ? new Date(d - 108e5).toISOString().slice(0, 19).replace(/[T:]/g, '-') : new Intl.DateTimeFormat('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d).replace(',', '') },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    SpreadsheetApp: { flush() {}, openById: (i) => { if (!libros[i]) throw new Error('sin acceso'); return conZona(libros[i]); }, create: () => { const hs = [hoja('Hoja 1')]; const L = { getId: () => 'S', getUrl: () => 'https://docs.google.com/', insertSheet: (n) => { const h = hoja(n); hs.push(h); return h; }, getSheets: () => hs, deleteSheet: (h) => hs.splice(hs.indexOf(h), 1), getSheetByName: (n) => hs.find((h) => h._n === n) }; return libros.S = L; } },
    UrlFetchApp: { fetch: (u, o) => { const U = new URL(u); const r = T.falla ? null : api(o.method, U.pathname.slice(2), o.payload ? JSON.parse(o.payload) : {}); return { getResponseCode: () => r ? 200 : 404, getContentText: () => JSON.stringify(r) }; } },
  } };
})();
Object.assign(globalThis, SIM.g);
