import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlantPlaceholder } from '@shared/ui/plant-placeholder';
import { ProductSummary } from '../../data-access/catalog.models';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, CurrencyPipe, PlantPlaceholder],
  host: { class: 'block h-full' },
  template: `
    <a
      class="card block h-full overflow-hidden p-0 transition-colors hover:border-primary"
      [class.opacity-60]="!product().inStock"
      [routerLink]="['/catalog', product().slug]"
    >
      <span class="relative block aspect-square">
        @if (product().imageUrl; as url) {
          <img
            class="size-full object-cover"
            width="400"
            height="400"
            loading="lazy"
            alt=""
            [src]="url"
          />
        } @else {
          <app-plant-placeholder />
        }
        @if (!product().inStock || product().lowStock) {
          <span
            class="absolute top-2 left-2 rounded-pill bg-logo-sun px-3 py-1 text-xs font-bold text-text"
          >
            {{ product().inStock ? 'Quedan pocas' : 'Agotado' }}
          </span>
        }
      </span>
      <span class="block p-4">
        <span class="text-xs font-bold text-accent-hover">{{ product().categoryName }}</span>
        <h2 class="text-lg break-words">{{ product().name }}</h2>
        <span class="tabular-nums"
          >desde <strong>{{ product().minPrice | currency }}</strong></span
        >
      </span>
    </a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCard {
  readonly product = input.required<ProductSummary>();
}
