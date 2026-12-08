// Datos propios de TESI San Isidro que usa la Mesa.

/** Etapas del trámite en TESI, en el orden del stepper. */
export const PASOS_TESI = [
  { clave: "Info general", corto: "Info", nombre: "Info general" },
  { clave: "Paso 1", corto: "1", nombre: "Participantes y Detalle" },
  { clave: "Paso 2", corto: "2", nombre: "Inmueble" },
  { clave: "Paso 3", corto: "3", nombre: "Datos del proyecto" },
  { clave: "Paso 4", corto: "4", nombre: "Documentación legal" },
  { clave: "Paso 5", corto: "5", nombre: "Documentación técnica" },
  { clave: "Paso 6", corto: "6", nombre: "Confirmación" },
  { clave: "Backoffice", corto: "BO", nombre: "Backoffice" },
] as const;

export const etiquetaPaso = (clave: string | null | undefined) => {
  const p = PASOS_TESI.find((x) => x.clave === clave);
  return p ? (p.clave.startsWith("Paso") ? `${p.clave} · ${p.nombre}` : p.nombre) : "Sin paso asignado";
};

/** Roles que intervienen en los trámites TESI. */
export const ROLES_TESI = ["Cualquier usuario", "Iniciador", "Profesional", "Gestor", "Autoridad/Apoderado", "Titular", "Backoffice"];

/** Deduce el paso del trámite a partir del ID y el título del caso. */
export function inferirPaso(codigo: string, titulo: string, rol?: string | null): string | null {
  const m = titulo.match(/\bpaso\s*([1-6])\b/i);
  if (m) return `Paso ${m[1]}`;
  const pre = codigo.split("-")[0].toUpperCase();
  if (pre === "DP") return "Paso 3";
  if (pre === "DL") return "Paso 4";
  if (pre === "DT") return "Paso 5";
  const t = titulo.toLowerCase();
  if (/info general|t[eé]rminos y condiciones|comenzar tr[aá]mite|acceso a tesi/.test(t)) return "Info general";
  if (/backoffice|el [aá]rea observa/.test(t) || /backoffice/i.test(rol ?? "")) return "Backoffice";
  if (/participante|titular|apoderad|profesional|gestor|autoridad|representa|fiduciari|conformidad|cuit|personer/.test(t)) return "Paso 1";
  if (/inmueble|partida|nomenclatura/.test(t)) return "Paso 2";
  if (/confirmaci[oó]n|presentar|firma/.test(t)) return "Paso 6";
  return null;
}

/** Formato de número de trámite: PCO-2026-000445 */
export const formatoTramite = (prefijo: string) => new RegExp(`^${prefijo}-\\d{4}-\\d{6}$`);

/** Enlaces del proyecto que se muestran en la barra lateral. */
export function enlacesProyecto(p: { ambienteQA: string | null; trelloBoard: string | null; driveCarpeta: string | null; planillaUrl: string | null }) {
  return [
    p.ambienteQA && { label: "Ambiente QA", href: p.ambienteQA },
    p.ambienteQA && { label: "Backoffice QA", href: new URL("/backoffice/tramites", p.ambienteQA).toString() },
    p.trelloBoard && { label: "Tablero de Trello", href: `https://trello.com/b/${p.trelloBoard}` },
    p.planillaUrl && { label: "Planilla original", href: p.planillaUrl },
    p.driveCarpeta && { label: "Carpeta de evidencias", href: `https://drive.google.com/drive/folders/${p.driveCarpeta}` },
  ].filter(Boolean) as { label: string; href: string }[];
}
