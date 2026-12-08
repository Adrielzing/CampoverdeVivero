export type OrderStatus = 'New' | 'Confirmed' | 'Paid' | 'Delivered' | 'Cancelled';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  New: 'Nuevo',
  Confirmed: 'Confirmado',
  Paid: 'Pagado',
  Delivered: 'Entregado',
  Cancelled: 'Cancelado',
};

export type DeliveryMethod = 'Pickup' | 'Delivery';

export const DELIVERY_LABELS: Record<DeliveryMethod, string> = {
  Pickup: 'Retiro en el vivero',
  Delivery: 'A domicilio',
};

export interface OrderItem {
  productName: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
}
