import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-config.token';
import { AppRole } from '@core/constants/roles';
import { SKIP_ERROR_NOTIFICATION } from '@core/interceptors/error.interceptor';
import { ApiResponse } from '@core/models/api-response.model';

export interface StaffUser {
  id: string;
  email: string;
  fullName: string;
  roles: AppRole[];
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
}

export interface TemporaryCredential {
  user: StaffUser;
  temporaryPassword: string;
}

@Injectable({ providedIn: 'root' })
export class AdminUsersApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/admin/users`;
  private readonly options = { context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true) };

  list(): Observable<StaffUser[]> {
    return this.http.get<ApiResponse<StaffUser[]>>(this.url).pipe(map((r) => r.data!));
  }

  create(body: Pick<StaffUser, 'email' | 'fullName' | 'roles'>) {
    return this.data(
      this.http.post<ApiResponse<TemporaryCredential>>(this.url, body, this.options),
    );
  }

  update(id: string, body: Pick<StaffUser, 'fullName' | 'roles' | 'isActive'>) {
    return this.data(
      this.http.put<ApiResponse<StaffUser>>(`${this.url}/${id}`, body, this.options),
    );
  }

  resetPassword(id: string) {
    return this.data(
      this.http.post<ApiResponse<TemporaryCredential>>(
        `${this.url}/${id}/reset-password`,
        {},
        this.options,
      ),
    );
  }

  private data<T>(request: Observable<ApiResponse<T>>): Observable<T> {
    return request.pipe(map((r) => r.data!));
  }
}
