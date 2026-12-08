import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export interface ToastItem {
  id: string;
  tone: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

@Component({
  selector: 'app-toast-stack',
  template: `
    <div
      class="fixed right-4 bottom-4 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
      aria-live="polite"
    >
      @for (item of items(); track item.id) {
        <div
          animate.enter="fx-up-in"
          animate.leave="fx-up-out"
          class="flex items-start justify-between gap-3 rounded-lg border border-border p-3 text-sm shadow-lg"
          [class]="item.tone === 'error' ? 'bg-accent-soft' : 'bg-bg-elevated'"
          [attr.role]="item.tone === 'error' ? 'alert' : 'status'"
        >
          <span>{{ item.message }}</span>
          <button type="button" aria-label="Cerrar aviso" (click)="dismissed.emit(item.id)">
            ×
          </button>
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastStack {
  readonly items = input.required<ToastItem[]>();
  readonly dismissed = output<string>();
}
