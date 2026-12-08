import { CurrencyPipe, DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { NotificationService } from '@core/services/notification.service';
import { Button } from '@shared/ui/button';
import { DELIVERY_LABELS, ORDER_STATUS_LABELS, OrderStatus } from '@shared/utils/order-labels';
import { OrderAction } from '../data-access/admin-orders.models';
import { AdminOrdersStore } from '../data-access/admin-orders.store';

/** El siguiente paso de cada estado; el servidor vuelve a comprobarlo. */
const NEXT: Partial<Record<OrderStatus, { action: OrderAction; label: string }>> = {
  New: { action: 'confirm', label: 'Confirmar' },
  Confirmed: { action: 'pay', label: 'Marcar pagado' },
  Paid: { action: 'deliver', label: 'Marcar entregado' },
};

@Component({
  selector: 'app-order-page',
  imports: [RouterLink, CurrencyPipe, DatePipe, Button],
  templateUrl: './order-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderPage {
  protected readonly store = inject(AdminOrdersStore);
  private readonly notifications = inject(NotificationService);

  readonly id = input.required<string>();

  protected readonly labels = ORDER_STATUS_LABELS;
  protected readonly delivery = DELIVERY_LABELS;
  protected readonly order = computed(() =>
    this.store.order()?.id === this.id() ? this.store.order() : null,
  );
  protected readonly next = computed(() => NEXT[this.order()?.status ?? 'Cancelled']);
  protected readonly open = computed(() => !!this.next());

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.store.loadOrder(id));
    });
  }

  protected act(action: OrderAction): void {
    if (action === 'cancel' && !this.confirmCancel()) return;
    this.store.act(this.id(), action);
  }

  protected save(phone: string, shipping: string): void {
    const cost = shipping.trim() === '' ? null : Number(shipping.replace(',', '.'));
    if (cost !== null && !Number.isFinite(cost)) {
      this.store.error.set('El costo de envío debe ser un número.');
      return;
    }
    this.store.update(this.id(), phone.trim() || null, cost);
  }

  protected copyLink(): void {
    const link = new URL(`/pedido/${this.order()!.trackingKey}`, document.baseURI).href;
    navigator.clipboard.writeText(link).then(
      () => this.notifications.showSuccess('Enlace copiado.'),
      () => this.store.error.set(`Copia el enlace: ${link}`),
    );
  }

  private confirmCancel(): boolean {
    // Cancelar no tiene vuelta atrás. Un pedido nuevo todavía no movió stock.
    return window.confirm(
      this.order()?.status === 'New'
        ? '¿Cancelar el pedido? No se puede reabrir.'
        : '¿Cancelar el pedido y devolver el stock? No se puede reabrir.',
    );
  }
}
