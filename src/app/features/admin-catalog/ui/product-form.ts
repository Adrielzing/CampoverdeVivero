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
import {
  Category,
  FormError,
  LEVELS,
  LEVEL_LABELS,
  LightLevel,
  ProductDetail,
  SaveProduct,
} from '../data-access/admin-catalog.models';

@Component({
  selector: 'app-product-form',
  imports: [ReactiveFormsModule, Button],
  template: `
    <form class="card grid gap-4 sm:grid-cols-2" [formGroup]="form" (ngSubmit)="submit()">
      <label class="field">
        Nombre
        <input
          class="input"
          type="text"
          name="name"
          maxlength="120"
          autocomplete="off"
          formControlName="name"
        />
      </label>
      <label class="field">
        Categoría
        <select class="input" name="categoryId" formControlName="categoryId">
          <option value="" disabled>Elige una categoría…</option>
          @for (category of categories(); track category.id) {
            <option [value]="category.id">{{ category.name }}</option>
          }
        </select>
        @if (error()?.field === 'categoryId') {
          <span class="field-error" role="alert">{{ error()!.message }}</span>
        }
      </label>
      <label class="field">
        Luz
        <select class="input" name="light" formControlName="light">
          @for (level of levels; track level) {
            <option [value]="level">{{ labels[level] }}</option>
          }
        </select>
      </label>
      <label class="field">
        Riego
        <select class="input" name="watering" formControlName="watering">
          @for (level of levels; track level) {
            <option [value]="level">{{ labels[level] }}</option>
          }
        </select>
      </label>
      <label class="field sm:col-span-2">
        Descripción
        <textarea
          class="input py-2"
          name="description"
          rows="4"
          maxlength="2000"
          formControlName="description"
        ></textarea>
      </label>
      <div class="flex items-center gap-4 sm:col-span-2">
        <app-button type="submit" [disabled]="saving()">
          {{ saving() ? 'Guardando…' : product() ? 'Guardar datos' : 'Crear planta' }}
        </app-button>
        <p class="field-error" role="alert">
          {{ invalid() || (error()?.field ? '' : error()?.message) }}
        </p>
      </div>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductForm {
  readonly product = input<ProductDetail | null>(null);
  readonly categories = input.required<Category[]>();
  readonly saving = input(false);
  readonly error = input<FormError | null>(null);
  readonly saved = output<SaveProduct>();

  protected readonly levels = LEVELS;
  protected readonly labels = LEVEL_LABELS;
  protected readonly invalid = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: [''],
    categoryId: [''],
    light: ['Medium' as LightLevel],
    watering: ['Medium' as LightLevel],
    description: [''],
  });

  private loadedId: string | null = null;

  constructor() {
    // Solo al cambiar de planta: recargarla tras agregar un tamaño no borra lo que se está escribiendo.
    effect(() => {
      const product = this.product();
      this.categories();
      untracked(() => {
        if (product && product.id !== this.loadedId && this.categories().length) {
          this.loadedId = product.id;
          this.form.patchValue(product);
        }
      });
    });
  }

  protected submit(): void {
    const value = this.form.getRawValue();
    const problem =
      value.name.trim().length < 2
        ? 'Escribe un nombre de al menos 2 caracteres.'
        : !value.categoryId
          ? 'Elige una categoría.'
          : '';
    this.invalid.set(problem);
    if (!problem) {
      this.saved.emit({ ...value, name: value.name.trim(), description: value.description.trim() });
    }
  }
}
