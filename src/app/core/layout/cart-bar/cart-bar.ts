import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { CartStore } from '../../cart/cart.store';

/** Lo que se va pidiendo, siempre a la vista mientras se recorre la tienda. */
@Component({
  selector: 'app-cart-bar',
  imports: [CurrencyPipe, RouterLink],
  host: { class: 'sticky bottom-0 z-20 block print:hidden' },
  templateUrl: './cart-bar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartBar {
  protected readonly cart = inject(CartStore);
  private readonly router = inject(Router);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly open = signal(false);
  protected readonly visible = computed(
    () => this.cart.count() > 0 && !this.url().startsWith('/cart'),
  );
}
