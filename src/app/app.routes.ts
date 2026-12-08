import { Routes } from '@angular/router';
import { CATALOG_MANAGERS, ROLES } from '@core/constants/roles';
import { roleGuard } from '@core/guards/role.guard';
import { MainLayout } from '@core/layout/main-layout';

export const routes: Routes = [
  {
    path: 'admin',
    canActivate: [roleGuard(...CATALOG_MANAGERS)],
    loadComponent: () =>
      import('./core/layout/admin-layout/admin-layout').then((m) => m.AdminLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'products' },
      {
        path: 'users',
        canActivate: [roleGuard(ROLES.admin)],
        loadChildren: () => import('./features/admin-users').then((m) => m.ADMIN_USERS_ROUTES),
      },
      {
        path: '',
        loadChildren: () => import('./features/admin-catalog').then((m) => m.ADMIN_CATALOG_ROUTES),
      },
    ],
  },
  {
    path: '',
    component: MainLayout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'catalog' },
      {
        path: '',
        loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
      },
      {
        path: 'cart',
        loadChildren: () => import('./features/checkout').then((m) => m.CHECKOUT_ROUTES),
      },
      {
        path: '',
        loadChildren: () => import('./features/orders').then((m) => m.ORDERS_ROUTES),
      },
      {
        path: 'catalog',
        loadChildren: () =>
          import('./features/catalog/catalog.routes').then((m) => m.CATALOG_ROUTES),
      },
    ],
  },
  { path: '**', redirectTo: 'catalog' },
];
