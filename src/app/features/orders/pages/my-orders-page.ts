import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartStore } from '@core/cart/cart.store';
import { MyOrdersStore, SavedOrder } from '@core/orders/my-orders.store';
import { StoreInfoService } from '@core/store/store-info.service';
import { PlantPlaceholder } from '@shared/ui/plant-placeholder';

@Component({
  selector: 'app-my-orders-page',
  imports: [RouterLink, CurrencyPipe, DatePipe, PlantPlaceholder],
  template: `
    <div class="page max-w-3xl">
      <h1 class="mb-1 text-3xl text-balance">Mis pedidos</h1>
      <p class="mb-6 text-text-muted">Los pedidos enviados desde este navegador.</p>
      <ul class="flex flex-col gap-4">
        @for (order of store.orders(); track order.code) {
          <li animate.enter="fx-in" class="card overflow-hidden p-0">
            <div class="flex items-start justify-between gap-4 p-5">
              <div class="min-w-0">
                <h2 class="text-xl break-words" translate="no">{{ order.code }}</h2>
                <time class="text-sm text-text-muted" [attr.datetime]="order.createdAt">{{
                  order.createdAt | date: 'dd/MM/yy HH:mm'
                }}</time>
              </div>
              <p class="shrink-0 text-right">
                <span class="block text-xs font-semibold text-text-muted">Total</span>
                <strong class="text-2xl tabular-nums">{{ order.total | currency }}</strong>
              </p>
            </div>

            @if (order.lines?.length) {
              <ul class="flex flex-col gap-3 border-t border-border px-5 py-4">
                @for (line of order.lines; track line.variantId) {
                  <li class="flex items-center gap-3 text-sm">
                    <div class="size-12 shrink-0 overflow-hidden rounded-base">
                      @if (line.imageUrl) {
                        <img
                          class="size-full object-cover"
                          width="48"
                          height="48"
                          loading="lazy"
                          alt=""
                          [src]="line.imageUrl"
                        />
                      } @else {
                        <app-plant-placeholder />
                      }
                    </div>
                    <span class="min-w-0 grow break-words">
                      <strong class="block">{{ line.productName }}</strong>
                      <span class="text-text-muted">{{ line.variantLabel }}</span>
                    </span>
                    <span class="shrink-0 font-semibold tabular-nums">× {{ line.quantity }}</span>
                  </li>
                }
              </ul>
            }

            <div
              class="flex flex-wrap items-center gap-2 border-t border-border bg-surface/40 px-5 py-3"
            >
              <a
                class="flex min-h-11 items-center rounded-pill bg-primary px-6 text-sm font-bold text-text-inverse transition-colors hover:bg-primary-hover"
                [routerLink]="['/pedido', order.trackingKey]"
                >Ver estado</a
              >
              @if (order.lines?.length) {
                <button type="button" class="chip min-h-11" (click)="orderAgain(order)">
                  Pedir de nuevo
                </button>
              }
              @if (order.message && info.info()?.whatsAppNumber) {
                <a
                  class="flex min-h-11 items-center px-2 text-sm font-semibold text-primary underline-offset-4 hover:underline sm:ml-auto"
                  target="_blank"
                  rel="noopener"
                  [href]="whatsApp(order.message)"
                  (click)="info.track('WhatsAppClick')"
                  >Reenviar por WhatsApp</a
                >
              }
            </div>
          </li>
        } @empty {
          <li animate.enter="fx-in" class="card flex flex-col items-center gap-3 py-12 text-center">
            <div class="size-24 overflow-hidden rounded-pill">
              <app-plant-placeholder />
            </div>
            <p class="text-text-muted">Todavía no tienes pedidos.</p>
            <a
              class="flex min-h-11 items-center rounded-pill bg-primary px-7 text-sm font-bold text-text-inverse hover:bg-primary-hover"
              routerLink="/catalog"
              >Ver plantas</a
            >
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
