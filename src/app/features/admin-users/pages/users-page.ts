import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { AppRole, ROLE_LABELS, STAFF_ROLES } from '@core/constants/roles';
import { toApiError } from '@core/services/api-error';
import { Button } from '@shared/ui/button';
import { AdminUsersApi, StaffUser, TemporaryCredential } from '../data-access/admin-users.api';

@Component({
  selector: 'app-users-page',
  imports: [ReactiveFormsModule, DatePipe, Button],
  template: `
    <h1 class="mb-6 text-3xl">Usuarios</h1>

    @if (credential(); as result) {
      <div
        animate.enter="fx-in"
        animate.leave="fx-out"
        class="card mb-6 border-primary"
        role="status"
      >
        <p class="font-semibold">Contraseña temporal de {{ result.user.email }}</p>
        <p class="my-2 font-mono text-xl break-all" translate="no">
          {{ result.temporaryPassword }}
        </p>
        <p class="mb-3 text-sm text-text-muted">Cópiala ahora: no se volverá a mostrar.</p>
        <app-button variant="outline" (pressed)="credential.set(null)">Ya la copié</app-button>
      </div>
    }

    <form class="card mb-8 grid gap-4 sm:grid-cols-2" [formGroup]="form" (ngSubmit)="create()">
      <label class="field">
        Correo
        <input
          class="input"
          type="email"
          name="email"
          autocomplete="off"
          spellcheck="false"
          formControlName="email"
        />
      </label>
      <label class="field">
        Nombre
        <input
          class="input"
          type="text"
          name="fullName"
          maxlength="120"
          autocomplete="off"
          formControlName="fullName"
        />
      </label>
      <fieldset class="flex flex-wrap gap-4 sm:col-span-2">
        <legend class="mb-1 text-sm font-semibold">Roles</legend>
        @for (role of roles; track role) {
          <label class="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              [value]="role"
              [checked]="newRoles().includes(role)"
              (change)="toggleNew(role)"
            />
            {{ labels[role] }}
          </label>
        }
      </fieldset>
      <div class="flex items-center gap-4 sm:col-span-2">
        <app-button type="submit" [disabled]="saving()">{{
          saving() ? 'Guardando…' : 'Crear usuario'
        }}</app-button>
        <p class="field-error" role="alert">{{ error() }}</p>
      </div>
    </form>

    @if (failed()) {
      <p role="alert">No pudimos cargar los usuarios.</p>
      <app-button (pressed)="load()">Reintentar</app-button>
    }
    <ul class="flex flex-col gap-3">
      @for (user of users(); track user.id) {
        <li class="card flex flex-col gap-3">
          <div class="min-w-0">
            <strong class="block break-words">{{ user.fullName }}</strong>
            <span class="text-sm break-all text-text-muted">{{ user.email }}</span>
            <span class="block text-sm text-text-muted">
              {{ user.isActive ? 'Activo' : 'Desactivado' }} ·
              {{
                user.lastLoginAt
                  ? 'último ingreso ' + (user.lastLoginAt | date: 'dd/MM/yy HH:mm')
                  : 'nunca ingresó'
              }}
            </span>
          </div>
          <div class="flex flex-wrap items-center gap-4">
            @for (role of roles; track role) {
              <label class="flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  [checked]="user.roles.includes(role)"
                  [disabled]="saving()"
                  (change)="toggleRole(user, role, $event)"
                />
                {{ labels[role] }}
              </label>
            }
            <app-button variant="outline" [disabled]="saving()" (pressed)="toggleActive(user)">
              {{ user.isActive ? 'Desactivar' : 'Activar' }}
            </app-button>
            <app-button variant="outline" [disabled]="saving()" (pressed)="reset(user)"
              >Nueva contraseña</app-button
            >
          </div>
        </li>
      }
    </ul>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsersPage {
  private readonly api = inject(AdminUsersApi);

  protected readonly roles = STAFF_ROLES;
  protected readonly labels = ROLE_LABELS;
  protected readonly users = signal<StaffUser[]>([]);
  protected readonly failed = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  /** Solo en memoria y solo hasta que se descarte o se salga de la pantalla. */
  protected readonly credential = signal<TemporaryCredential | null>(null);
  protected readonly newRoles = signal<AppRole[]>([]);
  protected readonly form = inject(NonNullableFormBuilder).group({ email: [''], fullName: [''] });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.failed.set(false);
    this.api.list().subscribe({
      next: (users) => this.users.set(users),
      error: () => this.failed.set(true),
    });
  }

  protected toggleNew(role: AppRole): void {
    this.newRoles.update((roles) =>
      roles.includes(role) ? roles.filter((r) => r !== role) : [...roles, role],
    );
  }

  protected create(): void {
    const { email, fullName } = this.form.getRawValue();
    const problem = !email.includes('@')
      ? 'Escribe un correo válido.'
      : fullName.trim().length < 2
        ? 'Escribe el nombre.'
        : this.newRoles().length === 0
          ? 'Elige al menos un rol.'
          : '';
    this.error.set(problem);
    if (problem) return;

    this.run(
      this.api.create({ email: email.trim(), fullName: fullName.trim(), roles: this.newRoles() }),
      (credential) => {
        this.credential.set(credential);
        this.form.reset();
        this.newRoles.set([]);
      },
    );
  }

  protected toggleRole(user: StaffUser, role: AppRole, event: Event): void {
    const checkbox = event.target as HTMLInputElement;
    const roles = checkbox.checked ? [...user.roles, role] : user.roles.filter((r) => r !== role);
    // La casilla vuelve a su valor hasta que el servidor confirme.
    checkbox.checked = user.roles.includes(role);
    this.run(this.api.update(user.id, { fullName: user.fullName, roles, isActive: user.isActive }));
  }

  protected toggleActive(user: StaffUser): void {
    if (
      user.isActive &&
      !confirm(`¿Desactivar a ${user.fullName}? Perderá el acceso de inmediato.`)
    )
      return;
    this.run(
      this.api.update(user.id, {
        fullName: user.fullName,
        roles: user.roles,
        isActive: !user.isActive,
      }),
    );
  }

  protected reset(user: StaffUser): void {
    if (
      !confirm(
        `¿Generar una contraseña temporal para ${user.fullName}? La actual dejará de servir.`,
      )
    )
      return;
    this.run(this.api.resetPassword(user.id), (credential) => this.credential.set(credential));
  }

  private run<T>(request: Observable<T>, done?: (value: T) => void): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    request.subscribe({
      next: (value) => {
        this.saving.set(false);
        done?.(value);
        this.load();
      },
      error: (failure: unknown) => {
        this.saving.set(false);
        this.error.set(toApiError(failure).message);
      },
    });
  }
}
