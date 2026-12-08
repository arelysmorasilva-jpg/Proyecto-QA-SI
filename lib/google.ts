// Drive (evidencias) y Sheets (QA_TESI_Datos) con una cuenta de servicio.
// La cuenta de servicio tiene que tener permiso de edición en la carpeta y en la hoja.
import { GoogleAuth } from "google-auth-library";

let auth: GoogleAuth | null = null;

export function googleConfigurado(): boolean {
  return Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
}

async function token(): Promise<string> {
  if (!auth) {
    auth = new GoogleAuth({
      credentials: JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON ?? "{}"),
      scopes: ["https://www.googleapis.com/auth/drive", "https://www.googleapis.com/auth/spreadsheets"],
    });
  }
  const t = await auth.getAccessToken();
  if (!t) throw new Error("No se pudo obtener un token de Google: revisá GOOGLE_SERVICE_ACCOUNT_JSON.");
  return t;
}

/** Nombre de evidencia con la regla de QA: ev_N<N°>_<trámite>_<detalle>.<ext> */
export function nombreEvidencia(numero: number | string, tramite: string, detalle: string, archivo: string): string {
  const ext = (archivo.split(".").pop() ?? "jpg").toLowerCase();
  const tr = tramite.replace(/^([A-Z]+)-\d{4}-0*/, "$1") || "sintramite"; // PCO-2026-000445 -> PCO445
  const det = detalle.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "evidencia";
  return `ev_N${numero}_${tr}_${det}.${ext}`;
}

export async function subirEvidencia(carpeta: string, nombre: string, archivo: Blob): Promise<string> {
  const meta = { name: nombre, parents: [carpeta] };
  const body = new FormData();
  body.append("metadata", new Blob([JSON.stringify(meta)], { type: "application/json" }));
  body.append("file", archivo);
  const res = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink&supportsAllDrives=true", {
    method: "POST",
    headers: { Authorization: `Bearer ${await token()}` },
    body,
  });
  if (!res.ok) throw new Error(`Drive respondió ${res.status}: ${await res.text()}`);
  const j = (await res.json()) as { webViewLink: string };
  return j.webViewLink;
}

/** Reemplaza el contenido de una pestaña completa de la hoja. */
export async function escribirPestana(sheetId: string, pestana: string, filas: (string | number | null)[][]) {
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values`;
  const h = { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" };
  const rango = encodeURIComponent(`${pestana}!A:Z`);
  let r = await fetch(`${base}/${rango}:clear`, { method: "POST", headers: h });
  if (!r.ok) throw new Error(`Sheets respondió ${r.status} al limpiar ${pestana}: ${await r.text()}`);
  r = await fetch(`${base}/${encodeURIComponent(`${pestana}!A1`)}?valueInputOption=RAW`, {
    method: "PUT",
    headers: h,
    body: JSON.stringify({ values: filas }),
  });
  if (!r.ok) throw new Error(`Sheets respondió ${r.status} al escribir ${pestana}: ${await r.text()}`);
}
