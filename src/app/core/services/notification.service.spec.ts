import { TestBed } from '@angular/core/testing';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('closes success notices by itself and keeps errors', () => {
    const service = TestBed.inject(NotificationService);
    service.showSuccess('Guardado.');
    service.showError('Falló.');

    vi.advanceTimersByTime(4000);

    expect(service.notifications().map((n) => n.message)).toEqual(['Falló.']);
  });

  it('does not stack the same message', () => {
    const service = TestBed.inject(NotificationService);

    service.showSuccess('Guardado.');
    service.showSuccess('Guardado.');

    expect(service.notifications()).toHaveLength(1);
  });
});
