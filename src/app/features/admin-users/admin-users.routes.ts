import { Routes } from '@angular/router';
import { UsersPage } from './pages/users-page';

export const ADMIN_USERS_ROUTES: Routes = [
  { path: '', title: 'Usuarios | Campoverde', component: UsersPage },
];
