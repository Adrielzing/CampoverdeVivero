import { Routes } from '@angular/router';

import { CatalogPage } from './pages/catalog-page';
import { ProductPage } from './pages/product-page';

export const CATALOG_ROUTES: Routes = [
  { path: '', title: 'Plantas | Campoverde', component: CatalogPage },
  { path: ':slug', component: ProductPage },
];
