"use client";
import { useActionState, useState } from "react";
import { reportarObservacion, type Resultado } from "../acciones";
import { CAUSAS, CRITICIDADES, TIPOS_REPORTE } from "@/lib/estados";
import { IcoTrello } from "../Iconos";

export function FormReporte({ proyectoId, casoId, abierto, sugerencia }: { proyectoId: number; casoId?: number; abierto: boolean; sugerencia: string }) {
  const [ver, setVer] = useState(abierto);
  const [res, accion, pendiente] = useActionState<Resultado | null, FormData>(reportarObservacion, null);
  if (!ver) return <div><button type="button" className="btn" onClick={() => setVer(true)}>Reportar bug o propuesta de mejora</button></div>;
  return (
    <form action={accion} style={{ display: "grid", gap: 12, padding: 14, border: "1px solid var(--line)", borderRadius: 8, background: "var(--subtle)" }}>
      <input type="hidden" name="proyectoId" value={proyectoId} />
      {casoId && <input type="hidden" name="casoId" value={casoId} />}
      <div className="campo"><label htmlFor="descripcion">Descripción</label><textarea id="descripcion" name="descripcion" defaultValue={sugerencia} required /></div>
      <div className="dos">
        <div className="campo"><label htmlFor="tipoReporte">Tipo de reporte</label><select id="tipoReporte" name="tipoReporte">{TIPOS_REPORTE.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div className="campo"><label htmlFor="criticidad">Criticidad</label><select id="criticidad" name="criticidad" defaultValue="ALTA">{CRITICIDADES.map((t) => <option key={t}>{t}</option>)}</select></div>
      </div>
      <div className="dos">
        <div className="campo"><label htmlFor="causa">Causa</label><select id="causa" name="causa">{CAUSAS.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div className="campo"><label htmlFor="linkEvidencia">Link de evidencia</label><input id="linkEvidencia" name="linkEvidencia" type="url" placeholder="https://drive.google.com/…" /></div>
      </div>
      <div className="campo"><label htmlFor="obsQA">Observaciones QA</label><input id="obsQA" name="obsQA" placeholder="Opcional" /></div>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
        <button type="button" className="btn" onClick={() => setVer(false)}>Cancelar</button>
        <button className="btn pri" type="submit" disabled={pendiente}><IcoTrello />{pendiente ? "Creando…" : "Crear observación y card en Trello"}</button>
      </div>
      {res && <p className={res.ok ? "aviso" : "aviso err"} role="status" style={{ margin: 0 }}>{res.mensaje}</p>}
    </form>
  );
}
