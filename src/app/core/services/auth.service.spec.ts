import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../config/api-config.token';
import { AuthService } from './auth.service';

const API = 'http://api.test/api/v1';

describe('AuthService with blocked storage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('lets the store start and a person sign in', () => {
    for (const method of ['getItem', 'setItem', 'removeItem'] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error('blocked');
      });
    }
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: API },
      ],
    });
    const auth = TestBed.inject(AuthService);
    let started = false;

    auth.restore().subscribe(() => (started = true));
    auth.login('a@b.test', 'x').subscribe();
    TestBed.inject(HttpTestingController)
      .expectOne(`${API}/auth/login`)
      .flush({ data: { accessToken: 't', user: { fullName: 'Ana', roles: ['Admin'] } } });

    expect(started).toBe(true);
    expect(auth.user()?.fullName).toBe('Ana');
    auth.logout().subscribe();
    expect(auth.user()).toBeNull();
  });
});
