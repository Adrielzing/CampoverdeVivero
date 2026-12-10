import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { map, of } from 'rxjs';
import { CartStore } from '@core/cart/cart.store';
import { API_BASE_URL } from '@core/config/api-config.token';
import { SKIP_ERROR_NOTIFICATION } from '@core/interceptors/error.interceptor';
import { withIdempotencyKey } from '@core/interceptors/idempotency.interceptor';
import { ApiResponse } from '@core/models/api-response.model';
import { MyOrdersStore } from '@core/orders/my-orders.store';
import { isFinalFailure, toApiError } from '@core/services/api-error';
import { StoreInfo, StoreInfoService } from '@core/store/store-info.service';
import { DELIVERY_LABELS, DeliveryMethod, OrderItem } from '@shared/utils/order-labels';

export interface OrderData {
  customerName: string;
  delivery: DeliveryMethod;
  sector: string;
  location?: GeoPoint | null;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface OrderResult {
  code: string;
  trackingKey: string;
  subtotal: number;
  /** Vacío cuando la tienda no tiene número configurado. */
  whatsAppUrl: string | null;
}

interface PlacedOrder {
  code: string;
  trackingKey: string;
  subtotal: number;
  items: OrderItem[];
}

/** Se guarda para que un reintento tras recargar la página no cree otro pedido. */
const PENDING_KEY = 'cv_pending_order';

@Injectable({ providedIn: 'root' })
export class CheckoutStore {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly cart = inject(CartStore);
  private readonly myOrders = inject(MyOrdersStore);
  private readonly storeInfo = inject(StoreInfoService);

  readonly sending = signal(false);
  readonly error = signal('');
  /** Lo que cambió desde que se armó el carrito. */
  readonly changes = signal<string[]>([]);
  readonly result = signal<OrderResult | null>(null);

  /** La clave del envío sin confirmar; en memoria por si el navegador no deja guardar. */
  private pending: { intent: string; key: string } | null = null;

  reset(): void {
    this.error.set('');
    this.changes.set([]);
    this.result.set(null);
  }

  send(data: OrderData): void {
    if (this.sending() || this.cart.lines().length === 0) return;
    this.sending.set(true);
    this.error.set('');
    this.changes.set([]);

    const body = {
      items: this.cart.lines().map((l) => ({
        variantId: l.variantId,
        quantity: l.quantity,
        expectedPrice: l.price,
      })),
      customerName: data.customerName.trim(),
      delivery: data.delivery,
      sector: data.delivery === 'Delivery' ? data.sector.trim() : null,
      latitude: deliveryPoint(data)?.lat ?? null,
      longitude: deliveryPoint(data)?.lng ?? null,
    };
    const context = withIdempotencyKey(
      this.keyFor(JSON.stringify(body)),
      new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
    );

    this.http
      .post<ApiResponse<PlacedOrder>>(`${this.baseUrl}/store/orders`, body, { context })
      .subscribe({
        next: (response) => this.succeed(response.data!, data),
        error: (failure: HttpErrorResponse) => this.fail(failure),
      });
  }

  private keyFor(intent: string): string {
    if (this.pending?.intent === intent) return this.pending.key;
    try {
      const stored = JSON.parse(localStorage.getItem(PENDING_KEY) ?? 'null');
      if (stored?.intent === intent) return stored.key;
    } catch {
      // Dato dañado o sin almacenamiento: se genera una clave nueva.
    }
    this.pending = { intent, key: crypto.randomUUID() };
    try {
      localStorage.setItem(PENDING_KEY, JSON.stringify(this.pending));
    } catch {
      // La clave queda en memoria.
    }
    return this.pending.key;
  }

  private forget(): void {
    this.pending = null;
    try {
      localStorage.removeItem(PENDING_KEY);
    } catch {
      // Nada que borrar.
    }
  }

  private succeed(order: PlacedOrder, data: OrderData): void {
    this.forget();
    const text = message(order, data);
    const lines = this.cart.lines();
    this.cart.clear();
    this.myOrders.remember({
      code: order.code,
      trackingKey: order.trackingKey,
      total: order.subtotal,
      createdAt: new Date().toISOString(),
      message: text,
      lines,
    });

    const known = this.storeInfo.info();
    const settings$ = known
      ? of(known)
      : this.http
          .get<ApiResponse<StoreInfo>>(`${this.baseUrl}/store/settings`, {
            context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
          })
          .pipe(map((r) => r.data));

    const finish = (number: string | undefined) => {
      this.result.set({
        code: order.code,
        trackingKey: order.trackingKey,
        subtotal: order.subtotal,
        whatsAppUrl: number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : null,
      });
      this.sending.set(false);
    };
    // El pedido ya está guardado: si no se puede leer el número, igual se muestra el código.
    settings$.subscribe({ next: (s) => finish(s?.whatsAppNumber), error: () => finish(undefined) });
  }

  private fail(failure: HttpErrorResponse): void {
    const error = toApiError(failure);
    if (isFinalFailure(error)) this.forget();

    if (error.status === 409 && error.code?.startsWith('Order.')) {
      const details: string[] = failure.error?.errors ?? [];
      this.cart.revalidate().subscribe((notices) => {
        this.changes.set(notices.length > 0 ? notices : details);
        this.error.set('Revisa tu carrito y vuelve a enviar el pedido.');
        this.sending.set(false);
      });
      return;
    }

    this.error.set(error.message);
    this.sending.set(false);
  }
}

function deliveryPoint(data: OrderData): GeoPoint | null {
  return data.delivery === 'Delivery' ? (data.location ?? null) : null;
}

function message(order: PlacedOrder, data: OrderData): string {
  const point = deliveryPoint(data);
  const delivery =
    data.delivery === 'Delivery'
      ? `${DELIVERY_LABELS.Delivery} (${data.sector.trim()})`
      : DELIVERY_LABELS.Pickup;
  return [
    `Hola, quiero coordinar mi pedido ${order.code}:`,
    ...order.items.map(
      (i) =>
        `- ${i.quantity} x ${i.productName} (${i.variantLabel}) $${(i.unitPrice * i.quantity).toFixed(2)}`,
    ),
    `Subtotal: $${order.subtotal.toFixed(2)}`,
    `Entrega: ${delivery}`,
    ...(point ? [`Ubicación: https://www.google.com/maps?q=${point.lat},${point.lng}`] : []),
    `Nombre: ${data.customerName.trim()}`,
    `Seguimiento: ${new URL(`/pedido/${order.trackingKey}`, document.baseURI).href}`,
  ].join('\n');
}
