"use client";
import { useActionState } from "react";
import { registrarResultado, type Resultado } from "../acciones";
import { ESTADOS_EJECUCION } from "@/lib/estados";

const CLASE: Record<string, string> = { Validado: "v", "Falló": "f", Bloqueado: "b", "N/A": "" };

export function FormResultado({ casoId, prefijo, usuario }: { casoId: number; prefijo: string; usuario: string }) {
  const [res, accion, pendiente] = useActionState<Resultado | null, FormData>(registrarResultado, null);
  return (
    <form action={accion} style={{ display: "grid", gap: 12 }}>
      <input type="hidden" name="casoId" value={casoId} />
      <div className="campo">
        <label htmlFor="resultado">Resultado obtenido</label>
        <textarea id="resultado" name="resultado" placeholder="Qué pasó al ejecutar los pasos" />
      </div>
      <div className="dos">
        <div className="campo"><label htmlFor="tramite">Trámite</label><input id="tramite" name="tramite" placeholder={`${prefijo}-2026-000000`} /></div>
        <div className="campo"><label htmlFor="ejecutor">Ejecutado por</label><input id="ejecutor" name="ejecutor" defaultValue={usuario} /></div>
      </div>
      <div className="dos">
        <div className="campo"><label htmlFor="evidencia">Evidencia</label><input id="evidencia" name="evidencia" type="file" accept="image/*,video/*,.pdf" /></div>
        <div className="campo"><label htmlFor="detalle">Detalle para el nombre del archivo</label><input id="detalle" name="detalle" placeholder="documentos" /></div>
      </div>
      <div className="res-btns" role="group" aria-label="Resultado">
        {ESTADOS_EJECUCION.map((e) => (
          <button key={e} className={`btn ${CLASE[e]}`} type="submit" name="estado" value={e} disabled={pendiente}>{e}</button>
        ))}
      </div>
      {res && <p className={res.ok ? "aviso" : "aviso err"} role="status" style={{ margin: 0 }}>{res.mensaje}</p>}
    </form>
  );
}
