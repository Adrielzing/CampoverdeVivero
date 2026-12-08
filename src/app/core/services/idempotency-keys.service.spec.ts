import { TestBed } from '@angular/core/testing';
import { IdempotencyKeys } from './idempotency-keys.service';

describe('IdempotencyKeys', () => {
  it('reuses the key for the same intent until released', () => {
    const keys = TestBed.inject(IdempotencyKeys);

    const first = keys.keyFor('stock:1');

    expect(keys.keyFor('stock:1')).toBe(first);
    expect(keys.keyFor('stock:2')).not.toBe(first);
    keys.release('stock:1');
    expect(keys.keyFor('stock:1')).not.toBe(first);
  });
});
