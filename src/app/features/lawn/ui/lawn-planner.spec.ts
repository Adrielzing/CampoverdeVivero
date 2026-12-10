import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '@core/config/api-config.token';
import { StoreInfoService } from '@core/store/store-info.service';
import { LawnPlanner } from './lawn-planner';

describe('LawnPlanner', () => {
  let fixture: ComponentFixture<LawnPlanner>;
  const root = () => fixture.nativeElement as HTMLElement;
  const text = () => root().textContent ?? '';
  const tile = (row: number, column: number) =>
    root().querySelector<HTMLButtonElement>(`[aria-label="Fila ${row}, columna ${column}"]`)!;
  const button = (label: string) =>
    [...root().querySelectorAll('button')].find(
      (b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === label,
    )!;
  const link = () => root().querySelector<HTMLAnchorElement>('a[href^="https://wa.me/"]');

  async function create(): Promise<void> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), { provide: API_BASE_URL, useValue: 'http://api.test' }],
    });
    TestBed.inject(StoreInfoService).info.set({
      whatsAppNumber: '593999999999',
      address: '',
      openingHours: '',
    });
    fixture = TestBed.createComponent(LawnPlanner);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    localStorage.clear();
    await create();
  });

  it('adds and removes square metres and offers the quote by WhatsApp', async () => {
    expect(link()).toBeNull();

    tile(1, 1).click();
    tile(1, 2).click();
    tile(4, 4).click();
    await fixture.whenStable();

    expect(tile(1, 1).getAttribute('aria-pressed')).toBe('true');
    expect(text()).toContain('3 m²');
    expect(text()).toContain('Zona 2: 1 m²');
    expect(decodeURIComponent(link()!.href)).toContain('3 m²');

    tile(4, 4).click();
    await fixture.whenStable();
    expect(text()).not.toContain('Zona 2');
  });

  it('keeps the drawing after leaving the page and can start over', async () => {
    tile(2, 2).click();
    await create();
    expect(tile(2, 2).getAttribute('aria-pressed')).toBe('true');

    button('Borrar todo').click();
    await fixture.whenStable();
    expect(tile(2, 2).getAttribute('aria-pressed')).toBe('false');
    expect(link()).toBeNull();
  });

  it('counts only what fits in the chosen ground, without losing the rest', async () => {
    button('10 × 10').click();
    await fixture.whenStable();
    tile(10, 10).click();

    button('6 × 6').click();
    await fixture.whenStable();
    expect(link()).toBeNull();

    button('10 × 10').click();
    await fixture.whenStable();
    expect(tile(10, 10).getAttribute('aria-pressed')).toBe('true');
  });

  const ringCells = () => {
    for (let row = 1; row <= 4; row++)
      for (let column = 1; column <= 4; column++)
        if (![2, 3].includes(row) || ![2, 3].includes(column)) tile(row, column).click();
  };

  it('suggests filling an enclosed gap', async () => {
    ringCells();
    await fixture.whenStable();

    button('Rellenar 4 m²').click();
    await fixture.whenStable();

    expect(tile(2, 2).getAttribute('aria-pressed')).toBe('true');
    expect(text()).toContain('16 m²');
  });

  it('turns the gap into an oval pool, remembers it and lets it be removed', async () => {
    ringCells();
    await fixture.whenStable();
    button('Piscina ovalada').click();
    await fixture.whenStable();
    expect(text()).toContain('12.86 m²');
    expect(text()).toContain('borde 6.28 m');

    await create();
    expect(text()).toContain('12.86 m²');

    button('Quitar óvalo').click();
    await fixture.whenStable();
    // El aviso vuelve a ofrecer la piscina, así que se mira solo el resumen.
    const summary = root().querySelector('.card')!.textContent!;
    expect(summary).not.toContain('12.86');
    expect(summary).toContain('12 m²');
  });

  it('gives a rectangle an oval shape and drops it when the drawing changes', async () => {
    for (const column of [1, 2, 3, 4]) for (const row of [1, 2]) tile(row, column).click();
    await fixture.whenStable();
    button('Dar forma ovalada').click();
    await fixture.whenStable();
    expect(text()).toContain('6.28 m²');

    tile(1, 1).click();
    await fixture.whenStable();
    expect(text()).toContain('7 m²');
    expect(button('Quitar óvalo')).toBeUndefined();
  });

  it('lets a suggestion be closed', async () => {
    ringCells();
    await fixture.whenStable();

    root().querySelector<HTMLButtonElement>('[aria-label="Cerrar sugerencia"]')!.click();
    await fixture.whenStable();

    expect(button('Rellenar 4 m²')).toBeUndefined();
  });

  it('says what each suggestion would need before choosing it', async () => {
    ringCells();
    await fixture.whenStable();
    const tip = root().querySelector('[aria-label="Sugerencia"]')!.textContent!;

    expect(tip).toContain('Total 16 m² · 16 pedazos');
    expect(tip).toContain('Total 12.86 m² · 16 pedazos');

    button('Piscina ovalada').click();
    await fixture.whenStable();
    const needs = root().querySelector('[aria-label="Qué necesitas"]')!.textContent!;
    expect(needs).toContain('16 pedazos de 1 m²');
    expect(needs).toContain('12 enteros y 4 para recortar');
    expect(needs).toContain('3.14 m²');
  });
});
