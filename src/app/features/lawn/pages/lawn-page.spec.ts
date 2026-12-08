import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '@core/config/api-config.token';
import { LawnPage } from './lawn-page';

describe('LawnPage', () => {
  it('unfolds and folds the isometric square metre of lawn', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), { provide: API_BASE_URL, useValue: 'http://api.test' }],
    });
    const fixture = TestBed.createComponent(LawnPage);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const toggle = root.querySelector('button')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(root.querySelector('app-lawn-tile')).toBeNull();

    toggle.click();
    await fixture.whenStable();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(root.querySelector('app-lawn-tile [role="img"]')?.getAttribute('aria-label')).toContain(
      'metro cuadrado',
    );

    toggle.click();
    await fixture.whenStable();
    expect(root.querySelector('app-lawn-tile')).toBeNull();
  });
});
