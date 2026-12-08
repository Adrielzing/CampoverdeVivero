import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { CatalogApi } from './catalog.api';
import { Category, Product, ProductFilter, ProductSummary } from './catalog.models';

@Injectable({ providedIn: 'root' })
export class CatalogStore {
  private readonly api = inject(CatalogApi);

  readonly categories = signal<Category[]>([]);
  readonly products = signal<ProductSummary[]>([]);
  readonly total = signal(0);
  readonly product = signal<Product | null>(null);
  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly missing = signal(false);

  /** Solo cuenta la última petición: una respuesta lenta no pisa a una más nueva. */
  private request = 0;

  loadCategories(): void {
    this.api.categories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => undefined,
    });
  }

  loadProducts(filter: ProductFilter): void {
    const current = this.start();
    this.api.products(filter).subscribe({
      next: (page) => {
        if (current !== this.request) return;
        this.products.set(page.items);
        this.total.set(page.totalCount);
        this.loading.set(false);
      },
      error: () => {
        if (current !== this.request) return;
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  loadProduct(slug: string): void {
    const current = this.start();
    this.product.set(null);
    this.api.product(slug).subscribe({
      next: (product) => {
        if (current !== this.request) return;
        this.product.set(product);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        if (current !== this.request) return;
        if (error.status === 404) this.missing.set(true);
        else this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  private start(): number {
    this.loading.set(true);
    this.failed.set(false);
    this.missing.set(false);
    return ++this.request;
  }
}
