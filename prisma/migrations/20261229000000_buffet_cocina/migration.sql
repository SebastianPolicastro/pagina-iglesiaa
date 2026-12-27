-- Cocina del buffet: cuántas unidades de cada renglón se empezaron y cuántas están listas, dónde se prepara cada alimento,
-- y un número de versión del día para avisar los cambios. Solo agrega columnas con valor inicial: no cambia los pedidos existentes.
ALTER TABLE "BuffetDay" ADD COLUMN "rev" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "BuffetItem" ADD COLUMN "station" VARCHAR(20) NOT NULL DEFAULT 'cocina';
ALTER TABLE "BuffetLine" ADD COLUMN "started" INTEGER NOT NULL DEFAULT 0, ADD COLUMN "ready" INTEGER NOT NULL DEFAULT 0;
-- La base rechaza cualquier cantidad imposible, aunque el error esté en el código.
ALTER TABLE "BuffetLine" ADD CONSTRAINT "BuffetLine_cocina_check" CHECK (0 <= "ready" AND "ready" <= "started" AND "started" <= "quantity");
ALTER TABLE "BuffetLine" ADD CONSTRAINT "BuffetLine_delivered_check" CHECK (0 <= "delivered" AND "delivered" <= "quantity");
