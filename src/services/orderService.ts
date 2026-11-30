import { apiFetch } from './api';

export type OrderStatus = 'pendente' | 'pago' | 'enviado' | 'entregue' | 'cancelado';
export type PaymentMethod = 'pix' | 'cartao' | 'boleto';

export interface OrderItem {
  id_item: number;
  id_produto: number;
  quantidade: number;
  preco_unitario: number;
  produtos?: { nome: string; imagem?: string | null } | null;
}

export interface Order {
  id_pedido: number;
  valor_total: number;
  valor_frete: number;
  status: OrderStatus;
  metodo_pagamento: PaymentMethod | string | null;
  id_cupom?: number | null;
  /** 'mobile' (feito no app), 'web' (feito no site) ou null (pedidos antigos). */
  origem: 'mobile' | 'web' | null;
  data_pedido: string;
  itens_pedido?: OrderItem[];
}

export interface CheckoutLine {
  id_produto: number;
  quantidade: number;
}

export interface DeliveryDestinationPayload {
  estado: string;
  cidade: string;
}

export interface CouponPreview {
  codigo: string;
  tipo: 'percentual' | 'fixo' | string;
  valor: number;
  valor_desconto: number;
}

const CANCELLATION_WINDOW_MS = 2 * 60 * 60 * 1000;

/** Regra de domínio da API: não permite cancelar pedidos entregues, cancelados ou após 2 horas. */
export function canCancelOrder(order: Order, now = Date.now()): boolean {
  if (order.status === 'cancelado' || order.status === 'entregue') return false;
  const createdMs = new Date(order.data_pedido).getTime();
  if (Number.isNaN(createdMs)) return true;
  return now - createdMs <= CANCELLATION_WINDOW_MS;
}

/** Chave única por tentativa de compra (o NestJS usa para não duplicar pedidos em reenvios). */
export function newIdempotencyKey(): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `app-${Date.now().toString(36)}-${random}`;
}

export const orderService = {
  async checkout(input: {
    produtos: CheckoutLine[];
    metodoPagamento: PaymentMethod;
    idempotencyKey: string;
    enderecoEntrega: DeliveryDestinationPayload;
    codigoCupom?: string;
  }): Promise<Order> {
    const response = await apiFetch<{ mensagem: string; pedido: Order }>('/pedidos', {
      method: 'POST',
      headers: { 'Idempotency-Key': input.idempotencyKey },
      body: JSON.stringify({
        produtos: input.produtos,
        metodo_pagamento: input.metodoPagamento,
        endereco_entrega: {
          estado: input.enderecoEntrega.estado.trim().toUpperCase(),
          cidade: input.enderecoEntrega.cidade.trim(),
        },
        ...(input.codigoCupom ? { codigo_cupom: input.codigoCupom.trim().toUpperCase() } : {}),
      }),
    });
    return response.pedido;
  },

  /** Todos os pedidos da conta: os feitos no app e os feitos no site. */
  async myOrders(): Promise<Order[]> {
    const orders = await apiFetch<Order[]>('/usuario/pedidos');
    return Array.isArray(orders) ? orders : [];
  },

  async cancel(orderId: number): Promise<Order | null> {
    const response = await apiFetch<{ pedido: Order | null }>(
      `/usuario/pedidos/${orderId}/cancelar`,
      { method: 'PATCH' },
    );
    return response.pedido;
  },

  async pay(orderId: number): Promise<Order | null> {
    const response = await apiFetch<{ pedido: Order | null }>(`/pedidos/${orderId}/pagar`, {
      method: 'POST',
    });
    return response.pedido;
  },

  async validateCoupon(codigo: string, subtotal: number): Promise<CouponPreview> {
    return apiFetch<CouponPreview>('/cupons/validar', {
      method: 'POST',
      anonymous: true,
      body: JSON.stringify({ codigo: codigo.trim().toUpperCase(), subtotal }),
    });
  },
};
