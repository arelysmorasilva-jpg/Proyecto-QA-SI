// Qué ESTADO DEV corresponde a cada lista del tablero de Trello.
// Desarrollo solo trabaja en Trello: la Mesa deduce el estado de la lista donde está la card.
// Ajustá los nombres a las listas reales de cada tablero (la comparación ignora mayúsculas y acentos).

export const MAPA_LISTAS: Record<string, string> = {
  "observaciones qa": "Pendiente",
  "backlog": "Pendiente",
  "to do": "Pendiente",
  "por hacer": "Pendiente",
  "doing": "En desarrollo",
  "en curso": "En desarrollo",
  "en desarrollo": "En desarrollo",
  "testing": "Listo",
  "para testear": "Listo",
  "done": "Listo",
  "hecho": "Listo",
};

/** Estado DEV que pasa la observación a "Revision" para que QA la vuelva a probar. */
export const ESTADO_DEV_LISTO = "Listo";

/** Cada cuántos minutos consulta Trello el proceso de sincronización. */
export const MINUTOS_SYNC = 5;

export function estadoDevDeLista(nombreLista: string): string {
  const k = nombreLista.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return MAPA_LISTAS[k] ?? "Pendiente";
}
