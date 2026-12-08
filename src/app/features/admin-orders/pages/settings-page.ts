import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { API_BASE_URL } from '@core/config/api-config.token';
import { SKIP_ERROR_NOTIFICATION } from '@core/interceptors/error.interceptor';
import { ApiResponse } from '@core/models/api-response.model';
import { toApiError } from '@core/services/api-error';
import { NotificationService } from '@core/services/notification.service';
import { StoreInfo, StoreInfoService } from '@core/store/store-info.service';
import { Button } from '@shared/ui/button';

@Component({
  selector: 'app-settings-page',
  imports: [ReactiveFormsModule, Button],
  template: `
    <h1 class="mb-4 text-3xl">Datos de la tienda</h1>
    <form class="card flex max-w-lg flex-col gap-3" [formGroup]="form" (ngSubmit)="save()">
      <label class="field">
        WhatsApp (con código de país, solo dígitos)
        <input
          class="input"
          type="tel"
          inputmode="numeric"
          name="whatsapp"
          autocomplete="off"
          maxlength="15"
          placeholder="593991234567…"
          formControlName="whatsAppNumber"
        />
      </label>
      <label class="field">
        Dirección
        <input
          class="input"
          type="text"
          name="address"
          autocomplete="street-address"
          maxlength="200"
          formControlName="address"
        />
      </label>
      <label class="field">
        Horario
        <input
          class="input"
          type="text"
          name="hours"
          autocomplete="off"
          maxlength="200"
          formControlName="openingHours"
        />
      </label>
      <p class="field-error" role="alert">{{ error() }}</p>
      <app-button type="submit" [disabled]="saving() || !loaded()">Guardar</app-button>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPage {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly storeInfo = inject(StoreInfoService);
  private readonly notifications = inject(NotificationService);

  protected readonly form = inject(NonNullableFormBuilder).group({
    whatsAppNumber: [''],
    address: [''],
    openingHours: [''],
  });
  protected readonly loaded = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  constructor() {
    // Sin los datos actuales no se puede guardar: se borrarían.
    this.http
      .get<ApiResponse<StoreInfo>>(`${this.baseUrl}/store/settings`)
      .subscribe((response) => {
        this.form.setValue(response.data!);
        this.loaded.set(true);
      });
  }

  protected save(): void {
    if (this.saving() || !this.loaded()) return;
    this.saving.set(true);
    this.error.set('');
    this.http
      .put<ApiResponse<StoreInfo>>(`${this.baseUrl}/admin/settings`, this.form.getRawValue(), {
        context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
      })
      .subscribe({
        next: (response) => {
          this.storeInfo.info.set(response.data);
          this.saving.set(false);
          this.notifications.showSuccess('Datos guardados.');
        },
        error: (failure: HttpErrorResponse) => {
          this.error.set(toApiError(failure).message);
          this.saving.set(false);
        },
      });
  }
}
