import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { homeFor } from '@core/constants/roles';
import { toApiError } from '@core/services/api-error';
import { AuthService } from '@core/services/auth.service';
import { Button } from '@shared/ui/button';

@Component({
  selector: 'app-change-password-page',
  imports: [ReactiveFormsModule, Button],
  template: `
    <section class="mx-auto max-w-sm px-6 py-10">
      <h1 class="mb-2 text-3xl">Cambiar contraseña</h1>
      @if (forced()) {
        <p class="mb-6 text-text-muted">Reemplaza tu contraseña temporal para continuar.</p>
      }
      <form class="card flex flex-col gap-4" [formGroup]="form" (ngSubmit)="submit()">
        @if (!forced()) {
          <label class="field">
            Contraseña actual
            <input
              class="input"
              type="password"
              name="current"
              autocomplete="current-password"
              formControlName="current"
            />
          </label>
        }
        <label class="field">
          Contraseña nueva (8 o más caracteres)
          <input
            class="input"
            type="password"
            name="next"
            autocomplete="new-password"
            formControlName="next"
          />
        </label>
        <label class="field">
          Repite la contraseña nueva
          <input
            class="input"
            type="password"
            name="repeat"
            autocomplete="new-password"
            formControlName="repeat"
          />
        </label>
        <p class="field-error" role="alert">{{ error() }}</p>
        <app-button type="submit" [disabled]="sending()">
          {{ sending() ? 'Guardando…' : 'Guardar contraseña' }}
        </app-button>
      </form>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangePasswordPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly forced = computed(() => !!this.auth.user()?.mustChangePassword);
  protected readonly form = inject(NonNullableFormBuilder).group({
    current: [''],
    next: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]],
    repeat: [''],
  });
  protected readonly sending = signal(false);
  protected readonly error = signal('');

  protected submit(): void {
    if (this.sending()) return;
    const { current, next, repeat } = this.form.getRawValue();
    if (this.form.invalid) {
      this.error.set('La contraseña nueva debe tener entre 8 y 128 caracteres.');
      return;
    }
    if (next !== repeat) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }

    this.sending.set(true);
    this.error.set('');
    this.auth.changePassword(this.forced() ? null : current, next).subscribe({
      next: () => this.router.navigateByUrl(homeFor(this.auth.user()!.roles)),
      error: (failure: unknown) => {
        this.sending.set(false);
        this.error.set(toApiError(failure).message);
      },
    });
  }
}
