import { Injectable } from '@angular/core';

/**
 * Una clave por intención (p. ej. «ingreso de stock del tamaño X»). Se conserva mientras no se sepa
 * si el servidor la procesó, así un reintento no duplica la operación.
 */
@Injectable({ providedIn: 'root' })
export class IdempotencyKeys {
  private readonly keys = new Map<string, string>();

  keyFor(intent: string): string {
    let key = this.keys.get(intent);
    if (!key) {
      key = crypto.randomUUID();
      this.keys.set(intent, key);
    }
    return key;
  }

  release(intent: string): void {
    this.keys.delete(intent);
  }
}
