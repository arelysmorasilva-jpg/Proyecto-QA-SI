"use client";
import { useState, useTransition } from "react";
import { sincronizarAhora } from "./acciones";

export function SyncBoton() {
  const [msg, setMsg] = useState("");
  const [pendiente, start] = useTransition();
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
      {msg && <span className="kv" role="status">{msg}</span>}
      <button disabled={pendiente} onClick={() => start(async () => setMsg((await sincronizarAhora()).mensaje))}>
        {pendiente ? "Sincronizando…" : "Sincronizar Trello"}
      </button>
    </span>
  );
}
