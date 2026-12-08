import { TestBed } from '@angular/core/testing';
import { CATALOG_MOCK } from '../../data-access/catalog.mock';
import { ProductCard } from './product-card';

describe('ProductCard', () => {
  function render(index: number) {
    const fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput('product', CATALOG_MOCK[index]);
    fixture.detectChanges();
    return fixture;
  }

  it('shows the product and emits it when pressed', () => {
    const fixture = render(0);
    const selected = vi.fn();
    fixture.componentInstance.selected.subscribe(selected);
    const element: HTMLElement = fixture.nativeElement;

    element.querySelector('button')?.click();

    expect(element.textContent).toContain('Monstera deliciosa');
    expect(selected).toHaveBeenCalledWith(CATALOG_MOCK[0]);
  });

  it('disables the button when there is no stock', () => {
    const element: HTMLElement = render(2).nativeElement;

    expect(element.querySelector('button')?.disabled).toBe(true);
    expect(element.textContent).toContain('Agotado');
  });
});
