import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { API_BASE_URL } from '../config/api-config.token';
import { SKIP_ERROR_NOTIFICATION } from '../interceptors/error.interceptor';
import { ApiResponse } from '../models/api-response.model';

export interface StoreInfo {
  whatsAppNumber: string;
  address: string;
  openingHours: string;
}

export type StoreEventType = 'ProductView' | 'AddToCart' | 'WhatsAppClick';

/** Datos públicos de la tienda y registro anónimo de interacciones. */
@Injectable({ providedIn: 'root' })
export class StoreInfoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/store`;
  private readonly silent = { context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true) };

  readonly info = signal<StoreInfo | null>(null);

  load(): void {
    this.http.get<ApiResponse<StoreInfo>>(`${this.url}/settings`, this.silent).subscribe({
      next: (response) => this.info.set(response.data),
      error: () => undefined,
    });
  }

  track(type: StoreEventType, productSlug: string | null = null): void {
    // Si falla, el visitante no se entera: es solo estadística.
    this.http
      .post(`${this.url}/events`, { type, productSlug }, this.silent)
      .subscribe({ error: () => undefined });
  }
}
