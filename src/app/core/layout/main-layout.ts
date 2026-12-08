import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Logo } from '@shared/ui/logo';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, Logo],
  host: { class: 'block min-h-screen bg-bg font-sans text-text' },
  templateUrl: './main-layout.html',
})
export class MainLayout {}
