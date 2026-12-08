import {
  ellipseCellArea,
  ellipsePerimeter,
  findShapes,
  lawnCoverage,
  measure,
} from './lawn-shapes';

const block = (rows: number, columns: number, skip: string[] = []) =>
  new Set(
    Array.from(
      { length: rows * columns },
      (_, i) => `${Math.floor(i / columns)},${i % columns}`,
    ).filter((key) => !skip.includes(key)),
  );
const total = (coverage: Map<string, number>) => [...coverage.values()].reduce((a, b) => a + b, 0);

describe('lawn shapes', () => {
  const ring = block(4, 4, ['1,1', '1,2', '2,1', '2,2']);

  it('finds enclosed gaps, but not notches open to the outside', () => {
    const [hole, ...others] = findShapes(ring).filter((s) => s.kind === 'pool');

    expect(others).toEqual([]);
    expect(hole.cells.sort()).toEqual(['1,1', '1,2', '2,1', '2,2']);
    expect(findShapes(block(3, 3, ['0,1', '1,1'])).filter((s) => s.kind === 'pool')).toEqual([]);
    // Rodeado en diagonal también es un hueco encerrado.
    expect(findShapes(new Set(['0,1', '1,0', '1,2', '2,1'])).map((s) => s.cells)).toEqual([
      ['1,1'],
    ]);
  });

  it('offers an oval garden only for full rectangles of at least 2 by 2', () => {
    expect(findShapes(block(2, 4)).map((s) => s.kind)).toEqual(['garden']);
    expect(findShapes(block(1, 5))).toEqual([]);
    expect(findShapes(block(3, 3, ['0,0']))).toEqual([]);
  });

  it('integrates the part of each square that a curve covers', () => {
    // Círculo de radio 1 centrado en (1,1): cada cuadro tiene un cuarto.
    expect(ellipseCellArea(1, 1, 1, 1, 0, 0)).toBeCloseTo(Math.PI / 4, 9);
    // La suma de los cuadros es el área de toda la elipse.
    let sum = 0;
    for (let x = 0; x < 5; x++)
      for (let y = 0; y < 3; y++) sum += ellipseCellArea(2.5, 1.5, 2.5, 1.5, x, y);
    expect(sum).toBeCloseTo(Math.PI * 2.5 * 1.5, 9);
    expect(ellipseCellArea(2, 2, 2, 2, 1, 1)).toBeCloseTo(1, 9);
  });

  it('measures the curved edge', () => {
    expect(ellipsePerimeter(1, 1)).toBeCloseTo(2 * Math.PI, 6);
    expect(ellipsePerimeter(2, 1)).toBeCloseTo(9.688448, 5);
  });

  it('takes the pool out of the lawn, and rounds off an oval garden', () => {
    const [pool] = findShapes(ring);
    expect(total(lawnCoverage(ring, [pool]))).toBeCloseTo(16 - Math.PI, 9);

    const rectangle = block(2, 4);
    expect(total(lawnCoverage(rectangle, findShapes(rectangle)))).toBeCloseTo(Math.PI * 2, 9);

    expect(total(lawnCoverage(ring, []))).toBe(12);
  });

  it('counts the 1 m² pieces to buy, whole and to be cut', () => {
    // Una curva obliga a usar la pieza entera aunque solo cubra una parte.
    expect(measure(ring, findShapes(ring))).toMatchObject({ squares: 16, whole: 12, cut: 4 });
    expect(measure(ring, [])).toMatchObject({ squares: 12, whole: 12, cut: 0 });
  });
});
