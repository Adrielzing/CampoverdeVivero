import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Para la pantalla de cambio de contraseña: exige sesión aunque el cambio esté pendiente. */
export const authGuard: CanActivateFn = () =>
  !!inject(AuthService).user() || inject(Router).createUrlTree(['/login']);
