-- Exámenes adicionales de cada material. Solo agrega una columna vacía: el primer examen sigue en "formUrl".
ALTER TABLE "Material" ADD COLUMN "moreForms" TEXT[] DEFAULT ARRAY[]::TEXT[];
