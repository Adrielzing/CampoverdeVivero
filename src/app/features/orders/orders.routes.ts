import { Routes } from '@angular/router';
import { MyOrdersPage } from './pages/my-orders-page';
import { TrackingPage } from './pages/tracking-page';

export const ORDERS_ROUTES: Routes = [
  { path: 'mis-pedidos', title: 'Mis pedidos | Campoverde', component: MyOrdersPage },
  { path: 'pedido/:key', title: 'Tu pedido | Campoverde', component: TrackingPage },
];
