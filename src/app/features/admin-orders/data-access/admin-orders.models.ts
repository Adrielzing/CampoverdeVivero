import { DeliveryMethod, OrderItem, OrderStatus } from '@shared/utils/order-labels';

export type OrderSource = 'Web' | 'InStore';
export type OrderAction = 'confirm' | 'pay' | 'deliver' | 'cancel';

export interface OrderSummary {
  id: string;
  code: string;
  source: OrderSource;
  status: OrderStatus;
  customerName: string;
  total: number;
  createdAt: string;
}

export interface OrderDetail extends OrderSummary {
  phone: string | null;
  delivery: DeliveryMethod;
  sector: string | null;
  latitude: number | null;
  longitude: number | null;
  subtotal: number;
  shippingCost: number | null;
  trackingKey: string;
  items: OrderItem[];
  history: { status: OrderStatus; at: string; userName: string | null }[];
}

export interface SaleProduct {
  name: string;
  slug: string;
  inStock: boolean;
}

export interface SaleVariant {
  id: string;
  label: string;
  price: number;
  stock: number;
}

export interface SaleLine extends SaleVariant {
  productName: string;
  quantity: number;
}

/** Venta enviada cuya respuesta no llegó: solo se puede reintentar tal cual. */
export interface PendingSale {
  userId: string | undefined;
  key: string;
  lines: SaleLine[];
  customerName: string | null;
}
