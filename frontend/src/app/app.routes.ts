import { Routes } from '@angular/router';
import { MainLayout } from '@core/layout/main-layout';

export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'catalog' },
      {
        path: 'catalog',
        title: 'Catálogo | Campoverde',
        loadChildren: () =>
          import('./features/catalog/catalog.routes').then((m) => m.CATALOG_ROUTES),
      },
    ],
  },
  { path: '**', redirectTo: 'catalog' },
];
