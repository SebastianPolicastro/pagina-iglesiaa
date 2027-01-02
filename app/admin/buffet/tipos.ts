export type Alimento = { id: string; name: string; price: number; available: boolean; stock: number | null };
// `van`: las ya pedidas. `quedan`: null si no tiene límite. `hay`: si se puede pedir.
export type AlimentoConStock = Alimento & { van: number; quedan: number | null; hay: boolean };
export type Pedido = {
  id: string; number: number; name: string; note: string; total: number; paidCash: number; paidTransfer: number;
  hora: string; entregado: boolean; anulado: boolean; lines: { itemId: string; name: string; note: string; price: number; quantity: number; delivered: number; started: number; ready: number }[];
};
export type Dia = { rev: number; id: string; titulo: string; viejo: boolean; items: Alimento[]; pedidos: Pedido[] };
