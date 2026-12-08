import { computed, inject, Injectable, signal } from '@angular/core';
import { CatalogApi } from './catalog.api';
import { Product } from './catalog.models';

@Injectable({ providedIn: 'root' })
export class CatalogStore {
  private readonly api = inject(CatalogApi);

  private readonly productsState = signal<Product[]>([]);
  private readonly loadingState = signal(false);
  private readonly failedState = signal(false);

  readonly products = this.productsState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly failed = this.failedState.asReadonly();
  readonly isEmpty = computed(
    () => !this.loadingState() && !this.failedState() && this.productsState().length === 0,
  );

  load(): void {
    this.loadingState.set(true);
    this.failedState.set(false);
    this.api.getProducts().subscribe({
      next: (products) => {
        this.productsState.set(products);
        this.loadingState.set(false);
      },
      error: () => {
        this.failedState.set(true);
        this.loadingState.set(false);
      },
    });
  }
}
