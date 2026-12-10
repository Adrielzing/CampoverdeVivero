import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { Amount } from '@shared/ui/amount';
import { PlantPlaceholder } from '@shared/ui/plant-placeholder';
import { TrashIcon } from '@shared/ui/trash-icon';
import { CartStore } from '../../cart/cart.store';

/** Lo que se va pidiendo, a la derecha mientras se recorre la tienda. */
@Component({
  selector: 'app-cart-bar',
  imports: [RouterLink, PlantPlaceholder, TrashIcon, Amount],
  host: { class: 'contents print:hidden' },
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

  /** En pantalla ancha el panel acompaña abierto; en el celular taparía la tienda. */
  protected readonly open = signal(window.matchMedia?.('(min-width: 1024px)').matches ?? false);
  protected readonly visible = computed(
    () => this.cart.count() > 0 && !this.url().startsWith('/cart'),
  );
}
