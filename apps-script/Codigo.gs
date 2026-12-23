/**
 * Mesa QA · Incidentes / Mejoras
 * Aplicación web de Google Apps Script. Los datos viven en una hoja de Google del Drive.
 *
 * Propiedades del script (Configuración del proyecto > Propiedades del script):
 *   SHEET_ID       la completa instalar()
 *   TRELLO_BOARD   código del tablero de Permiso de Construcción (va después de /b/ en su link); cargarlo antes de instalar()
 *   TRELLO_KEY     clave de API de Trello
 *   TRELLO_TOKEN   token de Trello de una cuenta con acceso al tablero
 */

const ZONA = 'America/Argentina/Buenos_Aires';
const ESTADOS = ['Pendiente', 'Falló', 'Revision', 'Bloqueado', 'Validado', 'Desestimado'];
const MUEVEN_CARD = ['Falló', 'Revision', 'Validado']; // los demás estados no tocan Trello
const TIPOS = ['Bug', 'Mejora', 'Requerimiento'];
const TIPOS_ALTA = ['Bug', 'Mejora']; // los requerimientos son del negocio: entran solos desde Trello
const CRITICIDADES = ['Crítica', 'Alta', 'Media', 'Baja'];

// Estados que puede elegir cada rol. Validar y desestimar es de QA.
const ESTADOS_POR_ROL = { QA: ESTADOS, Desarrollo: ['Pendiente', 'Falló', 'Revision', 'Bloqueado'] };

// Listas del tablero (se comparan sin mayúsculas, acentos ni emojis).
const LISTA_FALLO = 'To Do';
const LISTA_REVISION = 'Testing';
const LISTAS_SIN_CORREGIR = ['to do', 'backlog', 'doing', 'por hacer', 'en curso', 'en desarrollo', 'observaciones qa'];
const ES_APROBADO = /aprobado.*\bqa\b/; // "Aprobado QA" o "APROBADO POR QA"

const HOJAS = {
  Proyectos: ['Proyecto', 'Tablero Trello'],
  Usuarios: ['Email', 'Nombre', 'Rol'],
  Reportes: ['ID', 'Proyecto', 'N°', 'Funcionalidad', 'Descripción', 'Estado', 'Card', 'Link card', 'Lista Trello', 'Criticidad', 'Tipo', 'Evidencia', 'Creado por', 'Fecha de alta', 'Cambió', 'Fecha de cambio', 'Marca Trello'],
  Comentarios: ['ID', 'ID reporte', 'Fecha', 'Quién', 'Rol', 'Email', 'Comentario', 'Editado'],
  Historial: ['Fecha', 'ID reporte', 'Campo', 'Antes', 'Después', 'Quién', 'Rol', 'Email'],
  Ingresos: ['Fecha', 'Email', 'Nombre', 'Rol', 'Acción'],
};

/* ---------- Instalación ---------- */

/** Ejecutar una sola vez. Crea la hoja de datos con ejemplos y te agrega como QA. */
function instalar() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('SHEET_ID')) {
    console.log('La Mesa ya está instalada: ' + SpreadsheetApp.openById(props.getProperty('SHEET_ID')).getUrl());
    return;
  }
  const libro = SpreadsheetApp.create('Mesa QA - Datos');
  Object.keys(HOJAS).forEach(function (n) {
    const h = libro.insertSheet(n);
    h.getRange(1, 1, 1, HOJAS[n].length).setValues([HOJAS[n]]).setFontWeight('bold');
    h.setFrozenRows(1);
  });
  libro.deleteSheet(libro.getSheets()[0]);

  const yo = Session.getActiveUser().getEmail();
  libro.getSheetByName('Usuarios').appendRow([yo, yo.split('@')[0], 'QA']);
  const hp = libro.getSheetByName('Proyectos');
  [['Permiso de Construcción', props.getProperty('TRELLO_BOARD') || ''], ['Desarrollo humano', ''], ['Modo oscuro', ''], ['Funcionalidades TESI', '']].forEach(function (f) { hp.appendRow(f); });

  const hr = libro.getSheetByName('Reportes');
  const ahora = new Date();
  [
    ['Permiso de Construcción', 1, 'Paso 4 · Documentación legal', 'EJEMPLO: Al agregar un archivo con formato inválido no se visualiza mensaje de error.', 'Falló', 'Media', 'Bug'],
    ['Permiso de Construcción', 2, 'Paso 3 · Datos del proyecto', 'EJEMPLO: El campo "Tipo de tramitación asociada" debe indicar que es obligatorio.', 'Revision', 'Baja', 'Mejora'],
    ['Modo oscuro', 1, 'Sidebar', 'EJEMPLO: En modo oscuro no se visualiza el texto del breadcrumb.', 'Falló', 'Alta', 'Bug'],
  ].forEach(function (e) {
    hr.appendRow([Utilities.getUuid(), e[0], e[1], e[2], e[3], e[4], '', '', '', e[5], e[6], '', 'Ejemplo', ahora, 'Ejemplo', ahora, '']);
  });
  props.setProperty('SHEET_ID', libro.getId());
  console.log('Listo. Hoja de datos: ' + libro.getUrl());
}

/** Borra los reportes de ejemplo antes de cargar datos reales. */
function borrarEjemplos() {
  const h = libro_().getSheetByName('Reportes');
  const filas = leer_('Reportes').filter(function (r) { return String(r['Descripción']).indexOf('EJEMPLO:') === 0; });
  filas.reverse().forEach(function (r) { h.deleteRow(r._fila); });
  console.log(filas.length + ' ejemplos borrados.');
}

/** Comprueba la clave, el token, las listas y la etiqueta del tablero. */
function probarTrello() {
  leer_('Proyectos').filter(function (p) { return p['Tablero Trello']; }).forEach(function (p) {
    const t = tablero_(p['Tablero Trello']);
    console.log(p.Proyecto + ' · listas: ' + t.listas.map(function (l) { return l.name; }).join(', '));
    [LISTA_FALLO, LISTA_REVISION].forEach(function (n) { listaPorNombre_(t, n); });
    console.log('Etiqueta de aprobado: ' + etiquetaAprobado_(t).name);
  });
}

/* ---------- Pantalla ---------- */

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Mesa QA')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Todo lo que necesita la pantalla para un proyecto. */
function obtenerDatos(proyecto) {
  const u = usuario_();
  const proyectos = leer_('Proyectos').filter(function (p) { return p.Proyecto; });
  const actual = proyectos.filter(function (p) { return p.Proyecto === proyecto; })[0] || proyectos[0];
  if (!actual) throw new Error('No hay proyectos cargados en la hoja "Proyectos".');

  const logs = {};
  leer_('Historial').forEach(function (l) {
    (logs[l['ID reporte']] = logs[l['ID reporte']] || []).push({
      fecha: fecha_(l.Fecha), campo: l.Campo, antes: l.Antes, despues: l['Después'], quien: l['Quién'], rol: l.Rol,
    });
  });
  const notas = {};
  leer_('Comentarios').forEach(function (c) {
    (notas[c['ID reporte']] = notas[c['ID reporte']] || []).push({
      id: String(c.ID), fecha: fecha_(c.Fecha), quien: String(c['Quién']), rol: String(c.Rol), texto: String(c.Comentario),
      editado: fecha_(c.Editado), mio: String(c.Email).toLowerCase() === u.email,
    });
  });
  const reportes = leer_('Reportes').filter(function (r) { return r.ID && r.Proyecto === actual.Proyecto; }).map(function (r) {
    return {
      id: String(r.ID), n: r['N°'], funcionalidad: String(r.Funcionalidad), descripcion: String(r['Descripción']),
      estado: String(r.Estado), card: String(r.Card), link: String(r['Link card']), lista: String(r['Lista Trello']),
      criticidad: criticidad_(r.Criticidad), comentarios: notas[r.ID] || [], tipo: String(r.Tipo), evidencia: String(r.Evidencia),
      quien: String(r['Cambió']), cuando: fecha_(r['Fecha de cambio']), log: (logs[r.ID] || []).slice(-5).reverse(),
    };
  }).reverse();
  return {
    usuario: u, verActividad: u.rol === 'QA', proyecto: actual.Proyecto, conTrello: Boolean(actual['Tablero Trello']),
    tablero: /^[A-Za-z0-9]+$/.test(actual['Tablero Trello']) ? 'https://trello.com/b/' + actual['Tablero Trello'] : '', trelloListo: trelloListo_(),
    proyectos: proyectos.map(function (p) { return p.Proyecto; }), reportes: reportes,
    estados: ESTADOS, estadosPermitidos: ESTADOS_POR_ROL[u.rol], tipos: TIPOS, tiposAlta: TIPOS_ALTA, criticidades: CRITICIDADES,
    sincronizado: PropertiesService.getScriptProperties().getProperty('ULTIMA_SYNC') || '',
  };
}

/** Registra que la persona ingresó o abrió el dashboard. Las recargas dentro de los 5 minutos no se repiten. */
function registrarIngreso(accion) {
  const u = usuario_();
  if (['Ingresó', 'Abrió el dashboard'].indexOf(accion) < 0) throw new Error('Acción no válida.');
  const hace5 = Date.now() - 5 * 60000;
  const repetido = leer_('Ingresos').slice(-200).some(function (i) {
    return i.Email === u.email && i['Acción'] === accion && i.Fecha instanceof Date && i.Fecha.getTime() > hace5;
  });
  if (!repetido) hoja_('Ingresos').appendRow([new Date(), u.email, seguro_(u.nombre), u.rol, accion]);
  return !repetido;
}

/** Ingresos, cambios y comentarios de todos los proyectos. Solo para QA. */
function obtenerActividad() {
  const u = usuario_();
  if (u.rol !== 'QA') throw new Error('La actividad es visible solo para QA.');
  const rep = {};
  leer_('Reportes').forEach(function (r) { rep[r.ID] = 'N° ' + r['N°'] + ' (' + r.Proyecto + ')'; });
  const eventos = [];
  const sumar = function (fecha, quien, email, rol, tipo, texto) {
    if (fecha instanceof Date) eventos.push({ ms: fecha.getTime(), fecha: fecha_(fecha), quien: String(quien), email: String(email || ''), rol: String(rol), tipo: tipo, texto: texto });
  };
  const ingresos = leer_('Ingresos'), cambios = leer_('Historial'), comentarios = leer_('Comentarios');
  ingresos.forEach(function (i) { sumar(i.Fecha, i.Nombre, i.Email, i.Rol, 'Ingreso', i['Acción']); });
  cambios.forEach(function (h) {
    const n = rep[h['ID reporte']] || 'un reporte eliminado';
    const texto = h.Campo === 'Estado' ? (h.Antes ? 'Pasó el ' + n + ' de "' + h.Antes + '" a "' + h['Después'] + '"' : 'Creó el ' + n)
      : h.Campo + ' del ' + n + ': ' + (h.Antes ? h.Antes + ' → ' : '') + h['Después'];
    sumar(h.Fecha, h['Quién'], h.Email, h.Rol, 'Cambio', texto);
  });
  comentarios.forEach(function (c) { sumar(c.Fecha, c['Quién'], c.Email, c.Rol, 'Comentario', 'Comentó en el ' + (rep[c['ID reporte']] || 'reporte eliminado')); });
  eventos.sort(function (a, b) { return b.ms - a.ms; });

  const de = function (L, email) { return L.filter(function (x) { return String(x.Email).toLowerCase() === email; }); };
  const personas = leer_('Usuarios').filter(function (x) { return x.Email; }).map(function (x) {
    const email = String(x.Email).trim().toLowerCase();
    const mios = de(ingresos, email).filter(function (i) { return i['Acción'] === 'Ingresó'; });
    return { nombre: String(x.Nombre), email: email, rol: String(x.Rol), ingresos: mios.length, ultimo: mios.length ? fecha_(mios[mios.length - 1].Fecha) : '', cambios: de(cambios, email).length, comentarios: de(comentarios, email).length };
  });
  return { eventos: eventos.slice(0, 500), personas: personas };
}

/** Código del dashboard "Métricas QA TESI". Se pide recién al abrirlo. */
function obtenerTablero() {
  usuario_();
  return HtmlService.createTemplateFromFile('Metricas').getRawContent();
}

/** Valores de una planilla del dashboard. Las fechas viajan como número de serie, igual que en un Excel. */
function obtenerFuente(clave) {
  usuario_();
  const f = Object.prototype.hasOwnProperty.call(FUENTES, clave) ? FUENTES[clave] : null;
  if (!f) throw new Error('Fuente no válida.');
  let libro;
  try { libro = SpreadsheetApp.openById(f.id); } catch (e) { throw new Error('Tu cuenta no tiene acceso a la planilla ' + f.nombre + '. Pedile a QA que la comparta como Lector.'); }
  const zona = libro.getSpreadsheetTimeZone(), hojas = {};
  f.hojas.forEach(function (n) {
    const h = libro.getSheetByName(n);
    if (h) hojas[n] = h.getDataRange().getValues().map(function (fila) { return fila.map(function (v) { return v instanceof Date ? serie_(v, zona) : v; }); });
  });
  return hojas;
}
function serie_(d, zona) {
  const p = Utilities.formatDate(d, zona, 'yyyy-MM-dd-HH-mm-ss').split('-').map(Number);
  return (Date.UTC(p[0], p[1] - 1, p[2], p[3], p[4], p[5]) - Date.UTC(1899, 11, 30)) / 86400000;
}

/** Cambia el estado desde la Mesa. En proyectos con Trello, primero actualiza la card. */
function cambiarEstado(id, anterior, nuevo) {
  const u = usuario_();
  if (ESTADOS_POR_ROL[u.rol].indexOf(nuevo) < 0) throw new Error('El rol ' + u.rol + ' no puede pasar un reporte a "' + nuevo + '".');
  return conBloqueo_(function () {
    const r = reporte_(id);
    if (r.Estado !== anterior) throw new Error('El estado ya había cambiado a "' + r.Estado + '" (' + r['Cambió'] + '). Se actualizó la tabla.');
    if (nuevo === anterior) return 'Sin cambios.';
    const cambios = {};
    let extra = '';
    if (r.Card && MUEVEN_CARD.indexOf(nuevo) >= 0) {
      const c = estadoATrello_(r, nuevo);
      cambios['Lista Trello'] = c.lista;
      cambios['Marca Trello'] = c.marca;
      extra = ' Trello actualizado.';
    }
    registrarEstado_(r, nuevo, u.nombre, u.rol, cambios, u.email);
    return 'Reporte N° ' + r['N°'] + ' en "' + nuevo + '".' + extra;
  });
}

function cambiarTipo(id, tipo) {
  const u = usuario_();
  if (TIPOS.indexOf(tipo) < 0) throw new Error('Elegí un tipo de la lista.');
  return conBloqueo_(function () {
    const r = reporte_(id);
    escribir_(r, { Tipo: tipo });
    log_(id, 'Tipo', r.Tipo, tipo, u.nombre, u.rol, u.email);
    return 'Reporte N° ' + r['N°'] + ' marcado como ' + tipo + '.';
  });
}

function cambiarCriticidad(id, criticidad) {
  const u = usuario_();
  if (CRITICIDADES.indexOf(criticidad) < 0) throw new Error('Elegí una criticidad de la lista.');
  return conBloqueo_(function () {
    const r = reporte_(id);
    escribir_(r, { Criticidad: criticidad });
    log_(id, 'Criticidad', r.Criticidad, criticidad, u.nombre, u.rol, u.email);
    return 'Reporte N° ' + r['N°'] + ' con criticidad ' + criticidad + '.';
  });
}

/** Agrega un comentario o, si viene idComentario, edita uno propio. Lo usan QA y Desarrollo. */
function guardarComentario(idReporte, idComentario, texto) {
  const u = usuario_();
  const t = String(texto || '').trim();
  if (!t) throw new Error('Escribí el comentario.');
  if (t.length > 2000) throw new Error('El comentario puede tener hasta 2000 caracteres.');
  return conBloqueo_(function () {
    reporte_(idReporte);
    const h = hoja_('Comentarios');
    if (!idComentario) {
      h.appendRow([Utilities.getUuid(), idReporte, new Date(), seguro_(u.nombre), u.rol, u.email, seguro_(t), '']);
      return 'Comentario agregado.';
    }
    const c = leer_('Comentarios').filter(function (x) { return x.ID === idComentario && x['ID reporte'] === idReporte; })[0];
    if (!c) throw new Error('El comentario ya no existe.');
    if (String(c.Email).toLowerCase() !== u.email) throw new Error('Solo quien escribió el comentario puede editarlo.');
    const cab = encabezado_('Comentarios');
    h.getRange(c._fila, cab.indexOf('Comentario') + 1).setValue(seguro_(t));
    h.getRange(c._fila, cab.indexOf('Editado') + 1).setValue(new Date());
    return 'Comentario editado.';
  });
}

/** Alta de un bug o una mejora. Nace en "Falló" y, si el proyecto usa Trello, con su card en To Do. */
function crearReporte(d) {
  const u = usuario_();
  const func = String(d.funcionalidad || '').trim(), desc = String(d.descripcion || '').trim(), evid = String(d.evidencia || '').trim();
  if (!func) throw new Error('Completá la funcionalidad.');
  if (!desc) throw new Error('Completá la descripción.');
  if (TIPOS_ALTA.indexOf(d.tipo) < 0) throw new Error('El tipo debe ser Bug o Mejora.');
  if (CRITICIDADES.indexOf(d.criticidad) < 0) throw new Error('Elegí la criticidad.');
  if (evid && !/^https:\/\//.test(evid)) throw new Error('El link de evidencia debe empezar con https://');
  const proy = leer_('Proyectos').filter(function (p) { return p.Proyecto === d.proyecto; })[0];
  if (!proy) throw new Error('El proyecto no existe.');

  return conBloqueo_(function () {
    const n = proximo_(d.proyecto);
    const id = Utilities.getUuid(), ahora = new Date();
    const fila = { ID: id, Proyecto: d.proyecto, 'N°': n, Funcionalidad: func, 'Descripción': desc, Estado: 'Falló', Criticidad: d.criticidad, Tipo: d.tipo, Evidencia: evid, 'Creado por': u.nombre, 'Fecha de alta': ahora, 'Cambió': u.nombre, 'Fecha de cambio': ahora };
    agregar_(fila);
    log_(id, 'Estado', '', 'Falló', u.nombre, u.rol, u.email);
    let msj = 'Reporte N° ' + n + ' creado en "Falló".';
    if (!proy['Tablero Trello']) return msj;
    try {
      const r = reporte_(id);
      if (String(d.card || '').trim()) return msj + ' ' + vincular_(r, d.card, proy['Tablero Trello'], u);
      return msj + ' ' + crearCard_(r, proy['Tablero Trello']);
    } catch (e) {
      return msj + ' La card no se creó: ' + e.message;
    }
  });
}

function proximo_(proyecto) {
  return leer_('Reportes').reduce(function (m, r) { return r.Proyecto === proyecto ? Math.max(m, Number(r['N°']) || 0) : m; }, 0) + 1;
}

/** Crea en To Do la card de un reporte y guarda su número y su link. */
function crearCard_(r, tablero) {
  const lista = listaPorNombre_(tablero_(tablero), LISTA_FALLO);
  const tipo = r.Tipo === 'Mejora' ? 'Propuesta de mejora' : 'Bug', desc = String(r['Descripción']);
  const c = trello_('post', '/cards', {
    idList: lista.id, pos: 'top',
    name: '[' + tipo + ' #' + r['N°'] + '] ' + desc.split(/[.\n]/)[0].trim().slice(0, 90),
    desc: ['Funcionalidad: ' + r.Funcionalidad, 'Tipo de reporte: ' + tipo, 'Criticidad: ' + r.Criticidad, 'Origen: Mesa QA, ' + r.Proyecto + ', reporte N° ' + r['N°'], '', 'Descripción: ' + desc].concat(r.Evidencia ? ['', 'Evidencia: ' + r.Evidencia] : []).join('\n'),
  });
  escribir_(r, { Card: '#' + c.idShort, 'Link card': c.shortUrl, 'Lista Trello': lista.name, 'Marca Trello': marca_(lista.name, false) });
  return 'Card #' + c.idShort + ' creada en ' + lista.name + '.';
}

/** Vincula un reporte con una card que ya existe en el tablero. */
function vincularCard(id, link) {
  const u = usuario_();
  return conBloqueo_(function () {
    const r = reporte_(id);
    const p = leer_('Proyectos').filter(function (x) { return x.Proyecto === r.Proyecto; })[0];
    if (!p || !p['Tablero Trello']) throw new Error('Este proyecto no usa Trello.');
    return vincular_(r, link, p['Tablero Trello'], u);
  });
}

/* ---------- Trello → Mesa ---------- */

/** Función del activador: revisar el tablero cada 5 minutos. */
function sincronizarTrello() {
  return conBloqueo_(function () {
    const cargas = completarCargas_();
    if (!trelloListo_()) return cargas + ' cargas completadas. Falta cargar TRELLO_KEY y TRELLO_TOKEN en las propiedades del script.';
    let cambios = 0, nuevas = 0;
    const reportes = leer_('Reportes');
    leer_('Proyectos').filter(function (p) { return p['Tablero Trello']; }).forEach(function (p) {
      const propios = reportes.filter(function (r) { return r.Proyecto === p.Proyecto && r['Link card']; });
      const t = tablero_(p['Tablero Trello']);
      const nombres = {};
      t.listas.forEach(function (l) { nombres[l.id] = l.name; });
      const cards = {};
      trello_('get', '/boards/' + p['Tablero Trello'] + '/cards/all', { fields: 'shortLink,shortUrl,idShort,name,desc,closed,idList,labels' }).forEach(function (c) { cards[c.shortLink] = c; });
      propios.forEach(function (r) {
        const c = cards[codigoCard_(r['Link card'])];
        if (c) cambios += aplicarCard_(r, nombres[c.idList] || '', aprobada_(c), c.shortLink) ? 1 : 0;
      });
      const conocidas = {};
      reportes.forEach(function (r) { conocidas[codigoCard_(r['Link card'])] = true; });
      Object.keys(cards).forEach(function (k) {
        const c = cards[k];
        if (c.closed || conocidas[k] || aprobada_(c) || normal_(nombres[c.idList]) !== normal_(LISTA_REVISION)) return;
        registrarDesdeTrello_(p.Proyecto, c, nombres[c.idList]);
        nuevas++;
      });
    });
    PropertiesService.getScriptProperties().setProperty('ULTIMA_SYNC', fecha_(new Date()));
    return 'Trello revisado: ' + cambios + (cambios === 1 ? ' cambio de estado, ' : ' cambios de estado, ') + nuevas + (nuevas === 1 ? ' card nueva en Testing.' : ' cards nuevas en Testing.');
  });
}

/** Una card que está en Testing y nadie cargó en la Mesa: entra en "Revision" para que QA la pruebe. */
function registrarDesdeTrello_(proyecto, c, lista) {
  const titulo = String(c.name), ahora = new Date(), id = Utilities.getUuid();
  const tipo = /^\s*\[\s*bug/i.test(titulo) ? 'Bug' : /^\s*\[\s*(propuesta de )?mejora/i.test(titulo) ? 'Mejora' : 'Requerimiento';
  const func = String(c.desc || '').match(/^Funcionalidad:[ \t]*(\S.*)$/m);
  const quien = quienMovio_(c.shortLink);
  agregar_({ ID: id, Proyecto: proyecto, 'N°': proximo_(proyecto), Funcionalidad: func ? func[1].trim() : 'Sin definir', 'Descripción': titulo, Estado: 'Revision', Card: '#' + c.idShort, 'Link card': c.shortUrl, 'Lista Trello': lista, Tipo: tipo, 'Creado por': 'Trello', 'Fecha de alta': ahora, 'Cambió': quien, 'Fecha de cambio': ahora, 'Marca Trello': marca_(lista, false) });
  log_(id, 'Estado', '', 'Revision', quien, 'Automático');
}

function quienMovio_(codigo) {
  try {
    const a = trello_('get', '/cards/' + codigo + '/actions', { filter: 'updateCard:idList', limit: '1' })[0];
    if (a && a.memberCreator) return a.memberCreator.fullName + ' (Trello)';
  } catch (e) { /* sin autor */ }
  return 'Trello';
}

/**
 * Completa las filas escritas directamente en la hoja "Reportes" (por ejemplo, por Claude después de una prueba).
 * Alcanza con Proyecto, Funcionalidad, Descripción, Criticidad y Tipo: agrega ID, N°, estado "Falló", fechas y card.
 */
function completarCargas_() {
  const proyectos = {};
  leer_('Proyectos').forEach(function (p) { proyectos[p.Proyecto] = p; });
  let n = 0;
  leer_('Reportes').forEach(function (r) {
    if (r.ID || !proyectos[r.Proyecto] || !r.Funcionalidad || !r['Descripción'] || TIPOS_ALTA.indexOf(r.Tipo) < 0) return;
    const ahora = new Date(), quien = String(r['Creado por'] || 'Carga en la hoja');
    const c = { ID: Utilities.getUuid(), 'N°': proximo_(r.Proyecto), Estado: 'Falló', Criticidad: criticidad_(r.Criticidad), 'Creado por': quien, 'Fecha de alta': ahora, 'Cambió': quien, 'Fecha de cambio': ahora };
    escribir_(r, c);
    log_(c.ID, 'Estado', '', 'Falló', quien, 'Carga');
    const tablero = proyectos[r.Proyecto]['Tablero Trello'];
    if (tablero && !r['Link card'] && trelloListo_()) {
      try { crearCard_(reporte_(c.ID), tablero); } catch (e) { console.warn('N° ' + c['N°'] + ': la card no se creó. ' + e.message); }
    }
    n++;
  });
  return n;
}

/** Lleva la posición de la card al estado del reporte. Solo actúa si la card cambió desde la última vez. */
function aplicarCard_(r, lista, aprobada, codigo) {
  const marca = marca_(lista, aprobada);
  if (marca === r['Marca Trello']) return false;
  const primeraVez = !r['Marca Trello'];
  const nuevo = estadoDesdeTrello_(lista, aprobada);
  const cambios = { 'Lista Trello': lista, 'Marca Trello': marca };
  if (!nuevo || nuevo === r.Estado || (primeraVez && ['Falló', 'Revision'].indexOf(r.Estado) < 0)) {
    escribir_(r, cambios);
    return false;
  }
  const quien = lista !== r['Lista Trello'] ? quienMovio_(codigo) : 'Trello';
  registrarEstado_(r, nuevo, quien, 'Automático', cambios);
  return true;
}

/**
 * To Do y anteriores → Falló. Testing → Revision. Testing o Done con la etiqueta Aprobado QA → Validado.
 * Done sin la etiqueta no cambia el estado: a producción la pasa desarrollo.
 */
function estadoDesdeTrello_(lista, aprobada) {
  const l = normal_(lista);
  if (LISTAS_SIN_CORREGIR.indexOf(l) >= 0) return 'Falló';
  if (aprobada) return 'Validado';
  if (l === normal_(LISTA_REVISION)) return 'Revision';
  return null;
}

/* ---------- Mesa → Trello ---------- */

/** Falló: a To Do y sin etiqueta. Revision: a Testing y sin etiqueta. Validado: etiqueta, sin salir de Testing. */
function estadoATrello_(r, nuevo) {
  if (!trelloListo_()) throw new Error('No se cambió el estado: falta conectar Trello.');
  const p = leer_('Proyectos').filter(function (x) { return x.Proyecto === r.Proyecto; })[0];
  const t = tablero_(p['Tablero Trello']);
  const codigo = codigoCard_(r['Link card']);
  const c = trello_('get', '/cards/' + codigo, { fields: 'idList,labels' });
  const actual = t.listas.filter(function (l) { return l.id === c.idList; })[0] || { id: c.idList, name: '' };
  let destino = listaPorNombre_(t, nuevo === 'Falló' ? LISTA_FALLO : LISTA_REVISION);
  if (nuevo === 'Validado' && normal_(actual.name) === 'done') destino = actual;

  if (nuevo === 'Validado') {
    if (!aprobada_(c)) trello_('post', '/cards/' + codigo + '/idLabels', { value: etiquetaAprobado_(t).id });
  } else {
    c.labels.filter(function (e) { return ES_APROBADO.test(normal_(e.name)); }).forEach(function (e) {
      trello_('delete', '/cards/' + codigo + '/idLabels/' + e.id);
    });
  }
  if (destino.id !== c.idList) trello_('put', '/cards/' + codigo, { idList: destino.id });
  return { lista: destino.name, marca: marca_(destino.name, nuevo === 'Validado') };
}

function vincular_(r, link, tablero, u) {
  const codigo = codigoCard_(link);
  if (!codigo) throw new Error('Pegá el link de la card, por ejemplo https://trello.com/c/AbCd1234');
  const c = trello_('get', '/cards/' + codigo, { fields: 'idShort,shortUrl,shortLink,idList,labels' });
  const lista = tablero_(tablero).listas.filter(function (l) { return l.id === c.idList; })[0];
  if (!lista) throw new Error('Esa card no está en el tablero del proyecto.');
  if (leer_('Reportes').some(function (x) { return x.ID !== r.ID && codigoCard_(x['Link card']) === c.shortLink; })) throw new Error('Esa card ya está vinculada a otro reporte.');
  escribir_(r, { Card: '#' + c.idShort, 'Link card': c.shortUrl });
  log_(r.ID, 'Card', r.Card, '#' + c.idShort, u.nombre, u.rol, u.email);
  aplicarCard_(reporte_(r.ID), lista.name, aprobada_(c), c.shortLink);
  return 'Card #' + c.idShort + ' vinculada.';
}

/* ---------- API de Trello ---------- */

function trelloListo_() {
  const p = PropertiesService.getScriptProperties();
  return Boolean(p.getProperty('TRELLO_KEY') && p.getProperty('TRELLO_TOKEN'));
}

function trello_(metodo, ruta, params) {
  const p = PropertiesService.getScriptProperties();
  if (!trelloListo_()) throw new Error('falta conectar Trello.');
  const op = {
    method: metodo, muteHttpExceptions: true,
    headers: { Authorization: 'OAuth oauth_consumer_key="' + p.getProperty('TRELLO_KEY') + '", oauth_token="' + p.getProperty('TRELLO_TOKEN') + '"' },
  };
  let url = 'https://api.trello.com/1' + ruta;
  if (metodo === 'get') {
    url += '?' + Object.keys(params || {}).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
  } else if (params) {
    op.contentType = 'application/json';
    op.payload = JSON.stringify(params);
  }
  const res = UrlFetchApp.fetch(url, op), cod = res.getResponseCode();
  if (cod === 401 || cod === 404) throw new Error('Trello respondió ' + cod + ': revisá que la cuenta del token tenga acceso al tablero.');
  if (cod >= 300) throw new Error('Trello respondió ' + cod + '. Probá de nuevo en un momento.');
  return JSON.parse(res.getContentText() || '{}');
}

function tablero_(id) {
  return {
    listas: trello_('get', '/boards/' + id + '/lists', { fields: 'name', filter: 'open' }),
    etiquetas: function () { return trello_('get', '/boards/' + id + '/labels', { fields: 'name', limit: '1000' }); },
  };
}
function listaPorNombre_(t, nombre) {
  const l = t.listas.filter(function (x) { return normal_(x.name) === normal_(nombre); })[0];
  if (!l) throw new Error('El tablero no tiene la lista "' + nombre + '".');
  return l;
}
function etiquetaAprobado_(t) {
  const e = t.etiquetas().filter(function (x) { return ES_APROBADO.test(normal_(x.name)); })[0];
  if (!e) throw new Error('El tablero no tiene la etiqueta "Aprobado QA".');
  return e;
}
function aprobada_(c) { return (c.labels || []).some(function (e) { return ES_APROBADO.test(normal_(e.name)); }); }
function codigoCard_(link) { const m = String(link || '').match(/trello\.com\/c\/([A-Za-z0-9]+)/); return m ? m[1] : ''; }
function marca_(lista, aprobada) { return normal_(lista) + (aprobada ? ' + aprobado' : ''); }

/* ---------- Hoja de datos ---------- */

function libro_() {
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) throw new Error('Falta ejecutar instalar().');
  try { return SpreadsheetApp.openById(id); } catch (e) { throw new Error('Tu cuenta no tiene acceso a la hoja de datos. Pedile a QA que la comparta con ' + Session.getActiveUser().getEmail() + ' como Editor.'); }
}
function usuario_() {
  const email = Session.getActiveUser().getEmail().toLowerCase();
  const u = leer_('Usuarios').filter(function (x) { return String(x.Email).trim().toLowerCase() === email; })[0];
  if (!email || !u || !ESTADOS_POR_ROL[u.Rol]) throw new Error('La cuenta ' + (email || 'actual') + ' no está habilitada. Pedile a QA que la agregue en la hoja "Usuarios" con el rol QA o Desarrollo.');
  return { email: email, nombre: String(u.Nombre || email), rol: u.Rol };
}
/** Devuelve la pestaña y, si falta porque la Mesa se instaló antes, la crea. */
function hoja_(n) {
  const l = libro_();
  let h = l.getSheetByName(n);
  if (!h) {
    h = l.insertSheet(n);
    h.getRange(1, 1, 1, HOJAS[n].length).setValues([HOJAS[n]]).setFontWeight('bold');
    h.setFrozenRows(1);
  }
  return h;
}
function criticidad_(v) { return CRITICIDADES.filter(function (c) { return normal_(c) === normal_(v); })[0] || String(v); }
function encabezado_(hoja) {
  const h = hoja_(hoja);
  return h.getRange(1, 1, 1, h.getLastColumn()).getValues()[0];
}
/** Lee una pestaña como objetos, por nombre de columna. */
function leer_(hoja) {
  const v = hoja_(hoja).getDataRange().getValues(), cab = v[0];
  return v.slice(1).map(function (f, i) {
    const o = { _fila: i + 2 };
    cab.forEach(function (c, j) { o[c] = f[j]; });
    return o;
  });
}
function reporte_(id) {
  const r = leer_('Reportes').filter(function (x) { return x.ID === id; })[0];
  if (!r) throw new Error('El reporte ya no existe.');
  return r;
}
function escribir_(r, cambios) {
  const h = libro_().getSheetByName('Reportes'), cab = encabezado_('Reportes');
  Object.keys(cambios).forEach(function (c) { h.getRange(r._fila, cab.indexOf(c) + 1).setValue(seguro_(cambios[c])); });
}
function agregar_(fila) {
  libro_().getSheetByName('Reportes').appendRow(encabezado_('Reportes').map(function (c) { return seguro_(fila[c] === undefined ? '' : fila[c]); }));
}
function registrarEstado_(r, nuevo, quien, rol, otros, email) {
  const c = { Estado: nuevo, 'Cambió': quien, 'Fecha de cambio': new Date() };
  Object.keys(otros || {}).forEach(function (k) { c[k] = otros[k]; });
  escribir_(r, c);
  log_(r.ID, 'Estado', r.Estado, nuevo, quien, rol, email);
}
function log_(id, campo, antes, despues, quien, rol, email) {
  libro_().getSheetByName('Historial').appendRow([new Date(), id, campo, seguro_(antes), seguro_(despues), seguro_(quien), rol, email || '']);
}
function conBloqueo_(fn) {
  const l = LockService.getScriptLock();
  if (!l.tryLock(20000)) throw new Error('Hay otro cambio en curso. Probá de nuevo.');
  try { const r = fn(); SpreadsheetApp.flush(); return r; } finally { l.releaseLock(); }
}
/** Evita que un texto que empieza con = + - @ se guarde como fórmula. */
function seguro_(v) { return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; }
function fecha_(d) { return d instanceof Date ? Utilities.formatDate(d, ZONA, 'dd/MM/yyyy HH:mm') : String(d || ''); }
function normal_(s) { return String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').trim(); }
