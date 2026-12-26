-- Cuánto de cada alimento ya se entregó, para cuando se suma algo a un pedido entregado. Solo agrega una columna: no cambia los pedidos existentes.
ALTER TABLE "BuffetLine" ADD COLUMN "delivered" INTEGER NOT NULL DEFAULT 0;
