import { Injectable, signal } from '@angular/core';
import { CartLine } from '../cart/cart.store';

export interface SavedOrder {
  /** Texto enviado por WhatsApp, para poder reenviarlo. */
  message?: string;
  /** Para «pedir de nuevo»; el carrito vuelve a comprobar precios y existencias. */
  lines?: CartLine[];
  code: string;
  trackingKey: string;
  total: number;
  createdAt: string;
}

const STORAGE_KEY = 'cv_orders';
const MAX_SAVED = 20;

/** Pedidos enviados desde este navegador; el estado real se consulta con su enlace. */
@Injectable({ providedIn: 'root' })
export class MyOrdersStore {
  private readonly state = signal<SavedOrder[]>(read());

  readonly orders = this.state.asReadonly();

  remember(order: SavedOrder): void {
    const orders = [order, ...this.state().filter((o) => o.code !== order.code)].slice(
      0,
      MAX_SAVED,
    );
    this.state.set(orders);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Sin almacenamiento el enlace igual se muestra al enviar el pedido.
    }
  }
}

function read(): SavedOrder[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(stored)
      ? stored.filter(
          (o): o is SavedOrder => typeof o?.code === 'string' && typeof o?.trackingKey === 'string',
        )
      : [];
  } catch {
    return [];
  }
}
