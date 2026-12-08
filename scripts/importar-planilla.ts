// Importa una planilla de QA (descargada como .xlsx) a la Mesa.
// Uso: npm run importar -- importar/planilla.xlsx ["Nombre del proyecto"]
// Lee la hoja "Casos E2E": casos desde la columna A y la tabla de observaciones que empieza en la columna "N°".
// Se puede correr varias veces: actualiza por ID de caso y por N° de observación.
import ExcelJS from "exceljs";
import { prisma } from "@/lib/db";
import { normalizarEstado, normalizarTipo, PRIORIDADES } from "@/lib/estados";
import { inferirPaso } from "@/lib/tesi";

type Celda = ExcelJS.CellValue;

function texto(v: Celda): string {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if ("richText" in v) return v.richText.map((r) => r.text).join("").trim();
    if ("text" in v) return String(v.text).trim();
    if ("result" in v) return texto(v.result as Celda);
    if ("error" in v) return "";
  }
  return String(v).trim();
}
function enlace(v: Celda): string {
  if (v && typeof v === "object" && "hyperlink" in v) return String(v.hyperlink);
  if (v && typeof v === "object" && "formula" in v) return String(v.formula).match(/https?:\/\/[^"]+/)?.[0] ?? "";
  return "";
}
function fecha(v: Celda): Date | null {
  if (v instanceof Date) return v;
  const m = texto(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), 12) : null;
}
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

async function main() {
  const [archivo, nombreProyecto] = process.argv.slice(2);
  if (!archivo) throw new Error("Indicá el archivo: npm run importar -- importar/planilla.xlsx");
  const proyecto = nombreProyecto
    ? await prisma.proyecto.findUnique({ where: { nombre: nombreProyecto } })
    : await prisma.proyecto.findFirst({ orderBy: { id: "asc" } });
  if (!proyecto) throw new Error("No hay proyecto. Corré primero npm run seed.");

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(archivo);
  const hoja = wb.getWorksheet("Casos E2E");
  if (!hoja) throw new Error('La planilla no tiene una hoja "Casos E2E".');

  // Encabezados de la fila 1. La tabla de observaciones empieza en la columna "N°".
  const enc: string[] = [];
  hoja.getRow(1).eachCell({ includeEmpty: true }, (c, col) => (enc[col] = norm(texto(c.value))));
  const inicioObs = enc.findIndex((h) => h === "n°" || h === "nº" || h === "n");
  if (inicioObs < 0) throw new Error('No encontré la columna "N°" de Observaciones adicionales.');
  const col = (nombre: string, desde = 1, hasta = inicioObs - 1) => {
    for (let i = desde; i <= hasta; i++) if (enc[i]?.startsWith(norm(nombre))) return i;
    return -1;
  };
  const C = {
    id: col("id"), pers: col("personeria"), tipo: col("tipo"), rol: col("rol"), prio: col("prioridad"), titulo: col("titulo"),
    pre: col("precondiciones"), datos: col("datos de prueba"), pasos: col("pasos"), esp: col("resultado esperado"),
    obt: col("resultado obtenido"), eqa: col("estado qa"), edev: col("estado de desarrollo"), ejec: col("ejecutado por"), fecha: col("fecha"),
  };
  const fin = enc.length;
  const O = {
    n: inicioObs, desc: col("descripcion", inicioObs, fin), crit: col("criticidad", inicioObs, fin), frep: col("fecha de reporte", inicioObs, fin),
    eqa: col("estado qa", inicioObs, fin), edev: col("estado dev", inicioObs, fin), fcor: col("fecha de correccion", inicioObs, fin),
    ev: col("link evidencia", inicioObs, fin), tk: col("n° ticket trello", inicioObs, fin), oqa: col("observaciones qa", inicioObs, fin),
    odev: col("observaciones dev", inicioObs, fin), tipo: col("tipo de reporte", inicioObs, fin),
  };

  const avisos: string[] = [];
  let nCasos = 0, nObs = 0, nTickets = 0, desdeDev = 0;
  const get = (fila: ExcelJS.Row, i: number) => (i > 0 ? fila.getCell(i).value : null);

  for (let r = 2; r <= hoja.rowCount; r++) {
    const fila = hoja.getRow(r);

    // Caso
    const codigo = texto(get(fila, C.id));
    if (codigo) {
      let prioridad = texto(get(fila, C.prio));
      if (!prioridad) { prioridad = "Sin prioridad"; avisos.push(`Caso ${codigo} (fila ${r}): sin prioridad.`); }
      else if (!(PRIORIDADES as readonly string[]).includes(prioridad)) {
        avisos.push(`Caso ${codigo} (fila ${r}): la columna Prioridad dice "${prioridad}", que no es Alta, Media ni Baja.`);
      }
      let estadoTxt = texto(get(fila, C.eqa));
      if (!estadoTxt && texto(get(fila, C.edev))) {
        estadoTxt = texto(get(fila, C.edev));
        desdeDev++;
      }
      const estadoQA = normalizarEstado(estadoTxt);
      const datos = {
        personeria: texto(get(fila, C.pers)) || "Sin dato", tipo: texto(get(fila, C.tipo)) || "Sin dato", rol: texto(get(fila, C.rol)) || null,
        paso: inferirPaso(codigo, texto(get(fila, C.titulo)), texto(get(fila, C.rol))),
        prioridad, titulo: texto(get(fila, C.titulo)) || codigo, precondiciones: texto(get(fila, C.pre)) || null,
        datosPrueba: texto(get(fila, C.datos)) || null, pasos: texto(get(fila, C.pasos)) || null, esperado: texto(get(fila, C.esp)) || null, estadoQA,
      };
      const caso = await prisma.caso.upsert({
        where: { proyectoId_codigo: { proyectoId: proyecto.id, codigo } },
        create: { proyectoId: proyecto.id, codigo, ...datos },
        update: datos,
      });
      if (estadoQA !== "Pendiente" && (await prisma.ejecucion.count({ where: { casoId: caso.id } })) === 0) {
        await prisma.ejecucion.create({
          data: { casoId: caso.id, estado: estadoQA, resultado: texto(get(fila, C.obt)) || null, ejecutor: texto(get(fila, C.ejec)) || "Importado de la planilla", fecha: fecha(get(fila, C.fecha)) ?? new Date() },
        });
      }
      nCasos++;
    }

    // Observación
    const numero = Number(texto(get(fila, O.n)));
    const descripcion = texto(get(fila, O.desc));
    if (numero && descripcion) {
      const criticidad = texto(get(fila, O.crit)).toUpperCase() || "MEDIA";
      const tipoReporte = normalizarTipo(texto(get(fila, O.tipo)));
      if (!texto(get(fila, O.crit))) avisos.push(`Observación N° ${numero}: sin criticidad, se cargó MEDIA.`);
      const datos = {
        descripcion, criticidad, tipoReporte,
        // Como en los casos: si ESTADO QA está vacío, el estado está cargado en ESTADO DEV.
        estadoQA: normalizarEstado(texto(get(fila, O.eqa)) || texto(get(fila, O.edev))),
        estadoDev: texto(get(fila, O.edev)) || "Pendiente",
        fechaReporte: fecha(get(fila, O.frep)) ?? new Date(),
        fechaCorreccion: fecha(get(fila, O.fcor)),
        linkEvidencia: enlace(get(fila, O.ev)) || (texto(get(fila, O.ev)).startsWith("http") ? texto(get(fila, O.ev)) : null),
        obsQA: texto(get(fila, O.oqa)) || null,
        obsDev: texto(get(fila, O.odev)) || null,
      };
      const obs = await prisma.observacion.upsert({
        where: { proyectoId_numero: { proyectoId: proyecto.id, numero } },
        create: { proyectoId: proyecto.id, numero, ...datos },
        update: datos,
      });
      nObs++;

      const tkCelda = get(fila, O.tk);
      const numeroTk = texto(tkCelda);
      if (numeroTk) {
        const url = enlace(tkCelda) || (datos.obsQA?.match(/https:\/\/trello\.com\/c\/[A-Za-z0-9]+/)?.[0] ?? "");
        const shortLink = url.match(/trello\.com\/c\/([A-Za-z0-9]+)/)?.[1] ?? null;
        const tk = { numero: numeroTk.startsWith("#") ? numeroTk : `#${numeroTk}`, url: url || null, shortLink };
        await prisma.ticket.upsert({ where: { observacionId: obs.id }, create: { observacionId: obs.id, ...tk }, update: tk });
        if (!shortLink) avisos.push(`Observación N° ${numero}: ticket ${numeroTk} sin link a la card; no se va a sincronizar hasta agregarlo.`);
        nTickets++;
      }
    }
  }

  console.log(`Importados en "${proyecto.nombre}": ${nCasos} casos, ${nObs} observaciones, ${nTickets} tickets.`);
  if (desdeDev) console.log(`En ${desdeDev} casos ESTADO QA estaba vacío y se tomó el estado de la columna ESTADO DE DESARROLLO.`);
  if (avisos.length) {
    console.log(`\nFilas para revisar (${avisos.length}):`);
    for (const a of avisos) console.log(" - " + a);
  }
}

main()
  .catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
