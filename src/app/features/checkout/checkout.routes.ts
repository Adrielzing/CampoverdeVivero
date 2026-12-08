import { Routes } from '@angular/router';
import { CartPage } from './pages/cart-page';

export const CHECKOUT_ROUTES: Routes = [
  { path: '', title: 'Tu carrito | Campoverde', component: CartPage },
];
