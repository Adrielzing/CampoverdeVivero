import { Routes } from '@angular/router';
import { authGuard } from '@core/guards/auth.guard';
import { ChangePasswordPage } from './pages/change-password-page';
import { LoginPage } from './pages/login-page';

export const AUTH_ROUTES: Routes = [
  { path: 'login', title: 'Ingresar | Campoverde', component: LoginPage },
  {
    path: 'change-password',
    title: 'Cambiar contraseña | Campoverde',
    canActivate: [authGuard],
    component: ChangePasswordPage,
  },
];
