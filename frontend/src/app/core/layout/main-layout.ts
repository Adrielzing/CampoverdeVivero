import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink],
  host: { class: 'block min-h-screen bg-cv-canvas font-body text-cv-text' },
  templateUrl: './main-layout.html',
})
export class MainLayout {}
