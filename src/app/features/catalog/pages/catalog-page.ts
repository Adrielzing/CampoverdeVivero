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
import { PAGE_SIZE } from '../data-access/catalog.api';
import { CatalogStore } from '../data-access/catalog.store';
import { ProductCard } from '../ui/product-card/product-card';

@Component({
  selector: 'app-catalog-page',
  imports: [RouterLink, Button, ProductCard],
  templateUrl: './catalog-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogPage {
  protected readonly store = inject(CatalogStore);
  private readonly router = inject(Router);

  // Vienen de la URL: se pueden compartir y funciona el botón «atrás».
  readonly q = input<string>();
  readonly category = input<string>();
  readonly page = input<string>();

  protected readonly filtering = computed(() => !!(this.q() || this.category() || this.page()));
  protected readonly current = computed(() => Math.max(1, Number(this.page()) || 1));
  protected readonly pages = computed(() => Math.ceil(this.store.total() / PAGE_SIZE));

  constructor() {
    this.store.loadCategories();
    effect(() => {
      this.q();
      this.category();
      this.page();
      untracked(() => this.load());
    });
  }

  protected load(): void {
    this.store.loadProducts({
      search: this.q() ?? '',
      category: this.category() ?? '',
      page: this.current(),
    });
  }

  protected go(page: number): void {
    this.router.navigate(['/catalog'], { queryParams: { page }, queryParamsHandling: 'merge' });
  }
}
