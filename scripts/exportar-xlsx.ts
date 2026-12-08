// Guarda QA_TESI_Datos como Excel en data/QA_TESI_Datos.xlsx, con las mismas pestañas que la hoja de Google.
// Sirve para crear la hoja la primera vez (se sube a Drive y se convierte) o para actualizarla a mano
// mientras la cuenta de servicio no esté configurada en .env.
// Uso: npm run exportar:xlsx
import ExcelJS from "exceljs";
import path from "node:path";
import { tablasDatos } from "@/lib/exportar";

async function main() {
  const tablas = await tablasDatos();
  const wb = new ExcelJS.Workbook();
  for (const [nombre, filas] of Object.entries(tablas)) {
    const ws = wb.addWorksheet(nombre);
    ws.addRows(filas);
    ws.getRow(1).font = { bold: true };
    ws.views = [{ state: "frozen", ySplit: 1 }];
  }
  const destino = path.join(process.cwd(), "data", "QA_TESI_Datos.xlsx");
  await wb.xlsx.writeFile(destino);
  console.log(`Guardado ${destino}: ${tablas.Observaciones.length - 1} observaciones, ${tablas.Casos.length - 1} casos.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
