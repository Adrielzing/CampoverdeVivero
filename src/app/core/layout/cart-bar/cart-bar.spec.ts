import { provideHttpClient } from '@angular/common/http';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { API_BASE_URL } from '../../config/api-config.token';
import { CartStore } from '../../cart/cart.store';
import { CartBar } from './cart-bar';

@Component({ template: '' })
class Blank {}

describe('CartBar', () => {
  let fixture: ComponentFixture<CartBar>;
  let cart: CartStore;
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  const button = (label: string) =>
    [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find((b) =>
      (b.getAttribute('aria-label') ?? b.textContent ?? '').includes(label),
    )!;
  const add = () =>
    cart.add(
      {
        variantId: 'v1',
        productSlug: 'albahaca',
        productName: 'Albahaca',
        variantLabel: 'Pequeña',
        price: 2.5,
        stock: 5,
        imageUrl: null,
      },
      2,
    );

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideRouter([
          { path: 'catalog', component: Blank },
          { path: 'cart', component: Blank },
        ]),
        { provide: API_BASE_URL, useValue: 'http://api.test' },
      ],
    });
    cart = TestBed.inject(CartStore);
    await TestBed.inject(Router).navigateByUrl('/catalog');
    fixture = TestBed.createComponent(CartBar);
    await fixture.whenStable();
  });

  it('stays out of the way with an empty cart', () => {
    expect(text().trim()).toBe('');
  });

  it('shows what is being ordered and lets the customer remove it', async () => {
    add();
    await fixture.whenStable();
    expect(text()).toContain('Tu pedido (2)');
    expect(text()).toContain('$5.00');
    expect(text()).not.toContain('Albahaca');

    button('Ver tu pedido').click();
    await fixture.whenStable();
    expect(text()).toContain('Albahaca');
    expect(text()).toContain('2 productos');
    expect(text()).toContain('Pequeña');

    button('Más Albahaca').click();
    await fixture.whenStable();
    expect(text()).toContain('$7.50');

    button('Ocultar tu pedido').click();
    await fixture.whenStable();
    expect(button('Ver tu pedido')).toBeTruthy();
    button('Ver tu pedido').click();
    await fixture.whenStable();

    button('Quitar Albahaca').click();
    await fixture.whenStable();
    expect(cart.count()).toBe(0);
    expect(text().trim()).toBe('');
  });

  it('hides on the cart page, where everything is already listed', async () => {
    add();
    await TestBed.inject(Router).navigateByUrl('/cart');
    await fixture.whenStable();
    expect(text().trim()).toBe('');
  });
});
