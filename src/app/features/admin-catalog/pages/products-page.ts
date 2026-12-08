import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Button } from '@shared/ui/button';
import { PAGE_SIZE } from '../data-access/admin-catalog.api';
import { AdminCatalogStore } from '../data-access/admin-catalog.store';

@Component({
  selector: 'app-products-page',
  imports: [RouterLink, CurrencyPipe, Button],
  template: `
    <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-3xl">Plantas</h1>
      <a
        routerLink="new"
        class="rounded-pill bg-primary px-6 py-2.5 text-sm font-semibold text-text-inverse"
        >Nueva planta</a
      >
    </div>

    <form
      class="mb-4 flex flex-wrap items-end gap-3"
      (submit)="$event.preventDefault(); apply(search.value, category.value)"
    >
      <label class="field grow">
        Buscar
        <input
          #search
          class="input"
          type="search"
          name="q"
          autocomplete="off"
          placeholder="Monstera…"
          [value]="q() ?? ''"
        />
      </label>
      <label class="field">
        Categoría
        <select
          #category
          class="input"
          name="category"
          (change)="apply(search.value, category.value)"
        >
          <option value="" [selected]="!categoryId()">Todas</option>
          @for (item of store.categories(); track item.id) {
            <option [value]="item.id" [selected]="item.id === categoryId()">{{ item.name }}</option>
          }
        </select>
      </label>
      <app-button type="submit" variant="outline">Buscar</app-button>
    </form>

    @if (store.failed()) {
      <p role="alert">No pudimos cargar las plantas.</p>
      <app-button (pressed)="load()">Reintentar</app-button>
    } @else if (store.loading()) {
      <p aria-live="polite">Cargando…</p>
    } @else {
      <ul class="flex flex-col gap-2">
        @for (product of store.products()?.items; track product.id) {
          <li>
            <a
              class="card flex items-center gap-4 hover:border-primary"
              [routerLink]="[product.id]"
            >
              @if (product.imageUrl) {
                <img
                  class="size-16 rounded-base object-cover"
                  width="64"
                  height="64"
                  loading="lazy"
                  alt=""
                  [src]="store.mediaUrl(product.imageUrl)"
                />
              } @else {
                <span class="size-16 shrink-0 rounded-base bg-surface" aria-hidden="true"></span>
              }
              <span class="min-w-0 grow">
                <strong class="block truncate">{{ product.name }}</strong>
                <span class="text-sm text-text-muted"
                  >{{ product.categoryName }} ·
                  {{ product.isActive ? 'Publicada' : 'Oculta' }}</span
                >
              </span>
              <span class="shrink-0 text-right text-sm whitespace-nowrap tabular-nums">
                @if (product.minPrice !== null) {
                  <span class="block">desde {{ product.minPrice | currency: 'USD' }}</span>
                }
                <span [class.text-error]="product.totalStock === 0"
                  >{{ product.totalStock }} en stock</span
                >
              </span>
            </a>
          </li>
        } @empty {
          <li class="text-text-muted">No hay plantas que coincidan.</li>
        }
      </ul>
      @if (pages() > 1) {
        <nav class="mt-4 flex items-center justify-center gap-3" aria-label="Paginación">
          <app-button variant="outline" [disabled]="current() <= 1" (pressed)="go(current() - 1)"
            >Anterior</app-button
          >
          <span class="tabular-nums">{{ current() }} de {{ pages() }}</span>
          <app-button
            variant="outline"
            [disabled]="current() >= pages()"
            (pressed)="go(current() + 1)"
            >Siguiente</app-button
          >
        </nav>
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsPage {
  protected readonly store = inject(AdminCatalogStore);
  private readonly router = inject(Router);

  // Vienen de la URL: la búsqueda se puede compartir y sobrevive al botón «atrás».
  readonly q = input<string>();
  readonly categoryId = input<string>();
  readonly page = input<string>();

  protected readonly current = computed(() => Math.max(1, Number(this.page()) || 1));
  protected readonly pages = computed(() =>
    Math.ceil((this.store.products()?.totalCount ?? 0) / PAGE_SIZE),
  );

  constructor() {
    this.store.loadCategories();
    effect(() => {
      this.q();
      this.categoryId();
      this.page();
      untracked(() => this.load());
    });
  }

  protected load(): void {
    this.store.loadProducts({
      search: this.q() ?? '',
      categoryId: this.categoryId() ?? '',
      page: this.current(),
    });
  }

  protected apply(q: string, categoryId: string): void {
    this.router.navigate(['/admin/products'], {
      queryParams: { q: q.trim() || null, categoryId: categoryId || null },
    });
  }

  protected go(page: number): void {
    this.router.navigate(['/admin/products'], {
      queryParams: { page },
      queryParamsHandling: 'merge',
    });
  }
}
