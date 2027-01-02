-- Los eventos que se cargaron juntos comparten este código. Vacío: se hace una sola vez.
ALTER TABLE "Event" ADD COLUMN "serie" TEXT;
CREATE INDEX "Event_serie_idx" ON "Event"("serie");
