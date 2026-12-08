import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { CartStore } from '@core/cart/cart.store';
import { StoreInfoService } from '@core/store/store-info.service';
import { Button } from '@shared/ui/button';
import { PlantPlaceholder } from '@shared/ui/plant-placeholder';
import { Level, Variant } from '../data-access/catalog.models';
import { CatalogStore } from '../data-access/catalog.store';

const LEVELS: Record<Level, string> = { Low: 'baja', Medium: 'media', High: 'alta' };
const WATERING: Record<Level, string> = { Low: 'poco', Medium: 'medio', High: 'frecuente' };

@Component({
  selector: 'app-product-page',
  imports: [RouterLink, CurrencyPipe, Button, PlantPlaceholder],
  templateUrl: './product-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductPage {
  protected readonly store = inject(CatalogStore);
  private readonly cart = inject(CartStore);
  private readonly events = inject(StoreInfoService);
  private readonly title = inject(Title);

  readonly slug = input.required<string>();

  protected readonly levels = LEVELS;
  protected readonly watering = WATERING;
  private readonly chosenId = signal<string | null>(null);
  private readonly wanted = signal(1);
  protected readonly photo = signal(0);
  protected readonly message = signal('');

  /** El elegido; si no, el primero con existencias. */
  protected readonly variant = computed<Variant | null>(() => {
    const variants = this.store.product()?.variants ?? [];
    return (
      variants.find((v) => v.id === this.chosenId()) ??
      variants.find((v) => v.stock > 0) ??
      variants[0] ??
      null
    );
  });
  private readonly inCart = computed(
    () => this.cart.lines().find((l) => l.variantId === this.variant()?.id)?.quantity ?? 0,
  );
  /** Lo que todavía se puede agregar sin pasar del stock. */
  protected readonly available = computed(() =>
    Math.max(0, Math.min(this.variant()?.stock ?? 0, 100) - this.inCart()),
  );
  protected readonly quantity = computed(() =>
    Math.min(this.wanted(), Math.max(1, this.available())),
  );

  constructor() {
    effect(() => {
      const slug = this.slug();
      untracked(() => {
        this.chosenId.set(null);
        this.wanted.set(1);
        this.photo.set(0);
        this.message.set('');
        this.store.loadProduct(slug);
      });
    });
    effect(() => {
      const product = this.store.product();
      if (!product || product.slug !== untracked(this.slug)) return;
      this.title.setTitle(`${product.name} | Campoverde`);
      untracked(() => this.events.track('ProductView', product.slug));
    });
  }

  protected choose(variant: Variant): void {
    this.chosenId.set(variant.id);
    this.wanted.set(1);
    this.message.set('');
  }

  protected step(delta: number): void {
    this.wanted.set(Math.max(1, Math.min(this.quantity() + delta, this.available())));
  }

  protected reload(): void {
    this.store.loadProduct(this.slug());
  }

  protected add(): void {
    const product = this.store.product();
    const variant = this.variant();
    if (!product || !variant) return;

    const added = this.cart.add(
      {
        variantId: variant.id,
        productSlug: product.slug,
        productName: product.name,
        variantLabel: variant.label,
        price: variant.price,
        stock: variant.stock,
        imageUrl: product.images[0]?.url ?? null,
      },
      this.quantity(),
    );
    if (added > 0) this.events.track('AddToCart', product.slug);
    this.message.set(
      added > 0 ? 'Agregada al carrito.' : 'Tu carrito ya no admite más de esta planta.',
    );
    this.wanted.set(1);
  }
}
