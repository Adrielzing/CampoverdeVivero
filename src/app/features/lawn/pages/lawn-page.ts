import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { LawnPlanner } from '../ui/lawn-planner';
import { LawnTile } from '../ui/lawn-tile';

@Component({
  selector: 'app-lawn-page',
  imports: [LawnPlanner, LawnTile],
  template: `
    <div class="page text-center">
      <h1 class="mb-2 text-3xl">Césped</h1>
      <p class="mx-auto mb-6 max-w-md text-text-muted">
        Mira cuánto es un metro cuadrado de césped antes de calcular tu espacio.
      </p>
      <button
        type="button"
        class="rounded-pill bg-primary px-7 py-3 font-bold text-text-inverse hover:bg-primary-hover"
        aria-controls="muestra-cesped"
        [attr.aria-expanded]="open()"
        (click)="open.set(!open())"
      >
        {{ open() ? 'Ocultar muestra' : 'Ver 1 m² de césped' }}
      </button>
      <div id="muestra-cesped" class="mt-6 overflow-hidden">
        @if (open()) {
          <app-lawn-tile animate.leave="fx-pop-out" />
        }
      </div>
      <app-lawn-planner class="mt-10" />
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LawnPage {
  protected readonly open = signal(false);
}
