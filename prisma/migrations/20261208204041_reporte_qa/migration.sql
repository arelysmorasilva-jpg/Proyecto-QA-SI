-- AlterTable
ALTER TABLE "Observacion" ADD COLUMN "funcionalidad" TEXT;

-- "Propuesta de mejora" pasa a llamarse "Mejora"
UPDATE "Observacion" SET "tipoReporte" = 'Mejora' WHERE "tipoReporte" LIKE '%mejora%';
