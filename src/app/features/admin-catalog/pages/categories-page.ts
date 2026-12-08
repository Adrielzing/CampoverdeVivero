import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  viewChild,
  ElementRef,
} from '@angular/core';
import { Button } from '@shared/ui/button';
import { AdminCatalogStore } from '../data-access/admin-catalog.store';

@Component({
  selector: 'app-categories-page',
  imports: [Button],
  template: `
    <h1 class="mb-6 text-3xl">Categorías</h1>

    <form
      class="card mb-6 flex flex-wrap items-start gap-3"
      (submit)="$event.preventDefault(); create()"
    >
      <label class="field grow">
        Nueva categoría
        <input #name class="input" type="text" name="name" maxlength="60" autocomplete="off" />
        <span class="field-error" role="alert">{{ store.errorFor('category:new')?.message }}</span>
      </label>
      <app-button class="mt-6" type="submit" [disabled]="store.saving()">Agregar</app-button>
    </form>

    <ul class="flex flex-col gap-2">
      @for (category of store.categories(); track category.id) {
        <li class="card">
          <form
            class="flex flex-wrap items-center gap-3"
            (submit)="
              $event.preventDefault();
              store.saveCategory(category, rename.value.trim(), active.checked)
            "
          >
            <input
              #rename
              class="input grow sm:w-auto"
              type="text"
              maxlength="60"
              autocomplete="off"
              aria-label="Nombre de la categoría"
              [value]="category.name"
            />
            <label class="flex min-h-11 items-center gap-2 text-sm font-semibold">
              <input #active type="checkbox" [checked]="category.isActive" /> Activa
            </label>
            <app-button variant="outline" type="submit" [disabled]="store.saving()"
              >Guardar</app-button
            >
          </form>
          <p class="field-error" role="alert">
            {{ store.errorFor('category:' + category.id)?.message }}
          </p>
        </li>
      }
    </ul>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoriesPage {
  protected readonly store = inject(AdminCatalogStore);
  private readonly name = viewChild.required<ElementRef<HTMLInputElement>>('name');

  constructor() {
    this.store.loadCategories();
    effect(() => {
      if (this.store.savedCount('category:new')) this.name().nativeElement.value = '';
    });
  }

  protected create(): void {
    this.store.saveCategory(null, this.name().nativeElement.value.trim(), true);
  }
}
