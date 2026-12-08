-- CreateTable
CREATE TABLE "Proyecto" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nombre" TEXT NOT NULL,
    "prefijoTramite" TEXT NOT NULL DEFAULT 'PCO',
    "trelloBoard" TEXT,
    "trelloListaQA" TEXT NOT NULL DEFAULT 'Observaciones QA',
    "driveCarpeta" TEXT,
    "ambienteQA" TEXT,
    "creado" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Caso" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "proyectoId" INTEGER NOT NULL,
    "codigo" TEXT NOT NULL,
    "personeria" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "rol" TEXT,
    "prioridad" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "precondiciones" TEXT,
    "datosPrueba" TEXT,
    "pasos" TEXT,
    "esperado" TEXT,
    "estadoQA" TEXT NOT NULL DEFAULT 'Pendiente',
    "actualizado" DATETIME NOT NULL,
    CONSTRAINT "Caso_proyectoId_fkey" FOREIGN KEY ("proyectoId") REFERENCES "Proyecto" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Ejecucion" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "casoId" INTEGER NOT NULL,
    "estado" TEXT NOT NULL,
    "resultado" TEXT,
    "tramite" TEXT,
    "ejecutor" TEXT NOT NULL,
    "fecha" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Ejecucion_casoId_fkey" FOREIGN KEY ("casoId") REFERENCES "Caso" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Observacion" (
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
    "linkEvidencia" TEXT,
    "obsQA" TEXT,
    "obsDev" TEXT,
    "casoId" INTEGER,
    CONSTRAINT "Observacion_proyectoId_fkey" FOREIGN KEY ("proyectoId") REFERENCES "Proyecto" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Observacion_casoId_fkey" FOREIGN KEY ("casoId") REFERENCES "Caso" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Ticket" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "observacionId" INTEGER NOT NULL,
    "shortLink" TEXT,
    "numero" TEXT NOT NULL,
    "url" TEXT,
    "listaActual" TEXT,
    "sincronizado" DATETIME,
    CONSTRAINT "Ticket_observacionId_fkey" FOREIGN KEY ("observacionId") REFERENCES "Observacion" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Evidencia" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nombre" TEXT NOT NULL,
    "url" TEXT,
    "ejecucionId" INTEGER,
    "observacionId" INTEGER,
    "creado" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Evidencia_ejecucionId_fkey" FOREIGN KEY ("ejecucionId") REFERENCES "Ejecucion" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Evidencia_observacionId_fkey" FOREIGN KEY ("observacionId") REFERENCES "Observacion" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Usuario" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nombre" TEXT NOT NULL,
    "email" TEXT
);

-- CreateIndex
CREATE UNIQUE INDEX "Proyecto_nombre_key" ON "Proyecto"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "Caso_proyectoId_codigo_key" ON "Caso"("proyectoId", "codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Observacion_proyectoId_numero_key" ON "Observacion"("proyectoId", "numero");

-- CreateIndex
CREATE UNIQUE INDEX "Ticket_observacionId_key" ON "Ticket"("observacionId");

-- CreateIndex
CREATE UNIQUE INDEX "Ticket_shortLink_key" ON "Ticket"("shortLink");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_nombre_key" ON "Usuario"("nombre");
