"use client";
import { useActionState } from "react";
import { registrarResultado, type Resultado } from "../acciones";
import { ESTADOS_EJECUCION } from "@/lib/estados";

export function FormResultado({ casoId, prefijo, usuario }: { casoId: number; prefijo: string; usuario: string }) {
  const [res, accion, pendiente] = useActionState<Resultado | null, FormData>(registrarResultado, null);
  return (
    <form action={accion} style={{ display: "grid", gap: 10 }}>
      <input type="hidden" name="casoId" value={casoId} />
      <div>
        <label htmlFor="resultado">Resultado obtenido</label>
        <textarea id="resultado" name="resultado" />
      </div>
      <div className="dos">
        <div><label htmlFor="tramite">Trámite</label><input id="tramite" name="tramite" placeholder={`${prefijo}-2026-000000`} /></div>
        <div><label htmlFor="ejecutor">Ejecutado por</label><input id="ejecutor" name="ejecutor" defaultValue={usuario} /></div>
      </div>
      <div className="dos">
        <div><label htmlFor="evidencia">Evidencia</label><input id="evidencia" name="evidencia" type="file" accept="image/*,video/*,.pdf" /></div>
        <div><label htmlFor="detalle">Detalle para el nombre</label><input id="detalle" name="detalle" placeholder="documentos" /></div>
      </div>
      <div>
        <label>Marcar resultado</label>
        <div className="acts">
          {ESTADOS_EJECUCION.map((e) => (
            <button key={e} type="submit" name="estado" value={e} disabled={pendiente}>{e}</button>
          ))}
        </div>
      </div>
      {res && <p className={res.ok ? "msg" : "msg err"} role="status">{res.mensaje}</p>}
    </form>
  );
}
