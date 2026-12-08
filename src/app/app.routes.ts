import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { CATALOG_MANAGERS, ORDER_MANAGERS, ROLES, STAFF_ROLES } from '@core/constants/roles';
import { roleGuard } from '@core/guards/role.guard';
import { MainLayout } from '@core/layout/main-layout';
import { AuthService } from '@core/services/auth.service';

export const routes: Routes = [
  {
    path: 'admin',
    canActivate: [roleGuard(...STAFF_ROLES)],
    loadComponent: () =>
      import('./core/layout/admin-layout/admin-layout').then((m) => m.AdminLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: () =>
          inject(AuthService).hasAnyRole(CATALOG_MANAGERS) ? 'products' : 'orders',
      },
      {
        path: 'orders',
        canActivate: [roleGuard(...ORDER_MANAGERS)],
        loadChildren: () => import('./features/admin-orders').then((m) => m.ORDER_ROUTES),
      },
      {
        path: 'sales',
        canActivate: [roleGuard(...ORDER_MANAGERS)],
        loadChildren: () => import('./features/admin-orders').then((m) => m.SALE_ROUTES),
      },
      {
        path: 'settings',
        canActivate: [roleGuard(ROLES.admin)],
        loadChildren: () => import('./features/admin-orders').then((m) => m.SETTINGS_ROUTES),
      },
      {
        path: 'users',
        canActivate: [roleGuard(ROLES.admin)],
        loadChildren: () => import('./features/admin-users').then((m) => m.ADMIN_USERS_ROUTES),
      },
      {
        path: '',
        canActivate: [roleGuard(...CATALOG_MANAGERS)],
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
        path: 'cesped',
        loadChildren: () => import('./features/lawn').then((m) => m.LAWN_ROUTES),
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
