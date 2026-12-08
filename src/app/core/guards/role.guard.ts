import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AppRole } from '../constants/roles';
import { AuthService } from '../services/auth.service';

/** Sin roles indicados basta con tener sesión. La API vuelve a comprobarlo en cada petición. */
export function roleGuard(...roles: AppRole[]): CanActivateFn {
  return (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const user = auth.user();

    if (!user) {
      return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    }
    if (user.mustChangePassword) {
      return router.createUrlTree(['/change-password']);
    }
    return roles.length === 0 || auth.hasAnyRole(roles) || router.createUrlTree(['/']);
  };
}
