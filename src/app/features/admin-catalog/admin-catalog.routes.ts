import { Routes } from '@angular/router';
import { CategoriesPage } from './pages/categories-page';
import { ProductPage } from './pages/product-page';
import { ProductsPage } from './pages/products-page';

export const ADMIN_CATALOG_ROUTES: Routes = [
  { path: 'products', title: 'Plantas | Campoverde', component: ProductsPage },
  { path: 'products/new', title: 'Nueva planta | Campoverde', component: ProductPage },
  { path: 'products/:id', title: 'Planta | Campoverde', component: ProductPage },
  { path: 'categories', title: 'Categorías | Campoverde', component: CategoriesPage },
];
