import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@shared/ui/button';
import {
  FormError,
  ManualStockReason,
  REASON_LABELS,
  StockMovement,
  StockMovementRequest,
  Variant,
} from '../data-access/admin-catalog.models';

@Component({
  selector: 'app-stock-panel',
  imports: [ReactiveFormsModule, DatePipe, Button],
  template: `
    <form class="flex flex-wrap items-start gap-3" [formGroup]="form" (ngSubmit)="submit()">
      <label class="field">
        Movimiento
        <select class="input" name="reason" formControlName="reason">
          <option value="Intake">Ingreso</option>
          <option value="Adjustment">Ajuste (+ o −)</option>
        </select>
      </label>
      <label class="field w-32">
        Cantidad
        <input
          class="input"
          type="number"
          name="quantity"
          step="1"
          autocomplete="off"
          formControlName="quantity"
        />
        @if (fieldError('quantity'); as message) {
          <span class="field-error" role="alert">{{ message }}</span>
        }
      </label>
      <label class="field grow">
        Nota
        <input
          class="input"
          type="text"
          name="note"
          maxlength="200"
          autocomplete="off"
          formControlName="note"
        />
      </label>
      <app-button class="self-end" type="submit" [disabled]="saving()">
        {{ saving() ? 'Guardando…' : 'Registrar' }}
      </app-button>
    </form>
    <p class="field-error" role="alert">{{ invalid() || fieldError(null) }}</p>

    <app-button variant="outline" (pressed)="historyRequested.emit()">Ver historial</app-button>
    @if (history(); as movements) {
      <ul animate.enter="fx-in" animate.leave="fx-out" class="mt-3 flex flex-col gap-1 text-sm">
        @for (movement of movements; track movement.id) {
          <li class="tabular-nums">
            {{ movement.createdAt | date: 'dd/MM/yy HH:mm' }} · {{ labels[movement.reason] }}
            <strong>{{ movement.quantity > 0 ? '+' : '' }}{{ movement.quantity }}</strong>
            · {{ movement.userName }}
            @if (movement.note) {
              <span class="text-text-muted">· {{ movement.note }}</span>
            }
          </li>
        } @empty {
          <li class="text-text-muted">Todavía no hay movimientos.</li>
        }
      </ul>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockPanel {
  readonly variant = input.required<Variant>();
  readonly savedCount = input.required<number>();
  readonly saving = input(false);
  readonly error = input<FormError | null>(null);
  readonly history = input<StockMovement[] | null>(null);
  readonly moved = output<StockMovementRequest>();
  readonly historyRequested = output<void>();

  protected readonly labels = REASON_LABELS;
  protected readonly invalid = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    reason: ['Intake' as ManualStockReason],
    quantity: [null as number | null],
    note: [''],
  });

  constructor() {
    // Vaciar tras guardar evita registrar dos veces el mismo ingreso.
    effect(() => {
      this.savedCount();
      this.form.reset();
    });
  }

  protected fieldError(field: string | null): string {
    const error = this.error();
    return error && error.field === field ? error.message : '';
  }

  protected submit(): void {
    const { reason, quantity, note } = this.form.getRawValue();
    const problem =
      !quantity || !Number.isInteger(quantity)
        ? 'Escribe una cantidad entera distinta de cero.'
        : reason === 'Intake' && quantity < 0
          ? 'Un ingreso debe ser mayor que cero.'
          : reason === 'Adjustment' && !note.trim()
            ? 'Explica el motivo del ajuste en la nota.'
            : '';
    this.invalid.set(problem);
    if (!problem) {
      this.moved.emit({ reason, quantity: quantity!, note: note.trim() || null });
    }
  }
}
