import { Component, inject, OnInit } from '@angular/core';
import { NotificationService } from '@core/services/notification.service';
import { Product } from '../data-access/catalog.models';
import { CatalogStore } from '../data-access/catalog.store';
import { ProductCard } from '../ui/product-card/product-card';

@Component({
  selector: 'app-catalog-page',
  imports: [ProductCard],
  templateUrl: './catalog-page.html',
})
export class CatalogPage implements OnInit {
  protected readonly store = inject(CatalogStore);
  private readonly notifications = inject(NotificationService);

  ngOnInit(): void {
    this.store.load();
  }

  onSelected(product: Product): void {
    this.notifications.show(`${product.name}: ${product.stock} disponibles.`);
  }
}
