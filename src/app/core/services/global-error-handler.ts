import { ErrorHandler, Injectable, NgZone, inject } from '@angular/core';
import { NotificationService } from './notification.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly notificationService = inject(NotificationService);
  private readonly zone = inject(NgZone);

  handleError(error: unknown): void {
    console.error('Unhandled Exception:', error);

    const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred.';

    this.zone.run(() => {
      this.notificationService.showError(errorMessage);
    });
  }
}
