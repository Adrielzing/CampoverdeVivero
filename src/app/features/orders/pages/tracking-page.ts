import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { API_BASE_URL } from '@core/config/api-config.token';
import { SKIP_ERROR_NOTIFICATION } from '@core/interceptors/error.interceptor';
import { ApiResponse } from '@core/models/api-response.model';
import { Button } from '@shared/ui/button';
import {
  DELIVERY_LABELS,
  DeliveryMethod,
  ORDER_STATUS_LABELS,
  OrderItem,
  OrderStatus,
} from '@shared/utils/order-labels';

interface Tracking {
  code: string;
  status: OrderStatus;
  createdAt: string;
  delivery: DeliveryMethod;
  subtotal: number;
  shippingCost: number | null;
  total: number;
  items: OrderItem[];
  history: { status: OrderStatus; at: string }[];
}

@Component({
  selector: 'app-tracking-page',
  imports: [CurrencyPipe, DatePipe, Button],
  template: `
    <div class="page max-w-2xl">
      @if (failure()) {
        <p class="mb-3" role="alert">{{ failure() }}</p>
        <app-button (pressed)="load()">Reintentar</app-button>
      } @else {
        @if (order(); as order) {
          <h1 class="text-3xl">Pedido {{ order.code }}</h1>
          <p class="text-text-muted">
            Vivero Campoverde · {{ order.createdAt | date: 'dd/MM/yy HH:mm' }} ·
            {{ delivery[order.delivery] }}
          </p>
          <p class="mt-4 mb-2 text-lg">
            Estado: <strong>{{ labels[order.status] }}</strong>
          </p>
          <ol class="mb-6 text-sm text-text-muted print:hidden">
            @for (step of order.history; track step.at) {
              <li>{{ step.at | date: 'dd/MM/yy HH:mm' }} · {{ labels[step.status] }}</li>
            }
          </ol>

          <div class="card">
            <ul class="divide-y divide-border">
              @for (item of order.items; track item.productName + item.variantLabel) {
                <li class="flex justify-between gap-3 py-2">
                  <span
                    >{{ item.quantity }} × {{ item.productName }} ({{ item.variantLabel }})</span
                  >
                  <span class="tabular-nums">{{ item.unitPrice * item.quantity | currency }}</span>
                </li>
              }
            </ul>
            <p class="mt-3 flex justify-between">
              <span>Subtotal</span><span class="tabular-nums">{{ order.subtotal | currency }}</span>
            </p>
            <p class="flex justify-between">
              <span>Envío</span>
              <span class="tabular-nums">{{
                order.shippingCost === null
                  ? order.delivery === 'Delivery'
                    ? 'Por confirmar'
                    : '—'
                  : (order.shippingCost | currency)
              }}</span>
            </p>
            <p class="mt-1 flex justify-between text-lg font-bold">
              <span>Total</span><span class="tabular-nums">{{ order.total | currency }}</span>
            </p>
          </div>

          <p class="mt-3 text-sm text-text-muted">Comprobante del pedido: no es una factura.</p>
          <div class="mt-4 flex gap-3 print:hidden">
            <app-button (pressed)="print()">Imprimir comprobante</app-button>
            <app-button variant="outline" (pressed)="load()">Actualizar estado</app-button>
          </div>
        } @else {
          <p aria-live="polite">Cargando…</p>
        }
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrackingPage {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  readonly key = input.required<string>();

  protected readonly labels = ORDER_STATUS_LABELS;
  protected readonly delivery = DELIVERY_LABELS;
  protected readonly order = signal<Tracking | null>(null);
  protected readonly failure = signal('');

  constructor() {
    effect(() => {
      this.key();
      untracked(() => this.load());
    });
  }

  protected load(): void {
    this.failure.set('');
    this.http
      .get<ApiResponse<Tracking>>(
        `${this.baseUrl}/store/orders/${encodeURIComponent(this.key())}`,
        {
          context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
        },
      )
      .subscribe({
        next: (response) => this.order.set(response.data),
        error: (error: HttpErrorResponse) =>
          this.failure.set(
            error.status === 404
              ? 'No encontramos ese pedido. Revisa el enlace.'
              : 'No pudimos consultar el pedido. Inténtalo de nuevo.',
          ),
      });
  }

  protected print(): void {
    window.print();
  }
}
