import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { StoreInfoService } from '@core/store/store-info.service';
import { TrashIcon } from '@shared/ui/trash-icon';
import { quoteMessage } from './lawn-plan';
import {
  Shape,
  canBeOval,
  describeShape,
  findShapes,
  measure,
  metres,
  ovalArea,
} from './lawn-shapes';

const SIZES = [6, 10, 14];
const STORAGE_KEY = 'cv_lawn';
const OVALS_KEY = 'cv_lawn_ovals';

/** El cliente dibuja su espacio metro a metro y pide la cotización. */
@Component({
  selector: 'app-lawn-planner',
  imports: [TrashIcon],
  templateUrl: './lawn-planner.html',
  styleUrl: './lawn-planner.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:pointerup)': 'stroke.set(null)',
    '(document:pointercancel)': 'stroke.set(null)',
  },
})
export class LawnPlanner {
  private readonly info = inject(StoreInfoService);

  protected readonly sizes = SIZES;
  protected readonly size = signal(SIZES[0]);
  private readonly painted = signal<ReadonlySet<string>>(read(STORAGE_KEY, /^\d{1,2},\d{1,2}$/));
  /** Óvalos pedidos. Solo valen mientras el dibujo siga teniendo ese hueco o rectángulo. */
  private readonly ovals = signal<ReadonlySet<string>>(
    read(OVALS_KEY, /^(pool|garden)(:\d{1,2}){4}$/),
  );
  private readonly closed = signal<ReadonlySet<string>>(new Set());

  protected readonly tiles = computed(() =>
    Array.from({ length: this.size() ** 2 }, (_, i) => {
      const row = Math.floor(i / this.size());
      const column = i % this.size();
      return { key: `${row},${column}`, row: row + 1, column: column + 1 };
    }),
  );

  /** Lo que cabe en el terreno elegido; lo demás se conserva por si vuelve a agrandarlo. */
  protected readonly selected = computed(
    () =>
      new Set(
        [...this.painted()].filter((key) => key.split(',').every((n) => Number(n) < this.size())),
      ),
  );
  private readonly shapes = computed(() => findShapes(this.selected()));
  protected readonly applied = computed(() => this.shapes().filter((s) => this.ovals().has(s.id)));
  protected readonly area = computed(() => measure(this.selected(), this.applied()));

  /** Avisos sobre el plano: lo que todavía se puede rellenar o redondear. */
  protected readonly suggestions = computed(() =>
    this.shapes().filter(
      (s) =>
        !this.ovals().has(s.id) && !this.closed().has(s.id) && (s.kind === 'pool' || canBeOval(s)),
    ),
  );

  /** Con cuánto césped se quedaría el cliente si elige esa opción. */
  protected need(s: Shape, action: 'fill' | 'oval'): string {
    const { total, squares } =
      action === 'fill'
        ? measure(new Set([...this.selected(), ...s.cells]), this.applied())
        : measure(this.selected(), [...this.applied(), s]);
    return `Total ${metres(total)} m² · ${squares} ${squares === 1 ? 'pedazo' : 'pedazos'}`;
  }

  /** Cómo se ve cada cuadro cuando hay un óvalo encima. */
  protected readonly skin = computed(() => {
    const skin = new Map<string, 'filled' | 'bare'>();
    for (const s of this.applied()) {
      for (const key of s.cells) skin.set(key, s.kind === 'pool' ? 'filled' : 'bare');
    }
    return skin;
  });

  protected readonly quoteUrl = computed(() => {
    const number = this.info.info()?.whatsAppNumber;
    if (!number || this.selected().size === 0) return null;
    const message = quoteMessage(this.selected(), this.applied());
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  });

  protected readonly canBeOval = canBeOval;
  protected readonly describe = describeShape;
  protected readonly metres = metres;
  protected readonly ovalArea = ovalArea;

  /** Al arrastrar el ratón: true pinta, false borra, null no hay trazo. */
  protected readonly stroke = signal<boolean | null>(null);

  /** La esquina de arriba de la figura, siguiendo el mismo giro del tablero. */
  protected anchor(s: Shape): { left: string; top: string } {
    const x = s.column / this.size() - 0.5;
    const y = s.row / this.size() - 0.5;
    return {
      left: `clamp(6rem, calc(50% + var(--board) * ${(x - y) * 0.7071}), calc(100% - 6rem))`,
      top: `calc(var(--head) + var(--board) * ${0.46 + (x + y) * 0.4056})`,
    };
  }

  constructor() {
    // Si ya había algo dibujado fuera del terreno pequeño, se abre uno donde quepa.
    const farthest = Math.max(0, ...[...this.painted()].flatMap((k) => k.split(',').map(Number)));
    this.size.set(SIZES.find((size) => farthest < size) ?? SIZES.at(-1)!);
  }

  protected press(event: PointerEvent, key: string): void {
    // Con el dedo se toca casilla por casilla, para no estorbar el desplazamiento.
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    event.preventDefault();
    const on = !this.painted().has(key);
    this.stroke.set(on);
    this.set(key, on);
  }

  protected enter(key: string): void {
    const on = this.stroke();
    if (on !== null) this.set(key, on);
  }

  protected click(event: MouseEvent, key: string): void {
    // El clic del ratón ya se atendió al presionar; aquí llegan dedo y teclado.
    if ((event as PointerEvent).pointerType === 'mouse') return;
    this.set(key, !this.painted().has(key));
  }

  protected clear(): void {
    this.save(new Set());
    this.saveOvals(new Set());
    this.closed.set(new Set());
  }

  protected fill(hole: Shape): void {
    this.save(new Set([...this.painted(), ...hole.cells]));
  }

  protected oval(s: Shape): void {
    this.saveOvals(new Set([...this.ovals(), s.id]));
  }

  protected removeOval(s: Shape): void {
    this.saveOvals(new Set([...this.ovals()].filter((id) => id !== s.id)));
  }

  protected close(s: Shape): void {
    this.closed.set(new Set([...this.closed(), s.id]));
  }

  private set(key: string, on: boolean): void {
    const next = new Set(this.painted());
    if (on) next.add(key);
    else next.delete(key);
    this.save(next);
  }

  private save(cells: Set<string>): void {
    this.painted.set(cells);
    store(STORAGE_KEY, cells);
  }

  private saveOvals(ids: Set<string>): void {
    this.ovals.set(ids);
    store(OVALS_KEY, ids);
  }
}

function store(key: string, values: Set<string>): void {
  try {
    localStorage.setItem(key, JSON.stringify([...values]));
  } catch {
    // Sin almacenamiento: el dibujo dura mientras la página esté abierta.
  }
}

function read(key: string, valid: RegExp): Set<string> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return new Set(
      Array.isArray(stored)
        ? stored.filter((v): v is string => typeof v === 'string' && valid.test(v))
        : [],
    );
  } catch {
    return new Set();
  }
}
