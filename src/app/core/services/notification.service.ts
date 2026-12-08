import { Injectable, signal } from '@angular/core';

/** Coincide con el máximo visible de la pila de avisos (app-toast-stack). */
const MAX_NOTIFICATIONS = 3;
/** Los avisos que no son de error se cierran solos para no tapar los controles. */
const AUTO_DISMISS_MS = 4000;

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface AppNotification {
  id: string;
  type: NotificationType;
  message: string;
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly notificationsState = signal<AppNotification[]>([]);

  readonly notifications = this.notificationsState.asReadonly();

  show(message: string, type: NotificationType = 'info'): void {
    const id = crypto.randomUUID();
    const notification: AppNotification = { id, type, message };
    // Solo se muestran los últimos avisos; los más viejos se descartan.
    this.notificationsState.update((items) =>
      [...items.filter((item) => item.message !== message), notification].slice(-MAX_NOTIFICATIONS),
    );
    if (type !== 'error') setTimeout(() => this.dismiss(id), AUTO_DISMISS_MS);
  }

  showError(message: string): void {
    this.show(message, 'error');
  }

  showSuccess(message: string): void {
    this.show(message, 'success');
  }

  showWarning(message: string): void {
    this.show(message, 'warning');
  }

  dismiss(id: string): void {
    this.notificationsState.update((items) => items.filter((item) => item.id !== id));
  }

  clear(): void {
    this.notificationsState.set([]);
  }
}
