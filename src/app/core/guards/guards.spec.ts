import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  provideRouter,
} from '@angular/router';
import { CurrentUser } from '../models/auth.model';
import { AuthService } from '../services/auth.service';
import { roleGuard } from './role.guard';

describe('roleGuard', () => {
  const user = signal<CurrentUser | null>(null);
  const run = () =>
    TestBed.runInInjectionContext(() =>
      roleGuard('Admin')(
        {} as ActivatedRouteSnapshot,
        { url: '/admin/users' } as RouterStateSnapshot,
      ),
    );
  const asUser = (roles: CurrentUser['roles'], mustChangePassword = false) =>
    user.set({ id: '1', email: 'a@b.test', fullName: 'Ana', roles, mustChangePassword });
  const url = (result: unknown) => TestBed.inject(Router).serializeUrl(result as never);

  beforeEach(() => {
    user.set(null);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            user,
            hasAnyRole: (roles: string[]) => !!user()?.roles.some((r) => roles.includes(r)),
          },
        },
      ],
    });
  });

  it('sends an anonymous visitor to login, remembering the page', () => {
    expect(url(run())).toBe('/login?returnUrl=%2Fadmin%2Fusers');
  });

  it('redirects a user without the role', () => {
    asUser(['Sales']);

    expect(url(run())).toBe('/');
  });

  it('forces the password change before anything else', () => {
    asUser(['Admin'], true);

    expect(url(run())).toBe('/change-password');
  });

  it('lets the role in', () => {
    asUser(['Admin']);

    expect(run()).toBe(true);
  });
});
