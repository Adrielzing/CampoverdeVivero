import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartStore } from '@core/cart/cart.store';
import { MyOrdersStore, SavedOrder } from '@core/orders/my-orders.store';
import { StoreInfoService } from '@core/store/store-info.service';

@Component({
  selector: 'app-my-orders-page',
  imports: [RouterLink, CurrencyPipe, DatePipe],
  template: `
    <div class="page">
      <h1 class="mb-2 text-3xl">Mis pedidos</h1>
      <p class="mb-6 text-text-muted">Los pedidos enviados desde este navegador.</p>
      <ul class="flex flex-col gap-3">
        @for (order of store.orders(); track order.code) {
          <li class="card">
            <a
              class="flex items-center justify-between gap-4 hover:text-primary"
              [routerLink]="['/pedido', order.trackingKey]"
            >
              <span>
                <strong class="block">{{ order.code }}</strong>
                <span class="text-sm text-text-muted">{{
                  order.createdAt | date: 'dd/MM/yy HH:mm'
                }}</span>
              </span>
              <span class="text-right">
                <span class="block tabular-nums">{{ order.total | currency }}</span>
                <span class="text-sm font-semibold text-primary">Ver estado</span>
              </span>
            </a>
            <div class="mt-3 flex flex-wrap gap-3">
              @if (order.message && info.info()?.whatsAppNumber) {
                <a
                  class="chip"
                  target="_blank"
                  rel="noopener"
                  [href]="whatsApp(order.message)"
                  (click)="info.track('WhatsAppClick')"
                  >Reenviar por WhatsApp</a
                >
              }
              @if (order.lines?.length) {
                <button type="button" class="chip" (click)="orderAgain(order)">
                  Pedir de nuevo
                </button>
              }
            </div>
          </li>
        } @empty {
          <li>
            Todavía no tienes pedidos.
            <a class="font-semibold text-primary underline" routerLink="/catalog">Ver plantas</a>
          </li>
        }
      </ul>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyOrdersPage {
  protected readonly store = inject(MyOrdersStore);
  protected readonly info = inject(StoreInfoService);
  private readonly cart = inject(CartStore);
  private readonly router = inject(Router);

  protected whatsApp(message: string): string {
    return `https://wa.me/${this.info.info()!.whatsAppNumber}?text=${encodeURIComponent(message)}`;
  }

  protected orderAgain(order: SavedOrder): void {
    for (const { quantity, ...line } of order.lines ?? []) this.cart.add(line, quantity);
    this.router.navigate(['/cart']);
  }
}
