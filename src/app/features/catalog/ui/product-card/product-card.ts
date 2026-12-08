import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Button } from '@shared/ui/button';
import { Product } from '../../data-access/catalog.models';

@Component({
  selector: 'app-product-card',
  imports: [CurrencyPipe, Button],
  templateUrl: './product-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCard {
  readonly product = input.required<Product>();
  readonly selected = output<Product>();
}
