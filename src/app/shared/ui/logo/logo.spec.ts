import { TestBed } from '@angular/core/testing';
import { Logo } from './logo';

describe('Logo', () => {
  function render(inputs: Record<string, unknown> = {}): SVGElement {
    const fixture = TestBed.createComponent(Logo);
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('svg');
  }

  it('renders the horizontal lockup with an accessible name', () => {
    const svg = render();

    expect(svg.getAttribute('viewBox')).toBe('0 0 688 256');
    expect(svg.getAttribute('aria-label')).toBe('Vivero Campoverde');
    expect(svg.querySelectorAll('path')).toHaveLength(6);
  });

  it('renders only the simplified symbol when compact', () => {
    const svg = render({ layout: 'symbol', compact: true });

    expect(svg.getAttribute('viewBox')).toBe('0 0 256 256');
    expect(svg.querySelectorAll('path')).toHaveLength(3);
  });

  it('masks the overlapping layers in one ink', () => {
    const svg = render({ variant: 'mono', layout: 'symbol' });

    expect(svg.querySelectorAll('mask')).toHaveLength(3);
  });
});
