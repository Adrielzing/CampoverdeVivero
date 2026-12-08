import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MyOrdersStore } from '@core/orders/my-orders.store';

@Component({
  selector: 'app-my-orders-page',
  imports: [RouterLink, CurrencyPipe, DatePipe],
  template: `
    <div class="page">
      <h1 class="mb-2 text-3xl">Mis pedidos</h1>
      <p class="mb-6 text-text-muted">Los pedidos enviados desde este navegador.</p>
      <ul class="flex flex-col gap-3">
        @for (order of store.orders(); track order.code) {
          <li>
            <a
              class="card flex items-center justify-between gap-4 hover:border-primary"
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
}
