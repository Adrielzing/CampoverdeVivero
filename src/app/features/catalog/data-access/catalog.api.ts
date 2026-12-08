import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-config.token';
import { SKIP_ERROR_NOTIFICATION } from '@core/interceptors/error.interceptor';
import { ApiResponse } from '@core/models/api-response.model';
import { mediaUrl } from '@shared/utils/media-url';
import { Category, Product, ProductFilter, ProductSummary } from './catalog.models';

export const PAGE_SIZE = 24;

@Injectable({ providedIn: 'root' })
export class CatalogApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  categories(): Observable<Category[]> {
    return this.get<Category[]>('categories');
  }

  products(filter: ProductFilter): Observable<{ items: ProductSummary[]; totalCount: number }> {
    let params = new HttpParams().set('page', filter.page).set('pageSize', PAGE_SIZE);
    if (filter.search) params = params.set('search', filter.search);
    if (filter.category) params = params.set('category', filter.category);
    return this.get<{ items: ProductSummary[]; totalCount: number }>('products', params).pipe(
      map((page) => ({
        ...page,
        items: page.items.map((p) => ({ ...p, imageUrl: this.media(p.imageUrl) })),
      })),
    );
  }

  product(slug: string): Observable<Product> {
    return this.get<Product>(`products/${encodeURIComponent(slug)}`).pipe(
      map((product) => ({
        ...product,
        images: product.images.map((i) => ({ ...i, url: this.media(i.url)! })),
      })),
    );
  }

  private media(path: string | null): string | null {
    return path ? mediaUrl(path, this.baseUrl) : null;
  }

  private get<T>(path: string, params?: HttpParams): Observable<T> {
    // La pantalla muestra el fallo con su botón de reintento.
    const context = new HttpContext().set(SKIP_ERROR_NOTIFICATION, true);
    return this.http
      .get<ApiResponse<T>>(`${this.baseUrl}/store/${path}`, { params, context })
      .pipe(map((response) => response.data!));
  }
}
