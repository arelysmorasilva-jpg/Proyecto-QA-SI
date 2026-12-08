-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Observacion" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "proyectoId" INTEGER NOT NULL,
    "numero" INTEGER NOT NULL,
    "descripcion" TEXT NOT NULL,
    "tipoReporte" TEXT NOT NULL,
    "causa" TEXT,
    "criticidad" TEXT NOT NULL,
    "estadoQA" TEXT NOT NULL DEFAULT 'Pendiente',
    "estadoDev" TEXT NOT NULL DEFAULT 'Pendiente',
    "fechaReporte" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaCorreccion" DATETIME,
    "retests" INTEGER NOT NULL DEFAULT 0,
    "fechaUltimoRetest" DATETIME,
    "linkEvidencia" TEXT,
    "obsQA" TEXT,
    "obsDev" TEXT,
    "casoId" INTEGER,
    CONSTRAINT "Observacion_proyectoId_fkey" FOREIGN KEY ("proyectoId") REFERENCES "Proyecto" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Observacion_casoId_fkey" FOREIGN KEY ("casoId") REFERENCES "Caso" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Observacion" ("casoId", "causa", "criticidad", "descripcion", "estadoDev", "estadoQA", "fechaCorreccion", "fechaReporte", "id", "linkEvidencia", "numero", "obsDev", "obsQA", "proyectoId", "tipoReporte") SELECT "casoId", "causa", "criticidad", "descripcion", "estadoDev", "estadoQA", "fechaCorreccion", "fechaReporte", "id", "linkEvidencia", "numero", "obsDev", "obsQA", "proyectoId", "tipoReporte" FROM "Observacion";
DROP TABLE "Observacion";
ALTER TABLE "new_Observacion" RENAME TO "Observacion";
CREATE UNIQUE INDEX "Observacion_proyectoId_numero_key" ON "Observacion"("proyectoId", "numero");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
