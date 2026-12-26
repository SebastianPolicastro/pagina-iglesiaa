-- Buffet: días, menú y pedidos. Solo crea tablas nuevas: no cambia ni borra nada de lo existente.
-- CreateTable
CREATE TABLE "BuffetDay" (
    "id" TEXT NOT NULL,
    "open" BOOLEAN,
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),
    "lastNumber" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "BuffetDay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuffetItem" (
    "id" TEXT NOT NULL,
    "dayId" TEXT NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "price" INTEGER NOT NULL,
    "available" BOOLEAN NOT NULL DEFAULT true,
    "position" SERIAL NOT NULL,

    CONSTRAINT "BuffetItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuffetOrder" (
    "id" TEXT NOT NULL,
    "dayId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "note" VARCHAR(200) NOT NULL DEFAULT '',
    "total" INTEGER NOT NULL,
    "paidCash" INTEGER NOT NULL DEFAULT 0,
    "paidTransfer" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deliveredAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),

    CONSTRAINT "BuffetOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuffetLine" (
    "orderId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "price" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "BuffetLine_pkey" PRIMARY KEY ("orderId","itemId")
);

-- CreateIndex
CREATE UNIQUE INDEX "BuffetDay_open_key" ON "BuffetDay"("open");

-- CreateIndex
CREATE INDEX "BuffetDay_openedAt_idx" ON "BuffetDay"("openedAt");

-- CreateIndex
CREATE INDEX "BuffetItem_dayId_position_idx" ON "BuffetItem"("dayId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "BuffetOrder_dayId_number_key" ON "BuffetOrder"("dayId", "number");

-- CreateIndex
CREATE INDEX "BuffetLine_itemId_idx" ON "BuffetLine"("itemId");

-- AddForeignKey
ALTER TABLE "BuffetItem" ADD CONSTRAINT "BuffetItem_dayId_fkey" FOREIGN KEY ("dayId") REFERENCES "BuffetDay"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuffetOrder" ADD CONSTRAINT "BuffetOrder_dayId_fkey" FOREIGN KEY ("dayId") REFERENCES "BuffetDay"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuffetLine" ADD CONSTRAINT "BuffetLine_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "BuffetOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuffetLine" ADD CONSTRAINT "BuffetLine_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "BuffetItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

