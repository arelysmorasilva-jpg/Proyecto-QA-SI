import { tipoEnCard } from "./estados";
// Cliente mínimo de la API de Trello. Las claves salen de .env.
import { estadoDevDeLista } from "@/config/trello";

const API = "https://api.trello.com/1";

export function trelloConfigurado(): boolean {
  return Boolean(process.env.TRELLO_API_KEY && process.env.TRELLO_TOKEN);
}

async function llamar<T>(ruta: string, init: RequestInit = {}, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(API + ruta);
  url.searchParams.set("key", process.env.TRELLO_API_KEY ?? "");
  url.searchParams.set("token", process.env.TRELLO_TOKEN ?? "");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, { ...init, cache: "no-store" });
  if (!res.ok) {
    const texto = await res.text();
    if (res.status === 401 || res.status === 404) {
      throw new Error(`Trello respondió ${res.status}: revisá que la cuenta del token sea miembro del tablero. ${texto}`);
    }
    throw new Error(`Trello respondió ${res.status}: ${texto}`);
  }
  return res.json() as Promise<T>;
}

type Lista = { id: string; name: string; closed: boolean };
type Card = { id: string; idShort: number; shortLink: string; shortUrl: string; name: string; idList: string; closed: boolean };

export async function listasDelTablero(board: string): Promise<Lista[]> {
  return llamar<Lista[]>(`/boards/${board}/lists`, {}, { fields: "name,closed" });
}

export async function cardsDelTablero(board: string): Promise<Card[]> {
  return llamar<Card[]>(`/boards/${board}/cards/all`, {}, { fields: "idShort,shortLink,shortUrl,name,idList,closed" });
}

export async function crearCard(board: string, nombreLista: string, titulo: string, descripcion: string): Promise<Card> {
  const listas = await listasDelTablero(board);
  const lista = listas.find((l) => !l.closed && l.name.trim().toLowerCase() === nombreLista.trim().toLowerCase());
  if (!lista) throw new Error(`No encontré la lista "${nombreLista}" en el tablero.`);
  return llamar<Card>("/cards", { method: "POST" }, { idList: lista.id, name: titulo, desc: descripcion, pos: "top" });
}

/** Devuelve, para cada card del tablero, la lista donde está y el ESTADO DEV que le corresponde. */
export async function estadoDeCards(board: string) {
  const [listas, cards] = await Promise.all([listasDelTablero(board), cardsDelTablero(board)]);
  const nombre = new Map(listas.map((l) => [l.id, l.name]));
  return cards.map((c) => {
    const lista = nombre.get(c.idList) ?? "";
    return { shortLink: c.shortLink, idShort: c.idShort, url: c.shortUrl, lista, estadoDev: estadoDevDeLista(lista), cerrada: c.closed };
  });
}

/** Título y descripción con las reglas de las cards de QA TESI. */
export function plantillaCard(o: {
  numero: number; funcionalidad?: string | null; tipoReporte: string; causa?: string | null; criticidad: string; estadoDev: string;
  descripcion: string; obsQA?: string | null; linkEvidencia?: string | null; proyecto: string; casoCodigo?: string | null;
}) {
  const resumen = o.descripcion.split(/[.\n]/)[0].trim().slice(0, 90);
  const titulo = `[${tipoEnCard(o.tipoReporte)} #${o.numero}] ${resumen}`;
  const lineas = [
    ...(o.funcionalidad ? [`Funcionalidad: ${o.funcionalidad}`] : []),
    `Tipo de reporte: ${tipoEnCard(o.tipoReporte)}`,
    `Causa: ${o.causa ?? ""}`,
    `Criticidad: ${o.criticidad}`,
    `Estado DEV: ${o.estadoDev}`,
    `Origen: Mesa QA, ${o.proyecto}, Observación N° ${o.numero}${o.casoCodigo ? ` (caso ${o.casoCodigo})` : ""}`,
    "",
    `Descripción: ${o.descripcion}`,
  ];
  if (o.obsQA) lineas.push("", `Observaciones QA: ${o.obsQA}`);
  if (o.linkEvidencia) lineas.push("", `Evidencia: ${o.linkEvidencia}`);
  return { titulo, descripcion: lineas.join("\n") };
}
