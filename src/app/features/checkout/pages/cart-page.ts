import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CartStore } from '@core/cart/cart.store';
import { StoreInfoService } from '@core/store/store-info.service';
import { Button } from '@shared/ui/button';
import { Amount } from '@shared/ui/amount';
import { PlantPlaceholder } from '@shared/ui/plant-placeholder';
import { TrashIcon } from '@shared/ui/trash-icon';
import { DeliveryMethod } from '@shared/utils/order-labels';
import { CheckoutStore, GeoPoint } from '../data-access/checkout.store';
import { LocationPicker } from '../ui/location-picker';

@Component({
  selector: 'app-cart-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    Button,
    PlantPlaceholder,
    TrashIcon,
    Amount,
    LocationPicker,
  ],
  templateUrl: './cart-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPage {
  protected readonly cart = inject(CartStore);
  protected readonly checkout = inject(CheckoutStore);
  private readonly events = inject(StoreInfoService);

  protected readonly form = inject(NonNullableFormBuilder).group({
    customerName: [''],
    delivery: ['Delivery' as DeliveryMethod],
    sector: [''],
  });
  protected readonly invalid = signal<{ field: 'customerName' | 'sector'; message: string } | null>(
    null,
  );
  protected readonly location = signal<GeoPoint | null>(null);
  /** Cambios detectados al abrir el carrito. */
  protected readonly notices = signal<string[]>([]);

  constructor() {
    this.checkout.reset();
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.invalid.set(null));
    this.cart.revalidate().subscribe((notices) => this.notices.set(notices));
  }

  protected send(): void {
    const data = this.form.getRawValue();
    const problem =
      data.customerName.trim().length < 2
        ? ({ field: 'customerName', message: 'Escribe tu nombre.' } as const)
        : data.delivery === 'Delivery' && !data.sector.trim()
          ? ({ field: 'sector', message: 'Escribe tu barrio o ciudadela.' } as const)
          : null;
    this.invalid.set(problem);
    if (problem) {
      document.querySelector<HTMLInputElement>(`[formControlName="${problem.field}"]`)?.focus();
      return;
    }
    this.notices.set([]);
    this.checkout.send({ ...data, location: this.location() });
  }

  protected openedWhatsApp(): void {
    this.events.track('WhatsAppClick');
  }
}
