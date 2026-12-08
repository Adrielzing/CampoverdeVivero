import { TestBed } from '@angular/core/testing';
import { StockPanel } from './stock-panel';

describe('StockPanel', () => {
  const variant = {
    id: 'v1',
    label: 'Mediana',
    potDiameterCm: 14,
    price: 8.5,
    stock: 3,
    isActive: true,
  };

  it('shows the server message next to the field and clears the form after a save', async () => {
    const fixture = TestBed.createComponent(StockPanel);
    fixture.componentRef.setInput('variant', variant);
    fixture.componentRef.setInput('savedCount', 0);
    await fixture.whenStable();
    const quantity = fixture.nativeElement.querySelector(
      'input[name="quantity"]',
    ) as HTMLInputElement;
    quantity.value = '5';
    quantity.dispatchEvent(new Event('input'));

    fixture.componentRef.setInput('error', {
      field: 'quantity',
      message: 'No hay stock suficiente.',
    });
    await fixture.whenStable();
    expect(quantity.closest('label')!.textContent).toContain('No hay stock suficiente.');
    expect(quantity.value).toBe('5');

    fixture.componentRef.setInput('savedCount', 1);
    await fixture.whenStable();
    expect(quantity.value).toBe('');
  });
});
