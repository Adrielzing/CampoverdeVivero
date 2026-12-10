import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LocationPicker } from './location-picker';

describe('LocationPicker', () => {
  let fixture: ComponentFixture<LocationPicker>;
  const page = () => fixture.nativeElement as HTMLElement;
  const button = (label: string) =>
    [...page().querySelectorAll('button')].find((b) =>
      (b.getAttribute('aria-label') ?? b.textContent ?? '').includes(label),
    )!;
  const geolocation = (getCurrentPosition: Geolocation['getCurrentPosition']) =>
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

  beforeEach(async () => {
    fixture = TestBed.createComponent(LocationPicker);
    await fixture.whenStable();
  });

  it('starts without a location or a map', () => {
    expect(fixture.componentInstance.location()).toBeNull();
    expect(page().querySelector('[data-map]')).toBeNull();
  });

  it('takes the position of the device and shows it on a map', async () => {
    geolocation((ok) =>
      ok({ coords: { latitude: -2.14567812, longitude: -79.89123449 } } as GeolocationPosition),
    );

    button('Usar mi ubicación').click();
    await fixture.whenStable();

    expect(fixture.componentInstance.location()).toEqual({ lat: -2.145678, lng: -79.891234 });
    expect(page().querySelector('[data-map]')).toBeTruthy();

    button('Quitar ubicación').click();
    await fixture.whenStable();
    expect(fixture.componentInstance.location()).toBeNull();
    expect(page().querySelector('[data-map]')).toBeNull();
  });

  it('offers the map when the position cannot be read', async () => {
    geolocation((_ok, fail) => fail!({ code: 1 } as GeolocationPositionError));

    button('Usar mi ubicación').click();
    await fixture.whenStable();

    expect(page().textContent).toContain('Toca el mapa');
    expect(page().querySelector('[data-map]')).toBeTruthy();
  });
});
