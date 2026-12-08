import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { homeFor } from '@core/constants/roles';
import { toApiError } from '@core/services/api-error';
import { AuthService } from '@core/services/auth.service';
import { Button } from '@shared/ui/button';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, Button],
  template: `
    <section class="mx-auto max-w-sm px-6 py-10">
      <h1 class="mb-6 text-3xl">Ingreso del personal</h1>
      <form class="card flex flex-col gap-4" [formGroup]="form" (ngSubmit)="submit()">
        <label class="field">
          Correo
          <input
            class="input"
            type="email"
            name="email"
            autocomplete="username"
            spellcheck="false"
            formControlName="email"
          />
        </label>
        <label class="field">
          Contraseña
          <input
            class="input"
            type="password"
            name="password"
            autocomplete="current-password"
            formControlName="password"
          />
        </label>
        <p class="field-error" role="alert">{{ error() }}</p>
        <app-button type="submit" [disabled]="sending()">
          {{ sending() ? 'Ingresando…' : 'Ingresar' }}
        </app-button>
      </form>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly returnUrl = input<string>();

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  protected readonly sending = signal(false);
  protected readonly error = signal('');

  protected submit(): void {
    if (this.sending()) return;
    if (this.form.invalid) {
      this.error.set('Escribe tu correo y tu contraseña.');
      return;
    }

    this.sending.set(true);
    this.error.set('');
    const { email, password } = this.form.getRawValue();
    this.auth.login(email.trim(), password).subscribe({
      next: () => this.enter(),
      error: (failure: unknown) => {
        this.sending.set(false);
        this.error.set(toApiError(failure).message);
      },
    });
  }

  private enter(): void {
    const user = this.auth.user()!;
    if (user.mustChangePassword) {
      this.router.navigate(['/change-password']);
      return;
    }
    // Solo rutas internas.
    const target = this.returnUrl();
    this.router.navigateByUrl(
      target?.startsWith('/') && !target.startsWith('//') ? target : homeFor(user.roles),
    );
  }
}
