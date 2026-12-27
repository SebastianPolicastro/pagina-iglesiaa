-- La aclaración de cada comida ("sin cebolla") va en su renglón, para que se sepa de cuál es.
-- Solo agrega una columna con valor inicial: no cambia los pedidos existentes.
ALTER TABLE "BuffetLine" ADD COLUMN "note" VARCHAR(200) NOT NULL DEFAULT '';
