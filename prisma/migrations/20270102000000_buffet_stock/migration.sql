-- Cuántas unidades hay de cada comida. Vacío es sin límite, como hasta ahora: no cambia las comidas ni los pedidos existentes.
-- Lo que queda no se guarda: se calcula con los pedidos activos, así nunca se desacomoda.
ALTER TABLE "BuffetItem" ADD COLUMN "stock" INTEGER;
ALTER TABLE "BuffetItem" ADD CONSTRAINT "BuffetItem_stock_check" CHECK ("stock" >= 0);
