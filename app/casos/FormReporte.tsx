"use client";
import { useActionState, useState } from "react";
import { reportarObservacion, type Resultado } from "../acciones";
import { CAUSAS, CRITICIDADES, TIPOS_REPORTE } from "@/lib/estados";

export function FormReporte({ proyectoId, casoId, abierto, sugerencia }: { proyectoId: number; casoId?: number; abierto: boolean; sugerencia: string }) {
  const [ver, setVer] = useState(abierto);
  const [res, accion, pendiente] = useActionState<Resultado | null, FormData>(reportarObservacion, null);
  if (!ver) return <button type="button" onClick={() => setVer(true)}>Reportar bug o propuesta de mejora</button>;
  return (
    <form action={accion} className="bug">
      <b>Reportar observación</b>
      <input type="hidden" name="proyectoId" value={proyectoId} />
      {casoId && <input type="hidden" name="casoId" value={casoId} />}
      <div><label htmlFor="descripcion">Descripción</label><textarea id="descripcion" name="descripcion" defaultValue={sugerencia} required /></div>
      <div className="dos">
        <div><label htmlFor="tipoReporte">Tipo</label><select id="tipoReporte" name="tipoReporte">{TIPOS_REPORTE.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div><label htmlFor="criticidad">Criticidad</label><select id="criticidad" name="criticidad" defaultValue="ALTA">{CRITICIDADES.map((t) => <option key={t}>{t}</option>)}</select></div>
      </div>
      <div className="dos">
        <div><label htmlFor="causa">Causa</label><select id="causa" name="causa">{CAUSAS.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div><label htmlFor="linkEvidencia">Link de evidencia</label><input id="linkEvidencia" name="linkEvidencia" type="url" placeholder="https://drive.google.com/…" /></div>
      </div>
      <div><label htmlFor="obsQA">Observaciones QA</label><input id="obsQA" name="obsQA" /></div>
      <button className="pri" type="submit" disabled={pendiente}>{pendiente ? "Creando…" : "Crear observación y card en Trello"}</button>
      {res && <p className={res.ok ? "msg" : "msg err"} role="status">{res.mensaje}</p>}
    </form>
  );
}
