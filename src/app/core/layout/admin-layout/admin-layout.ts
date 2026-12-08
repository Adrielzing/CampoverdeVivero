import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Logo } from '@shared/ui/logo';
import { ROLES } from '../../constants/roles';
import { AuthService } from '../../services/auth.service';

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
    const links = [
      { path: '/admin/products', label: 'Plantas' },
      { path: '/admin/categories', label: 'Categorías' },
    ];
    return this.auth.user()?.roles.includes(ROLES.admin)
      ? [...links, { path: '/admin/users', label: 'Usuarios' }]
      : links;
  });

  protected logout(): void {
    this.auth.logout().subscribe();
    this.router.navigate(['/login']);
  }
}
