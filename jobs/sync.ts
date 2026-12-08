// Proceso aparte que consulta Trello cada MINUTOS_SYNC minutos y actualiza QA_TESI_Datos.
// Se arranca con: npm run sync   (o junto con la app: npm run dev:todo)
import { MINUTOS_SYNC } from "@/config/trello";
import { sincronizarTrello } from "@/lib/sync";
import { exportarDatos } from "@/lib/exportar";

async function vuelta() {
  const hora = new Date().toLocaleTimeString("es-AR");
  try {
    console.log(`[${hora}] ${await sincronizarTrello()}`);
    console.log(`[${hora}] ${await exportarDatos()}`);
  } catch (e) {
    console.error(`[${hora}] Error:`, e instanceof Error ? e.message : e);
  }
}

console.log(`Sincronización con Trello cada ${MINUTOS_SYNC} minutos. Ctrl+C para detener.`);
void vuelta();
setInterval(vuelta, MINUTOS_SYNC * 60_000);
