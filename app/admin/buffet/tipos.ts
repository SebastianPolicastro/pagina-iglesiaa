export type Alimento = { id: string; name: string; price: number; available: boolean; station: string };
export type Pedido = {
  id: string; number: number; name: string; note: string; total: number; paidCash: number; paidTransfer: number;
  hora: string; entregado: boolean; anulado: boolean; lines: { itemId: string; name: string; price: number; quantity: number; delivered: number; started: number; ready: number }[];
};
export type Dia = { rev: number; id: string; titulo: string; viejo: boolean; items: Alimento[]; pedidos: Pedido[] };
