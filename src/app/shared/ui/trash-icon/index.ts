import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Icono «trash-2» de Lucide (https://lucide.dev, licencia ISC).
 * La tapa se abre al pasar por el botón que lo contiene.
 * Decorativo: ese botón necesita su propio aria-label.
 */
@Component({
  selector: 'app-trash-icon',
  host: { class: 'block size-5', 'aria-hidden': 'true' },
  template: `
    <svg
      viewBox="0 0 24 24"
      class="size-full overflow-visible"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <g class="lid">
        <path d="M3 6h18" />
        <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      </g>
    </svg>
  `,
  styles: `
    .lid {
      transform-origin: 21px 6px;
      transition:
        rotate 0.25s cubic-bezier(0.2, 0.9, 0.3, 1.6),
        translate 0.25s ease-out;
    }
    :host-context(button:hover) .lid,
    :host-context(button:focus-visible) .lid {
      rotate: 18deg;
      translate: 0 -1px;
    }
    @media (prefers-reduced-motion: reduce) {
      .lid {
        transition: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrashIcon {}
