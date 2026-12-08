import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@shared/ui/button';
import { FormError, SaveVariant, Variant } from '../data-access/admin-catalog.models';

@Component({
  selector: 'app-variant-form',
  imports: [ReactiveFormsModule, Button],
  template: `
    <form class="flex flex-wrap items-start gap-3" [formGroup]="form" (ngSubmit)="submit()">
      <label class="field grow">
        Tamaño
        <input
          class="input"
          type="text"
          name="label"
          maxlength="60"
          autocomplete="off"
          placeholder="Mediana…"
          formControlName="label"
        />
        @if (error()?.field === 'label') {
          <span class="field-error" role="alert">{{ error()!.message }}</span>
        }
      </label>
      <label class="field w-32">
        Maceta (cm)
        <input
          class="input"
          type="number"
          name="pot"
          min="1"
          max="300"
          autocomplete="off"
          formControlName="potDiameterCm"
        />
      </label>
      <label class="field w-32">
        Precio ($)
        <input
          class="input"
          type="number"
          name="price"
          min="0.01"
          step="0.01"
          inputmode="decimal"
          autocomplete="off"
          formControlName="price"
        />
      </label>
      @if (variant()) {
        <label class="flex min-h-11 items-center gap-2 self-end text-sm font-semibold">
          <input type="checkbox" name="active" formControlName="isActive" /> Activo
        </label>
      }
      <app-button class="self-end" variant="outline" type="submit" [disabled]="saving()">
        {{ variant() ? 'Guardar tamaño' : 'Agregar tamaño' }}
      </app-button>
    </form>
    <p class="field-error" role="alert">
      {{ invalid() || (error()?.field ? '' : error()?.message) }}
    </p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VariantForm {
  readonly variant = input<Variant | null>(null);
  readonly savedCount = input(0);
  readonly saving = input(false);
  readonly error = input<FormError | null>(null);
  readonly saved = output<SaveVariant>();

  protected readonly invalid = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    label: [''],
    potDiameterCm: [null as number | null],
    price: [null as number | null],
    isActive: [true],
  });

  constructor() {
    effect(() => {
      this.savedCount();
      const variant = untracked(this.variant);
      if (variant) this.form.patchValue(variant);
      else this.form.reset();
    });
  }

  protected submit(): void {
    const value = this.form.getRawValue();
    const problem = !value.label.trim()
      ? 'Escribe el nombre del tamaño.'
      : !value.price || value.price <= 0
        ? 'El precio debe ser mayor que cero.'
        : '';
    this.invalid.set(problem);
    if (!problem) {
      this.saved.emit({ ...value, label: value.label.trim(), price: value.price! });
    }
  }
}
