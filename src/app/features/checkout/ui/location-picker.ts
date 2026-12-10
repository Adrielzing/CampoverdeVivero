import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { TrashIcon } from '@shared/ui/trash-icon';
import type * as Leaflet from 'leaflet';
import { GeoPoint } from '../data-access/checkout.store';

/** Centro del mapa mientras no hay un punto marcado (Guayaquil). */
const DEFAULT_CENTER: GeoPoint = { lat: -2.17, lng: -79.92 };

/** Punto de entrega opcional: con la ubicación del equipo o tocando el mapa. */
@Component({
  selector: 'app-location-picker',
  imports: [TrashIcon],
  host: { class: 'flex flex-col gap-2' },
  template: `
    <span class="text-sm font-semibold">Ubicación en el mapa (opcional)</span>
    <div class="flex flex-wrap items-center gap-2">
      <button type="button" class="chip min-h-11" [disabled]="locating()" (click)="useMine()">
        {{ locating() ? 'Buscando…' : 'Usar mi ubicación' }}
      </button>
      @if (!showMap()) {
        <button type="button" class="chip min-h-11" (click)="requested.set(true)">
          Elegir en el mapa
        </button>
      } @else {
        <button
          type="button"
          class="btn-trash ml-auto"
          title="Quitar ubicación"
          aria-label="Quitar ubicación"
          (click)="clear()"
        >
          <app-trash-icon />
        </button>
      }
    </div>
    @if (showMap()) {
      <div animate.enter="fx-in" animate.leave="fx-out">
        <div
          #map
          data-map
          class="relative z-0 h-64 w-full overflow-hidden rounded-base border border-border-strong"
        ></div>
      </div>
    }
    <p class="text-sm text-text-muted" aria-live="polite">{{ status() }}</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LocationPicker {
  readonly location = model<GeoPoint | null>(null);

  protected readonly requested = signal(false);
  protected readonly locating = signal(false);
  private readonly failed = signal(false);
  protected readonly showMap = computed(() => this.requested() || this.location() !== null);
  protected readonly status = computed(() => {
    if (this.failed()) return 'No pudimos leer tu ubicación. Toca el mapa para marcarla.';
    if (this.location()) return 'Listo. Si no es exacto, arrastra el marcador.';
    return this.showMap() ? 'Toca el mapa donde quieres recibir tu pedido.' : '';
  });

  private readonly host = viewChild<ElementRef<HTMLElement>>('map');
  private map?: Leaflet.Map;
  private marker?: Leaflet.Marker;

  constructor() {
    afterRenderEffect(() => {
      const element = this.host()?.nativeElement;
      const point = this.location();
      if (element) untracked(() => void this.draw(element, point));
    });
    inject(DestroyRef).onDestroy(() => this.map?.remove());
  }

  protected useMine(): void {
    this.failed.set(false);
    if (!navigator.geolocation) return this.fail();
    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.locating.set(false);
        this.pick(coords.latitude, coords.longitude);
      },
      () => this.fail(),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  protected clear(): void {
    this.location.set(null);
    this.requested.set(false);
    this.failed.set(false);
  }

  private fail(): void {
    this.locating.set(false);
    this.failed.set(true);
    this.requested.set(true);
  }

  private pick(lat: number, lng: number): void {
    this.failed.set(false);
    this.location.set({ lat: round(lat), lng: round(lng) });
  }

  /** Leaflet se descarga solo cuando alguien abre el mapa. */
  private async draw(element: HTMLElement, point: GeoPoint | null): Promise<void> {
    const module = await import('leaflet');
    const L = (module as unknown as { default?: typeof Leaflet }).default ?? module;
    // Mientras se descargaba, el mapa pudo cerrarse.
    if (this.host()?.nativeElement !== element) return;

    if (this.map?.getContainer() !== element) {
      this.map?.remove();
      this.marker = undefined;
      this.map = L.map(element).setView(point ?? DEFAULT_CENTER, point ? 17 : 12);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap',
      }).addTo(this.map);
      this.map.on('click', (event: Leaflet.LeafletMouseEvent) => {
        const { lat, lng } = event.latlng.wrap();
        this.pick(lat, lng);
      });
    }

    if (!point) return;
    if (!this.marker) {
      this.marker = L.marker(point, {
        draggable: true,
        title: 'Punto de entrega',
        icon: L.divIcon({
          className: '',
          iconSize: [32, 32],
          iconAnchor: [16, 30],
          // Icono «map-pin» de Lucide (licencia ISC).
          html: '<svg viewBox="0 0 24 24" class="size-8 fill-primary stroke-text-inverse drop-shadow-lg" stroke-width="1.5"><path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>',
        }),
      }).addTo(this.map);
      this.marker.on('dragend', () => {
        const { lat, lng } = this.marker!.getLatLng().wrap();
        this.pick(lat, lng);
      });
    }
    this.marker.setLatLng(point);
    this.map.setView(point, Math.max(this.map.getZoom(), 17));
  }
}

/** Seis decimales son unos 10 cm: de sobra para una entrega. */
const round = (value: number) => Math.round(value * 1e6) / 1e6;
