import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '@shared/ui/button';
import { ORDER_STATUS_LABELS, OrderStatus } from '@shared/utils/order-labels';
import { AdminOrdersStore } from '../data-access/admin-orders.store';

@Component({
  selector: 'app-orders-page',
  imports: [RouterLink, CurrencyPipe, DatePipe, Button],
  template: `
    <h1 class="mb-4 text-3xl">Pedidos</h1>
    <form
      class="mb-4 flex flex-wrap items-end gap-3"
      (submit)="$event.preventDefault(); filter(status.value, search.value)"
    >
      <label class="field">
        Estado
        <select #status class="input" name="status" (change)="filter(status.value, search.value)">
          <option value="">Todos</option>
          @for (item of statuses; track item) {
            <option [value]="item">{{ labels[item] }}</option>
          }
        </select>
      </label>
      <label class="field grow">
        Código o cliente
        <input
          #search
          class="input"
          type="search"
          name="search"
          autocomplete="off"
          placeholder="CV-1001…"
        />
      </label>
      <app-button type="submit">Buscar</app-button>
    </form>

    @if (store.loading()) {
      <p class="text-text-muted" aria-live="polite">Cargando…</p>
    } @else {
      <ul class="card divide-y divide-border p-0">
        @for (order of store.orders(); track order.id) {
          <li>
            <a
              class="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 hover:bg-surface"
              [routerLink]="[order.id]"
            >
              <strong class="w-24">{{ order.code }}</strong>
              <span class="min-w-0 grow break-words">
                {{ order.customerName }}{{ order.source === 'InStore' ? ' · en el local' : '' }}
              </span>
              <span class="text-sm text-text-muted">{{
                order.createdAt | date: 'dd/MM HH:mm'
              }}</span>
              <span class="rounded-pill bg-surface px-3 py-1 text-xs font-bold">{{
                labels[order.status]
              }}</span>
              <span class="w-20 text-right tabular-nums">{{ order.total | currency }}</span>
            </a>
          </li>
        } @empty {
          <li class="p-4 text-text-muted">No hay pedidos.</li>
        }
      </ul>
      @if (store.total() > 20) {
        <nav class="mt-4 flex items-center gap-3" aria-label="Paginación">
          <app-button variant="outline" [disabled]="page() === 1" (pressed)="go(page() - 1)"
            >Anterior</app-button
          >
          <span class="tabular-nums">Página {{ page() }}</span>
          <app-button
            variant="outline"
            [disabled]="page() * 20 >= store.total()"
            (pressed)="go(page() + 1)"
            >Siguiente</app-button
          >
        </nav>
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersPage {
  protected readonly store = inject(AdminOrdersStore);
  protected readonly labels = ORDER_STATUS_LABELS;
  protected readonly statuses = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[];
  protected readonly page = signal(1);
  private query: { status: OrderStatus | ''; search: string } = { status: '', search: '' };

  constructor() {
    this.go(1);
  }

  protected filter(status: string, search: string): void {
    this.query = { status: status as OrderStatus | '', search: search.trim() };
    this.go(1);
  }

  protected go(page: number): void {
    this.page.set(page);
    this.store.loadOrders(this.query.status, this.query.search, page);
  }
}
