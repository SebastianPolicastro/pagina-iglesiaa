-- Final y lugar opcionales de cada encuentro. Solo agrega columnas vacías: no cambia los datos existentes.
ALTER TABLE "Event" ADD COLUMN "end" TIMESTAMP(3), ADD COLUMN "place" VARCHAR(160);
