import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

export type ButtonVariant = 'primary' | 'outline' | 'light';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'border-transparent bg-primary text-text-inverse enabled:hover:bg-primary-hover',
  outline: 'border-current text-primary enabled:hover:bg-primary enabled:hover:text-text-inverse',
  light: 'border-on-media/60 text-on-media enabled:hover:bg-on-media enabled:hover:text-text',
};

@Component({
  selector: 'app-button',
  template: `
    <button type="button" [class]="classes()" [disabled]="disabled()" (click)="pressed.emit()">
      <ng-content />
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
  readonly disabled = input(false);
  readonly pressed = output<void>();

  protected readonly classes = computed(
    () =>
      'rounded-pill border px-6 py-2.5 text-sm font-semibold transition-colors duration-300 ease-out disabled:opacity-50 ' +
      VARIANTS[this.variant()],
  );
}
