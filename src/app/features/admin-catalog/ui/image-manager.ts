import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Button } from '@shared/ui/button';
import { TrashIcon } from '@shared/ui/trash-icon';
import { FormError, MAX_IMAGES, ProductImage } from '../data-access/admin-catalog.models';

@Component({
  selector: 'app-image-manager',
  imports: [Button, TrashIcon],
  template: `
    <ul class="flex flex-wrap gap-4">
      @for (image of images(); track image.id; let first = $first) {
        <li class="flex flex-col items-center gap-2">
          <img
            class="size-32 rounded-base object-cover"
            width="128"
            height="128"
            loading="lazy"
            [src]="image.url"
            [alt]="image.alt"
          />
          @if (first) {
            <span class="text-sm font-semibold text-text-accent">Principal</span>
          } @else {
            <app-button variant="outline" [disabled]="saving()" (pressed)="madeMain.emit(image.id)"
              >Hacer principal</app-button
            >
          }
          <button
            type="button"
            class="btn-trash"
            title="Quitar"
            aria-label="Quitar foto"
            [disabled]="saving()"
            (click)="confirmRemove(image)"
          >
            <app-trash-icon />
          </button>
        </li>
      } @empty {
        <li class="text-text-muted">Esta planta todavía no tiene fotos.</li>
      }
    </ul>

    @if (images().length < max) {
      <div class="mt-4 flex flex-wrap items-end gap-3">
        <label class="field">
          Foto (JPG, PNG o WebP, hasta 3 MB)
          <input
            #picker
            class="input py-2"
            type="file"
            name="file"
            accept="image/jpeg,image/png,image/webp"
            (change)="pick(picker)"
          />
        </label>
        <label class="field grow">
          Descripción de la foto
          <input #alt class="input" type="text" name="alt" maxlength="160" autocomplete="off" />
        </label>
        <app-button
          [disabled]="saving() || !file()"
          (pressed)="uploaded.emit({ file: file()!, alt: alt.value.trim() })"
        >
          {{ saving() ? 'Subiendo…' : 'Subir foto' }}
        </app-button>
      </div>
    }
    <p class="field-error" role="alert">{{ error()?.message }}</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageManager {
  readonly images = input.required<ProductImage[]>();
  readonly savedCount = input(0);
  readonly saving = input(false);
  readonly error = input<FormError | null>(null);
  readonly uploaded = output<{ file: File; alt: string }>();
  readonly removed = output<string>();
  readonly madeMain = output<string>();

  protected readonly max = MAX_IMAGES;
  protected readonly file = signal<File | null>(null);
  private readonly picker = viewChild<ElementRef<HTMLInputElement>>('picker');
  private readonly alt = viewChild<ElementRef<HTMLInputElement>>('alt');

  constructor() {
    effect(() => {
      this.savedCount();
      this.file.set(null);
      const picker = this.picker()?.nativeElement;
      const alt = this.alt()?.nativeElement;
      if (picker) picker.value = '';
      if (alt) alt.value = '';
    });
  }

  protected pick(input: HTMLInputElement): void {
    this.file.set(input.files?.[0] ?? null);
  }

  protected confirmRemove(image: ProductImage): void {
    if (confirm('¿Quitar esta foto de la planta?')) this.removed.emit(image.id);
  }
}
