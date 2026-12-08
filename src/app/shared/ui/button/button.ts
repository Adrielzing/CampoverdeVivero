import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-button',
  template: `
    <button
      type="button"
      class="rounded-lg bg-cv-primary px-4 py-2 text-sm font-semibold text-white hover:bg-cv-primary-dark disabled:opacity-50"
      [disabled]="disabled()"
      (click)="pressed.emit()"
    >
      <ng-content />
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Button {
  readonly disabled = input(false);
  readonly pressed = output<void>();
}
