import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NotificationService } from '@core/services/notification.service';
import { ToastItem, ToastStack } from '@shared/ui/toast';

/** Muestra en pantalla los avisos del NotificationService. Se monta una sola vez en la raíz. */
@Component({
  selector: 'app-notification-host',
  imports: [ToastStack],
  template: `<app-toast-stack [items]="items()" (dismissed)="notifications.dismiss($event)" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationHost {
  protected readonly notifications = inject(NotificationService);

  protected readonly items = computed<ToastItem[]>(() =>
    this.notifications.notifications().map((n) => ({ id: n.id, tone: n.type, message: n.message })),
  );
}
