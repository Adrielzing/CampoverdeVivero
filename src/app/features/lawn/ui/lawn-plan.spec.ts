import { findZones, quoteMessage } from './lawn-plan';
import { findShapes } from './lawn-shapes';

describe('lawn plan', () => {
  it('counts separate pieces as separate zones, biggest first', () => {
    // Dos pedazos; tocarse solo por la esquina no los une.
    const zones = findZones(new Set(['0,0', '1,1', '1,2', '2,2']));

    expect(zones.map((z) => z.length)).toEqual([3, 1]);
    expect(findZones(new Set())).toEqual([]);
  });

  it('writes a quote request with metres per zone and a drawing of the shape', () => {
    const message = quoteMessage(new Set(['2,3', '2,4', '3,3', '5,3']));

    expect(message).toContain('4 m²');
    expect(message).toContain('Zona 1: 3 m²');
    expect(message).toContain('Zona 2: 1 m²');
    expect(message).toContain('🟩🟩\n🟩⬜\n⬜⬜\n🟩⬜');
  });

  it('quotes the real surface when there is an oval pool', () => {
    const cells = new Set<string>();
    for (let row = 0; row < 4; row++)
      for (let column = 0; column < 4; column++)
        if (![1, 2].includes(row) || ![1, 2].includes(column)) cells.add(`${row},${column}`);

    const message = quoteMessage(cells, findShapes(cells));

    expect(message).toContain('12.86 m²');
    expect(message).toContain('Piscina ovalada de 2 × 2 m: 3.14 m², borde 6.28 m');
    expect(message).toContain('🟩🟦🟦🟩');
  });

  it('asks for the number of pieces too', () => {
    const cells = new Set(['0,0', '0,1']);

    expect(quoteMessage(cells)).toContain('Pedazos de 1 m²: 2');
  });
});
