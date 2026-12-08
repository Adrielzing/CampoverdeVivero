import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-config.token';
import { ApiResponse } from '@core/models/api-response.model';
import { environment } from '@env/environment';
import { map, Observable, of } from 'rxjs';
import { CATALOG_MOCK } from './catalog.mock';
import { Product } from './catalog.models';

@Injectable({ providedIn: 'root' })
export class CatalogApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  getProducts(): Observable<Product[]> {
    if (environment.enableMockData) return of(CATALOG_MOCK);

    return this.http
      .get<ApiResponse<Product[]>>(`${this.baseUrl}/products`)
      .pipe(map((response) => response.data ?? []));
  }
}
