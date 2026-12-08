import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Logo } from '@shared/ui/logo';
import { CartStore } from '../cart/cart.store';
import { StoreInfoService } from '../store/store-info.service';
import { CartBar } from './cart-bar/cart-bar';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Logo, CartBar],
  host: { class: 'flex min-h-screen flex-col bg-bg font-sans text-text' },
  templateUrl: './main-layout.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MainLayout {
  protected readonly cart = inject(CartStore);
  protected readonly store = inject(StoreInfoService);
  private readonly router = inject(Router);

  constructor() {
    this.store.load();
  }

  protected search(term: string): void {
    this.router.navigate(['/catalog'], { queryParams: { q: term.trim() || null } });
  }
}
