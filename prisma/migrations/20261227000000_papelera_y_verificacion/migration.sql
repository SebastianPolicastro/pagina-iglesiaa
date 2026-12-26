-- Papelera de 30 días y verificación en dos pasos. Solo agrega: no cambia los datos existentes.
CREATE TABLE "Papelera" (
  "id" TEXT NOT NULL,
  "tipo" TEXT NOT NULL,
  "titulo" VARCHAR(160) NOT NULL,
  "datos" JSONB NOT NULL,
  "actorId" TEXT NOT NULL,
  "borrado" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Papelera_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Papelera_borrado_idx" ON "Papelera"("borrado");
ALTER TABLE "Admin" ADD COLUMN "totp" VARCHAR(255), ADD COLUMN "totpPendiente" VARCHAR(255), ADD COLUMN "totpPaso" INTEGER;
