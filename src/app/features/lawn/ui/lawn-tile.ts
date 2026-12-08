import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Un metro cuadrado de césped en vista isométrica, hecho solo con HTML y CSS. */
@Component({
  selector: 'app-lawn-tile',
  templateUrl: './lawn-tile.html',
  styleUrl: './lawn-tile.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LawnTile {
  // Posiciones fijas (sin azar) para que el dibujo sea siempre el mismo.
  protected readonly blades = Array.from({ length: 484 }, (_, i) => {
    const column = i % 22;
    const row = Math.floor(i / 22);
    return {
      x: (column + 0.5 + (((i * 7) % 5) - 2) / 8) * (100 / 22),
      y: (row + 0.5 + (((i * 11) % 5) - 2) / 8) * (100 / 22),
      height: 11 + ((i * 13) % 9),
      tone: (i * 3) % 4,
      lean: ((i * 17) % 31) - 15,
    };
  });
}
