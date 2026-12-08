import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Lo que se ve mientras una planta no tiene foto. */
@Component({
  selector: 'app-plant-placeholder',
  host: {
    class: 'flex size-full items-center justify-center bg-primary-soft',
    'aria-hidden': 'true',
  },
  template: `
    <svg viewBox="0 0 100 100" class="w-3/5">
      <path class="fill-logo-hill-far" d="M50 62C20 60 18 34 22 20c20 2 32 16 28 42z" />
      <path class="fill-logo-hill-mid" d="M50 62C80 58 84 36 80 24C60 26 48 40 50 62z" />
      <path class="fill-accent" d="M34 62h32l-4 24H38z" />
    </svg>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlantPlaceholder {}
