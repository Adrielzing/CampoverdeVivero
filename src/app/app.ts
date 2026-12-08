import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NotificationHost } from '@core/layout/notification-host/notification-host';

@Component({
  imports: [RouterOutlet, NotificationHost],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {}
