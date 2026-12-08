import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-config.token';
import { SKIP_ERROR_NOTIFICATION } from '@core/interceptors/error.interceptor';
import { withIdempotencyKey } from '@core/interceptors/idempotency.interceptor';
import { ApiResponse } from '@core/models/api-response.model';
import { isFinalFailure, toApiError } from '@core/services/api-error';
import { IdempotencyKeys } from '@core/services/idempotency-keys.service';
import { NotificationService } from '@core/services/notification.service';
import { OrderStatus } from '@shared/utils/order-labels';
import {
  OrderAction,
  OrderDetail,
  OrderSummary,
  SaleProduct,
  SaleVariant,
} from './admin-orders.models';

@Injectable({ providedIn: 'root' })
export class AdminOrdersStore {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly keys = inject(IdempotencyKeys);
  private readonly notifications = inject(NotificationService);

  readonly orders = signal<OrderSummary[]>([]);
  readonly total = signal(0);
  readonly order = signal<OrderDetail | null>(null);
  readonly products = signal<SaleProduct[]>([]);
  readonly picked = signal<{ name: string; variants: SaleVariant[] } | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');

  loadOrders(status: OrderStatus | '', search: string, page: number): void {
    let params = new HttpParams().set('page', page).set('pageSize', 20);
    if (status) params = params.set('status', status);
    if (search) params = params.set('search', search);
    this.loading.set(true);
    this.get<{ items: OrderSummary[]; totalCount: number }>('admin/orders', params).subscribe({
      next: (result) => {
        this.orders.set(result.items);
        this.total.set(result.totalCount);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  loadOrder(id: string): void {
    if (this.order()?.id !== id) {
      this.order.set(null);
      this.error.set('');
    }
    this.get<OrderDetail>(`admin/orders/${id}`).subscribe({
      next: (order) => this.order.set(order),
      error: (failure: HttpErrorResponse) => this.error.set(toApiError(failure).message),
    });
  }

  act(id: string, action: OrderAction): void {
    const intent = `order:${id}:${action}`;
    this.write(
      intent,
      (context) => this.post<OrderDetail>(`admin/orders/${id}/${action}`, {}, context),
      (order) => this.order.set(order),
      // Otra persona pudo cambiar el pedido: se vuelve a leer.
      () => this.loadOrder(id),
    );
  }

  update(id: string, phone: string | null, shippingCost: number | null): void {
    this.write(
      null,
      (context) =>
        this.http
          .put<ApiResponse<OrderDetail>>(
            `${this.baseUrl}/admin/orders/${id}`,
            { phone, shippingCost },
            { context },
          )
          .pipe(map((r) => r.data!)),
      (order) => {
        this.order.set(order);
        this.notifications.showSuccess('Datos guardados.');
      },
    );
  }

  sell(
    items: { variantId: string; quantity: number }[],
    customerName: string | null,
    done: (order: OrderDetail) => void,
  ): void {
    const body = { items, customerName };
    this.write(
      `sale:${JSON.stringify(body)}`,
      (context) => this.post<OrderDetail>('admin/orders/in-store', body, context),
      done,
    );
  }

  searchProducts(search: string): void {
    let params = new HttpParams().set('pageSize', 48);
    if (search) params = params.set('search', search);
    this.get<{ items: SaleProduct[] }>('store/products', params).subscribe((result) =>
      this.products.set(result.items),
    );
  }

  pick(slug: string): void {
    this.get<{ name: string; variants: SaleVariant[] }>(`store/products/${slug}`).subscribe(
      (product) => this.picked.set(product),
    );
  }

  /** Una escritura a la vez; la clave se conserva mientras no se sepa si el servidor la hizo. */
  private write<T>(
    intent: string | null,
    call: (context: HttpContext) => Observable<T>,
    done: (result: T) => void,
    refresh?: () => void,
  ): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    const silent = new HttpContext().set(SKIP_ERROR_NOTIFICATION, true);
    const context = intent ? withIdempotencyKey(this.keys.keyFor(intent), silent) : silent;

    call(context).subscribe({
      next: (result) => {
        if (intent) this.keys.release(intent);
        this.saving.set(false);
        done(result);
      },
      error: (failure: HttpErrorResponse) => {
        const error = toApiError(failure);
        if (intent && isFinalFailure(error)) this.keys.release(intent);
        const details: string[] = failure.error?.errors ?? [];
        this.error.set([error.message, ...details].join(' '));
        this.saving.set(false);
        refresh?.();
      },
    });
  }

  private get<T>(path: string, params?: HttpParams): Observable<T> {
    return this.http
      .get<ApiResponse<T>>(`${this.baseUrl}/${path}`, { params })
      .pipe(map((r) => r.data!));
  }

  private post<T>(path: string, body: unknown, context: HttpContext): Observable<T> {
    return this.http
      .post<ApiResponse<T>>(`${this.baseUrl}/${path}`, body, { context })
      .pipe(map((r) => r.data!));
  }
}
