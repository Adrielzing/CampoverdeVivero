import { HttpContext } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-config.token';
import { SKIP_ERROR_NOTIFICATION } from '@core/interceptors/error.interceptor';
import { withIdempotencyKey } from '@core/interceptors/idempotency.interceptor';
import { toApiError } from '@core/services/api-error';
import { IdempotencyKeys } from '@core/services/idempotency-keys.service';
import { NotificationService } from '@core/services/notification.service';
import { AdminCatalogApi } from './admin-catalog.api';
import {
  Category,
  FormError,
  MAX_IMAGE_BYTES,
  Page,
  ProductDetail,
  ProductFilter,
  ProductListItem,
  SaveProduct,
  SaveVariant,
  StockMovement,
  StockMovementRequest,
} from './admin-catalog.models';

/** Campo del formulario al que corresponde cada código de error de la API. */
const ERROR_FIELDS: Record<string, string> = {
  'Category.NameTaken': 'name',
  'Category.NotFound': 'categoryId',
  'Variant.LabelTaken': 'label',
  'Stock.Insufficient': 'quantity',
  'Image.InvalidFormat': 'file',
  'Image.TooLarge': 'file',
  'Image.Limit': 'file',
};

@Injectable({ providedIn: 'root' })
export class AdminCatalogStore {
  private readonly api = inject(AdminCatalogApi);
  private readonly keys = inject(IdempotencyKeys);
  private readonly notifications = inject(NotificationService);
  private readonly baseUrl = inject(API_BASE_URL);

  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly saving = signal(false);

  readonly categories = signal<Category[]>([]);
  readonly products = signal<Page<ProductListItem> | null>(null);
  readonly product = signal<ProductDetail | null>(null);
  readonly history = signal<{ variantId: string; items: StockMovement[] } | null>(null);

  private readonly error = signal<(FormError & { form: string }) | null>(null);
  private readonly saved = signal<Record<string, number>>({});
  private requestedProduct: string | null = null;
  private requestedList = 0;

  errorFor(form: string): FormError | null {
    const error = this.error();
    return error?.form === form ? { field: error.field, message: error.message } : null;
  }

  /** Cuántas veces se guardó un formulario: sirve para vaciarlo tras el éxito. */
  savedCount(form: string): number {
    return this.saved()[form] ?? 0;
  }

  mediaUrl(path: string): string {
    return new URL(path, new URL(this.baseUrl, document.baseURI)).href;
  }

  loadCategories(): void {
    this.api.categories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => this.failed.set(true),
    });
  }

  loadProducts(filter: ProductFilter): void {
    const request = ++this.requestedList;
    this.startLoading();
    this.api.products(filter).subscribe({
      next: (page) => {
        if (request !== this.requestedList) return;
        this.products.set(page);
        this.loading.set(false);
      },
      error: () => {
        if (request === this.requestedList) this.stopWithFailure();
      },
    });
  }

  openProduct(id: string | null): void {
    this.requestedProduct = id;
    this.product.set(null);
    this.history.set(null);
    this.startLoading();
    if (id) this.reloadProduct(id);
    else this.loading.set(false);
  }

  createProduct(body: SaveProduct, created: (id: string) => void): void {
    this.run(
      'product',
      body,
      (c) => this.api.createProduct(body, c),
      (p) => created(p.id),
    );
  }

  updateProduct(id: string, body: SaveProduct): void {
    this.run(
      'product',
      body,
      () => this.api.updateProduct(id, body),
      () => this.reloadProduct(id),
    );
  }

  setActive(id: string, isActive: boolean): void {
    this.run(
      'active',
      { id, isActive },
      () => this.api.setActive(id, isActive),
      () => this.reloadProduct(id),
    );
  }

  addVariant(productId: string, body: SaveVariant): void {
    this.run(
      'variant:new',
      { productId, ...body },
      (c) => this.api.addVariant(productId, body, c),
      () => this.reloadProduct(productId),
    );
  }

  updateVariant(productId: string, id: string, body: SaveVariant): void {
    this.run(
      `variant:${id}`,
      body,
      () => this.api.updateVariant(id, body),
      () => this.reloadProduct(productId),
    );
  }

  moveStock(variantId: string, body: StockMovementRequest): void {
    const productId = this.requestedProduct;
    this.run(
      `stock:${variantId}`,
      body,
      (c) => this.api.moveStock(variantId, body, c),
      () => {
        if (productId) this.reloadProduct(productId);
        this.loadHistory(variantId);
      },
    );
  }

  loadHistory(variantId: string): void {
    this.api.stockHistory(variantId).subscribe({
      next: (items) => this.history.set({ variantId, items }),
      error: () => this.history.set(null),
    });
  }

  uploadImage(productId: string, file: File, alt: string): void {
    if (file.size > MAX_IMAGE_BYTES) {
      this.error.set({
        form: 'images',
        field: 'file',
        message: 'La foto no puede pesar más de 3 MB.',
      });
      return;
    }
    this.run(
      'images',
      { productId, name: file.name, size: file.size, modified: file.lastModified, alt },
      (c) => this.api.uploadImage(productId, file, alt, c),
      () => this.reloadProduct(productId),
    );
  }

  removeImage(productId: string, imageId: string): void {
    this.run(
      'images',
      { imageId },
      () => this.api.removeImage(productId, imageId),
      () => this.reloadProduct(productId),
    );
  }

  orderImages(productId: string, imageIds: string[]): void {
    this.run(
      'images',
      { imageIds },
      () => this.api.orderImages(productId, imageIds),
      () => this.reloadProduct(productId),
    );
  }

  saveCategory(category: Category | null, name: string, isActive: boolean): void {
    const form = category ? `category:${category.id}` : 'category:new';
    this.run(
      form,
      { name, isActive },
      (c): Observable<Category> =>
        category
          ? this.api.updateCategory(category.id, { name, isActive })
          : this.api.createCategory({ name }, c),
      () => this.loadCategories(),
    );
  }

  /**
   * Una sola escritura a la vez. La clave de idempotencia depende de la operación y de sus datos, y se
   * conserva mientras no haya una respuesta definitiva del servidor.
   */
  private run<T>(
    form: string,
    data: unknown,
    call: (context: HttpContext) => Observable<T>,
    done: (value: T) => void,
  ): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set(null);

    const intent = `${form}:${JSON.stringify(data)}`;
    const context = withIdempotencyKey(
      this.keys.keyFor(intent),
      new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
    );

    call(context).subscribe({
      next: (value) => {
        this.keys.release(intent);
        this.saving.set(false);
        this.saved.update((counts) => ({ ...counts, [form]: (counts[form] ?? 0) + 1 }));
        this.notifications.showSuccess('Cambios guardados.');
        done(value);
      },
      error: (failure: unknown) => {
        const { status, code, message } = toApiError(failure);
        const final = status >= 400 && status < 500 && ![401, 408, 429].includes(status);
        if (final && code !== 'Idempotency.InProgress') this.keys.release(intent);
        this.saving.set(false);
        this.error.set({ form, field: (code && ERROR_FIELDS[code]) || null, message });
      },
    });
  }

  private reloadProduct(id: string): void {
    // Una respuesta tardía de otra planta no debe pisar la que está en pantalla.
    if (this.requestedProduct !== id) return;
    this.api.product(id).subscribe({
      next: (product) => {
        if (this.requestedProduct !== id) return;
        this.product.set(product);
        this.loading.set(false);
      },
      error: () => {
        if (this.requestedProduct === id) this.stopWithFailure();
      },
    });
  }

  private startLoading(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.error.set(null);
  }

  private stopWithFailure(): void {
    this.loading.set(false);
    this.failed.set(true);
  }
}
