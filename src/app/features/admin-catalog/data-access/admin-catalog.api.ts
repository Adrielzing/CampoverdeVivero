import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-config.token';
import { ApiResponse } from '@core/models/api-response.model';
import {
  Category,
  Page,
  ProductDetail,
  ProductFilter,
  ProductImage,
  ProductListItem,
  SaveProduct,
  SaveVariant,
  StockMovement,
  StockMovementRequest,
  Variant,
} from './admin-catalog.models';

export const PAGE_SIZE = 20;

@Injectable({ providedIn: 'root' })
export class AdminCatalogApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/admin`;

  categories(): Observable<Category[]> {
    return this.get<Category[]>('categories');
  }

  createCategory(body: Pick<Category, 'name'>, context: HttpContext) {
    return this.post<Category>('categories', body, context);
  }

  updateCategory(id: string, body: Pick<Category, 'name' | 'isActive'>) {
    return this.put<Category>(`categories/${id}`, body);
  }

  products(filter: ProductFilter): Observable<Page<ProductListItem>> {
    let params = new HttpParams().set('page', filter.page).set('pageSize', PAGE_SIZE);
    if (filter.search) params = params.set('search', filter.search);
    if (filter.categoryId) params = params.set('categoryId', filter.categoryId);
    return this.get<Page<ProductListItem>>('products', params);
  }

  product(id: string) {
    return this.get<ProductDetail>(`products/${id}`);
  }

  createProduct(body: SaveProduct, context: HttpContext) {
    return this.post<ProductDetail>('products', body, context);
  }

  updateProduct(id: string, body: SaveProduct) {
    return this.put<ProductDetail>(`products/${id}`, body);
  }

  setActive(id: string, isActive: boolean) {
    return this.put<ProductDetail>(`products/${id}/active`, { isActive });
  }

  addVariant(productId: string, body: SaveVariant, context: HttpContext) {
    return this.post<Variant>(`products/${productId}/variants`, body, context);
  }

  updateVariant(id: string, body: SaveVariant) {
    return this.put<Variant>(`variants/${id}`, body);
  }

  moveStock(variantId: string, body: StockMovementRequest, context: HttpContext) {
    return this.post<unknown>(`variants/${variantId}/stock-movements`, body, context);
  }

  stockHistory(variantId: string) {
    return this.get<StockMovement[]>(`variants/${variantId}/stock-movements`);
  }

  uploadImage(productId: string, file: File, alt: string, context: HttpContext) {
    const form = new FormData();
    form.set('file', file);
    form.set('alt', alt);
    return this.post<ProductImage>(`products/${productId}/images`, form, context);
  }

  removeImage(productId: string, imageId: string) {
    return this.http.delete(`${this.url}/products/${productId}/images/${imageId}`);
  }

  orderImages(productId: string, imageIds: string[]) {
    return this.http.put(`${this.url}/products/${productId}/images/order`, { imageIds });
  }

  private get<T>(path: string, params?: HttpParams): Observable<T> {
    return this.http
      .get<ApiResponse<T>>(`${this.url}/${path}`, { params })
      .pipe(map((r) => r.data!));
  }

  private post<T>(path: string, body: unknown, context: HttpContext): Observable<T> {
    return this.http
      .post<ApiResponse<T>>(`${this.url}/${path}`, body, { context })
      .pipe(map((r) => r?.data as T));
  }

  private put<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .put<ApiResponse<T>>(`${this.url}/${path}`, body)
      .pipe(map((r) => r?.data as T));
  }
}
