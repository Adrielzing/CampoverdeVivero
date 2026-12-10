import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Button } from '@shared/ui/button';
import { TrashIcon } from '@shared/ui/trash-icon';
import { SaleLine, SaleVariant } from '../data-access/admin-orders.models';
import { AdminOrdersStore } from '../data-access/admin-orders.store';

@Component({
  selector: 'app-sale-page',
  imports: [CurrencyPipe, Button, TrashIcon],
  template: `
    <h1 class="mb-4 text-3xl">Venta en el local</h1>
    @if (pending() && !store.saving()) {
      <div
        animate.enter="fx-in"
        animate.leave="fx-out"
        class="card mb-4 border-accent bg-accent-soft"
        role="alert"
      >
        <p class="mb-2">No sabemos si la última venta se registró. Reinténtala: no se duplicará.</p>
        <button type="button" class="chip" (click)="discard()">Descartar</button>
      </div>
    }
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
          <div animate.enter="fx-in" animate.leave="fx-out" class="card">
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
                    [disabled]="variant.stock === 0 || !!pending()"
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
              @if (!pending()) {
                <button
                  type="button"
                  class="btn-trash"
                  title="Quitar"
                  [attr.aria-label]="'Quitar ' + line.productName"
                  (click)="remove(line.id)"
                >
                  <app-trash-icon />
                </button>
              }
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
            [value]="pending()?.customerName ?? ''"
            [readOnly]="!!pending()"
          />
        </label>
        <p class="field-error" role="alert">{{ store.error() }}</p>
        <app-button
          [disabled]="store.saving() || lines().length === 0"
          (pressed)="register(customer.value)"
        >
          {{ pending() && !store.saving() ? 'Reintentar registro' : 'Registrar venta' }}
        </app-button>
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalePage {
  protected readonly store = inject(AdminOrdersStore);
  private readonly router = inject(Router);

  private readonly draft = signal<SaleLine[]>([]);
  protected readonly pending = this.store.pendingSale;
  protected readonly lines = computed(() => this.pending()?.lines ?? this.draft());
  protected readonly total = computed(
    () => this.lines().reduce((sum, l) => sum + Math.round(l.price * 100) * l.quantity, 0) / 100,
  );

  constructor() {
    this.store.error.set('');
    this.store.picked.set(null);
    this.store.searchProducts('');
    this.store.restoreSale();
  }

  protected discard(): void {
    if (window.confirm('¿Descartar? Revisa antes en Pedidos si la venta quedó registrada.')) {
      this.store.discardSale();
    }
  }

  protected add(productName: string, variant: SaleVariant): void {
    this.draft.update((lines) => {
      const existing = lines.find((l) => l.id === variant.id);
      if (!existing) return [...lines, { ...variant, productName, quantity: 1 }];
      return lines.map((l) =>
        l === existing ? { ...l, quantity: Math.min(l.quantity + 1, variant.stock) } : l,
      );
    });
  }

  protected remove(variantId: string): void {
    this.draft.update((lines) => lines.filter((l) => l.id !== variantId));
  }

  protected register(customer: string): void {
    // Si el servidor rechaza la venta, las líneas siguen en pantalla para corregirlas.
    this.draft.set(this.lines());
    this.store.sell(this.lines(), customer.trim() || null, (order) =>
      this.router.navigate(['/admin/orders', order.id]),
    );
  }
}
