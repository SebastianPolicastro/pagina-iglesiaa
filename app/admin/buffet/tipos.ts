export type Alimento = { id: string; name: string; price: number; available: boolean };
export type Pedido = {
  id: string; number: number; name: string; note: string; total: number; paidCash: number; paidTransfer: number;
  hora: string; entregado: boolean; anulado: boolean; lines: { itemId: string; name: string; price: number; quantity: number; delivered: number }[];
};
export type Dia = { al: number; id: string; titulo: string; viejo: boolean; items: Alimento[]; pedidos: Pedido[] };
