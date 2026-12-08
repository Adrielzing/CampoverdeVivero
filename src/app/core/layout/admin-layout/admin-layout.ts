import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Logo } from '@shared/ui/logo';
import { CATALOG_MANAGERS, ORDER_MANAGERS, ROLES } from '../../constants/roles';
import { AuthService } from '../../services/auth.service';

const LINKS = [
  { path: '/admin/orders', label: 'Pedidos', roles: ORDER_MANAGERS },
  { path: '/admin/sales', label: 'Venta en local', roles: ORDER_MANAGERS },
  { path: '/admin/products', label: 'Plantas', roles: CATALOG_MANAGERS },
  { path: '/admin/categories', label: 'Categorías', roles: CATALOG_MANAGERS },
  { path: '/admin/users', label: 'Usuarios', roles: [ROLES.admin] },
  { path: '/admin/settings', label: 'Tienda', roles: [ROLES.admin] },
];

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Logo],
  host: { class: 'block min-h-screen bg-bg font-sans text-text' },
  templateUrl: './admin-layout.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLayout {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly links = computed(() => {
    const roles = this.auth.user()?.roles ?? [];
    return LINKS.filter((link) => link.roles.some((role) => roles.includes(role)));
  });

  protected logout(): void {
    this.auth.logout().subscribe();
    this.router.navigate(['/login']);
  }
}
