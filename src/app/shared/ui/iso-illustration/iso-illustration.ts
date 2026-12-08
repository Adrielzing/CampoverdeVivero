import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IsoIllustrationName, isoIllustrations } from './iso.data';

/** Ilustraciones isométricas de la marca. Son decorativas. */
@Component({
  selector: 'app-iso-illustration',
  host: { class: 'inline-block size-30 text-primary' },
  template: `
    <svg
      class="size-full fill-none"
      viewBox="-60 -81 120 120"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      @for (path of paths(); track $index) {
        <path [attr.d]="path.d" [class.fill-bg-elevated]="path.fill" />
      }
    </svg>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IsoIllustration {
  readonly name = input.required<IsoIllustrationName>();
  protected readonly paths = computed(() => isoIllustrations[this.name()]);
}
