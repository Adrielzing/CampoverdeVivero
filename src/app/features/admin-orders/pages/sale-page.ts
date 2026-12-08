import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Button } from '@shared/ui/button';
import { SaleLine, SaleVariant } from '../data-access/admin-orders.models';
import { AdminOrdersStore } from '../data-access/admin-orders.store';

@Component({
  selector: 'app-sale-page',
  imports: [CurrencyPipe, Button],
  template: `
    <h1 class="mb-4 text-3xl">Venta en el local</h1>
    <div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
      <section>
        <form
          class="mb-3 flex gap-2"
          (submit)="$event.preventDefault(); store.searchProducts(search.value.trim())"
        >
          <input
            #search
            class="input"
            type="search"
            name="search"
            autocomplete="off"
            placeholder="Buscar planta…"
            aria-label="Buscar planta"
          />
          <app-button type="submit">Buscar</app-button>
        </form>
        <div class="mb-3 flex flex-wrap gap-2">
          @for (product of store.products(); track product.slug) {
            <button
              type="button"
              class="chip disabled:opacity-50"
              [disabled]="!product.inStock"
              (click)="store.pick(product.slug)"
            >
              {{ product.name }}
            </button>
          } @empty {
            <p class="text-text-muted">No hay plantas.</p>
          }
        </div>
        @if (store.picked(); as product) {
          <div class="card">
            <h2 class="mb-2 text-xl">{{ product.name }}</h2>
            <ul class="flex flex-col gap-2">
              @for (variant of product.variants; track variant.id) {
                <li class="flex items-center justify-between gap-3">
                  <span
                    >{{ variant.label }} · {{ variant.price | currency }} · quedan
                    {{ variant.stock }}</span
                  >
                  <app-button
                    variant="outline"
                    [disabled]="variant.stock === 0"
                    (pressed)="add(product.name, variant)"
                  >
                    Agregar {{ variant.label }}
                  </app-button>
                </li>
              }
            </ul>
          </div>
        }
      </section>

      <section class="card flex flex-col gap-3">
        <h2 class="text-xl">Venta</h2>
        <ul class="divide-y divide-border">
          @for (line of lines(); track line.id) {
            <li class="flex items-center justify-between gap-3 py-2">
              <span>{{ line.quantity }} × {{ line.productName }} ({{ line.label }})</span>
              <span class="tabular-nums">{{ line.price * line.quantity | currency }}</span>
              <button
                type="button"
                class="min-h-11 font-semibold text-error"
                (click)="remove(line.id)"
              >
                Quitar
              </button>
            </li>
          } @empty {
            <li class="text-text-muted">Agrega plantas.</li>
          }
        </ul>
        <p class="flex justify-between text-lg font-bold">
          <span>Total</span><span class="tabular-nums">{{ total() | currency }}</span>
        </p>
        <label class="field">
          Cliente (opcional)
          <input
            #customer
            class="input"
            type="text"
            name="customer"
            autocomplete="off"
            maxlength="80"
          />
        </label>
        <p class="field-error" role="alert">{{ store.error() }}</p>
        <app-button
          [disabled]="store.saving() || lines().length === 0"
          (pressed)="register(customer.value)"
        >
          Registrar venta
        </app-button>
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalePage {
  protected readonly store = inject(AdminOrdersStore);
  private readonly router = inject(Router);

  protected readonly lines = signal<SaleLine[]>([]);
  protected readonly total = computed(
    () => this.lines().reduce((sum, l) => sum + Math.round(l.price * 100) * l.quantity, 0) / 100,
  );

  constructor() {
    this.store.error.set('');
    this.store.picked.set(null);
    this.store.searchProducts('');
  }

  protected add(productName: string, variant: SaleVariant): void {
    this.lines.update((lines) => {
      const existing = lines.find((l) => l.id === variant.id);
      if (!existing) return [...lines, { ...variant, productName, quantity: 1 }];
      return lines.map((l) =>
        l === existing ? { ...l, quantity: Math.min(l.quantity + 1, variant.stock) } : l,
      );
    });
  }

  protected remove(variantId: string): void {
    this.lines.update((lines) => lines.filter((l) => l.id !== variantId));
  }

  protected register(customer: string): void {
    this.store.sell(
      this.lines().map((l) => ({ variantId: l.id, quantity: l.quantity })),
      customer.trim() || null,
      (order) => this.router.navigate(['/admin/orders', order.id]),
    );
  }
}
