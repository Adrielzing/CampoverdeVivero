import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, linkedSignal } from '@angular/core';

/** Un monto que, cuando sube, entra suavemente desde abajo. */
@Component({
  selector: 'app-amount',
  imports: [CurrencyPipe],
  host: { class: 'inline-block tabular-nums' },
  // El @for recrea el elemento en cada cambio para que la animación vuelva a empezar.
  template: `
    @for (change of [change()]; track change.id) {
      <span class="inline-block" [class.rise]="change.up">{{ value() | currency }}</span>
    }
  `,
  styles: `
    .rise {
      animation: rise 0.3s ease-out;
    }
    @keyframes rise {
      from {
        opacity: 0.3;
        translate: 0 0.3em;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .rise {
        animation: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Amount {
  readonly value = input.required<number>();

  protected readonly change = linkedSignal<number, { id: number; up: boolean }>({
    source: this.value,
    computation: (value, previous) => ({
      id: previous ? previous.value.id + 1 : 0,
      up: !!previous && value > previous.source,
    }),
  });
}
