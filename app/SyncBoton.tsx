"use client";
import { useState, useTransition } from "react";
import { sincronizarAhora } from "./acciones";
import { IcoSync } from "./Iconos";

export function SyncBoton() {
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, start] = useTransition();
  return (
    <>
      <button className="btn sm" disabled={pendiente} onClick={() => start(async () => { const r = await sincronizarAhora(); setMsg({ ok: r.ok, texto: r.mensaje }); })}>
        <IcoSync />{pendiente ? "Sincronizando…" : "Sincronizar Trello"}
      </button>
      {msg && <span className="kv" role="status" style={msg.ok ? undefined : { color: "var(--err)" }}>{msg.texto}</span>}
    </>
  );
}
