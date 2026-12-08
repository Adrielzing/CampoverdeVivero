import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, tap } from 'rxjs';
import { API_BASE_URL } from '../config/api-config.token';
import { SKIP_ERROR_NOTIFICATION } from '../interceptors/error.interceptor';
import { ApiResponse } from '../models/api-response.model';

export interface CartLine {
  variantId: string;
  productSlug: string;
  productName: string;
  variantLabel: string;
  price: number;
  stock: number;
  imageUrl: string | null;
  quantity: number;
}

export type NewCartLine = Omit<CartLine, 'quantity'>;

/** Los mismos topes que aplica el servidor. */
const MAX_UNITS = 100;
const MAX_LINES = 30;
const STORAGE_KEY = 'cv_cart';

interface FreshProduct {
  variants: { id: string; price: number; stock: number }[];
}

@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  private readonly state = signal<CartLine[]>(read());

  readonly lines = this.state.asReadonly();
  readonly count = computed(() => this.state().reduce((sum, l) => sum + l.quantity, 0));
  readonly subtotal = computed(
    () => this.state().reduce((sum, l) => sum + Math.round(l.price * 100) * l.quantity, 0) / 100,
  );

  /** Devuelve cuántas unidades quedaron realmente agregadas. */
  add(line: NewCartLine, quantity: number): number {
    const lines = this.state();
    const existing = lines.find((l) => l.variantId === line.variantId);
    if (!existing && lines.length >= MAX_LINES) return 0;

    const before = existing?.quantity ?? 0;
    const after = Math.min(before + quantity, line.stock, MAX_UNITS);
    if (after <= 0) return 0;
    const next = { ...line, quantity: after };
    this.save(existing ? lines.map((l) => (l === existing ? next : l)) : [...lines, next]);
    return after - before;
  }

  setQuantity(variantId: string, quantity: number): void {
    this.save(
      this.state()
        .map((l) =>
          l.variantId === variantId
            ? { ...l, quantity: Math.min(quantity, l.stock, MAX_UNITS) }
            : l,
        )
        .filter((l) => l.quantity > 0),
    );
  }

  remove(variantId: string): void {
    this.setQuantity(variantId, 0);
  }

  clear(): void {
    this.save([]);
  }

  /** Vuelve a leer precios y existencias. Devuelve los avisos de lo que cambió. */
  revalidate(): Observable<string[]> {
    const slugs = [...new Set(this.state().map((l) => l.productSlug))];
    if (slugs.length === 0) return of([]);

    const context = new HttpContext().set(SKIP_ERROR_NOTIFICATION, true);
    const requests = slugs.map((slug) =>
      this.http
        .get<ApiResponse<FreshProduct>>(
          `${this.baseUrl}/store/products/${encodeURIComponent(slug)}`,
          { context },
        )
        .pipe(
          map((response) => ({ slug, product: response.data })),
          // 404: ya no se vende. Otro fallo: no se sabe, se deja como está.
          catchError((error: HttpErrorResponse) =>
            of({ slug, product: error.status === 404 ? null : undefined }),
          ),
        ),
    );

    const notices: string[] = [];
    return forkJoin(requests).pipe(
      tap((results) => {
        const fresh = new Map(results.map((r) => [r.slug, r.product]));
        const lines = this.state().flatMap((line) => {
          const product = fresh.get(line.productSlug);
          if (product === undefined) return [line];
          const name = `${line.productName} (${line.variantLabel})`;
          const variant = product?.variants.find((v) => v.id === line.variantId);
          if (!variant || variant.stock <= 0) {
            notices.push(`${name} ya no está disponible y la quitamos.`);
            return [];
          }
          if (variant.price !== line.price) {
            notices.push(`${name} ahora cuesta $${variant.price.toFixed(2)}.`);
          }
          if (variant.stock < line.quantity) {
            notices.push(`De ${name} quedan ${variant.stock}.`);
          }
          return [
            {
              ...line,
              price: variant.price,
              stock: variant.stock,
              quantity: Math.min(line.quantity, variant.stock),
            },
          ];
        });
        this.save(lines);
      }),
      map(() => notices),
    );
  }

  private save(lines: CartLine[]): void {
    this.state.set(lines);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Sin almacenamiento (modo privado, cuota): el carrito vive mientras la página esté abierta.
    }
  }
}

function read(): CartLine[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter(isLine) : [];
  } catch {
    return [];
  }
}

function isLine(value: unknown): value is CartLine {
  const line = value as Partial<CartLine> | null;
  return (
    !!line &&
    typeof line.variantId === 'string' &&
    typeof line.productSlug === 'string' &&
    typeof line.productName === 'string' &&
    typeof line.price === 'number' &&
    typeof line.stock === 'number' &&
    typeof line.quantity === 'number' &&
    line.quantity > 0
  );
}
