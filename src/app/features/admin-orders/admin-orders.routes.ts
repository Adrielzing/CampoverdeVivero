import { Routes } from '@angular/router';
import { OrderPage } from './pages/order-page';
import { OrdersPage } from './pages/orders-page';
import { SalePage } from './pages/sale-page';
import { SettingsPage } from './pages/settings-page';

export const ORDER_ROUTES: Routes = [
  { path: '', title: 'Pedidos | Campoverde', component: OrdersPage },
  { path: ':id', title: 'Pedido | Campoverde', component: OrderPage },
];

export const SALE_ROUTES: Routes = [
  { path: '', title: 'Venta en el local | Campoverde', component: SalePage },
];

export const SETTINGS_ROUTES: Routes = [
  { path: '', title: 'Datos de la tienda | Campoverde', component: SettingsPage },
];
