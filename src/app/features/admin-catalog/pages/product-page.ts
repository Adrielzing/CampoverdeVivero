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
import { SaveProduct } from '../data-access/admin-catalog.models';
import { AdminCatalogStore } from '../data-access/admin-catalog.store';
import { ImageManager } from '../ui/image-manager';
import { ProductForm } from '../ui/product-form';
import { StockPanel } from '../ui/stock-panel';
import { VariantForm } from '../ui/variant-form';

@Component({
  selector: 'app-product-page',
  imports: [RouterLink, Button, ProductForm, VariantForm, StockPanel, ImageManager],
  template: `
    <a routerLink="/admin/products" class="text-sm font-semibold text-text-muted hover:text-primary"
      >← Plantas</a
    >
    <h1 class="mt-2 mb-6 text-3xl break-words">
      {{ id() ? (store.product()?.name ?? '') : 'Nueva planta' }}
    </h1>

    @if (store.failed()) {
      <p role="alert">No pudimos cargar la planta.</p>
      <app-button (pressed)="open()">Reintentar</app-button>
    } @else if (store.loading()) {
      <p aria-live="polite">Cargando…</p>
    } @else {
      @if (store.product(); as product) {
        <div class="mb-4 flex flex-wrap items-center gap-3">
          <span class="font-semibold">{{
            product.isActive ? 'Publicada en la tienda' : 'Oculta'
          }}</span>
          <app-button
            variant="outline"
            [disabled]="store.saving()"
            (pressed)="store.setActive(product.id, !product.isActive)"
          >
            {{ product.isActive ? 'Ocultar' : 'Publicar' }}
          </app-button>
          <p class="field-error" role="alert">{{ store.errorFor('active')?.message }}</p>
        </div>
      }

      <app-product-form
        [product]="store.product()"
        [categories]="store.categories()"
        [saving]="store.saving()"
        [error]="store.errorFor('product')"
        (saved)="save($event)"
      />

      @if (store.product(); as product) {
        <h2 class="mt-10 mb-4 text-2xl">Tamaños y stock</h2>
        <ul class="flex flex-col gap-4">
          @for (variant of product.variants; track variant.id) {
            <li class="card flex flex-col gap-3">
              <p class="font-semibold tabular-nums">
                {{ variant.label }}: {{ variant.stock }} en stock
              </p>
              <app-variant-form
                [variant]="variant"
                [saving]="store.saving()"
                [error]="store.errorFor('variant:' + variant.id)"
                (saved)="store.updateVariant(product.id, variant.id, $event)"
              />
              <app-stock-panel
                [variant]="variant"
                [saving]="store.saving()"
                [savedCount]="store.savedCount('stock:' + variant.id)"
                [error]="store.errorFor('stock:' + variant.id)"
                [history]="history()?.variantId === variant.id ? history()!.items : null"
                (moved)="store.moveStock(variant.id, $event)"
                (historyRequested)="store.loadHistory(variant.id)"
              />
            </li>
          }
          <li class="card">
            <app-variant-form
              [saving]="store.saving()"
              [savedCount]="store.savedCount('variant:new')"
              [error]="store.errorFor('variant:new')"
              (saved)="store.addVariant(product.id, $event)"
            />
          </li>
        </ul>

        <h2 class="mt-10 mb-4 text-2xl">Fotos</h2>
        <app-image-manager
          class="card block"
          [images]="images()"
          [saving]="store.saving()"
          [savedCount]="store.savedCount('images')"
          [error]="store.errorFor('images')"
          (uploaded)="store.uploadImage(product.id, $event.file, $event.alt)"
          (removed)="store.removeImage(product.id, $event)"
          (madeMain)="makeMain($event)"
        />
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductPage {
  protected readonly store = inject(AdminCatalogStore);
  private readonly router = inject(Router);

  readonly id = input<string>();

  protected readonly history = this.store.history;
  protected readonly images = computed(
    () =>
      this.store.product()?.images.map((i) => ({ ...i, url: this.store.mediaUrl(i.url) })) ?? [],
  );

  constructor() {
    this.store.loadCategories();
    effect(() => {
      this.id();
      untracked(() => this.open());
    });
  }

  protected open(): void {
    this.store.openProduct(this.id() ?? null);
  }

  protected save(body: SaveProduct): void {
    const id = this.id();
    if (id) this.store.updateProduct(id, body);
    else
      this.store.createProduct(body, (created) =>
        this.router.navigate(['/admin/products', created]),
      );
  }

  protected makeMain(imageId: string): void {
    const product = this.store.product()!;
    const others = product.images.map((i) => i.id).filter((id) => id !== imageId);
    this.store.orderImages(product.id, [imageId, ...others]);
  }
}
