import { Shape, describeShape, measure, metres } from './lawn-shapes';

/** Una casilla es un metro cuadrado, identificado como «fila,columna». */
export type Cells = ReadonlySet<string>;

/** Pedazos separados: casillas unidas por un lado (la esquina no cuenta). */
export function findZones(cells: Cells): string[][] {
  const pending = new Set(cells);
  const zones: string[][] = [];
  for (const start of cells) {
    if (!pending.delete(start)) continue;
    const zone = [start];
    // La zona crece mientras se recorre: cada vecino nuevo también se revisa.
    for (const cell of zone) {
      const [row, column] = cell.split(',').map(Number);
      for (const next of [
        `${row - 1},${column}`,
        `${row + 1},${column}`,
        `${row},${column - 1}`,
        `${row},${column + 1}`,
      ]) {
        if (pending.delete(next)) zone.push(next);
      }
    }
    zones.push(zone);
  }
  return zones.sort((a, b) => b.length - a.length);
}

export function quoteMessage(cells: Cells, shapes: readonly Shape[] = []): string {
  const { total, squares, whole, cut, zones } = measure(cells, shapes);
  const water = new Set(shapes.filter((s) => s.kind === 'pool').flatMap((s) => s.cells));
  const points = [...cells].map((c) => c.split(',').map(Number));
  const rows = points.map(([row]) => row);
  const columns = points.map(([, column]) => column);
  const drawing: string[] = [];
  for (let row = Math.min(...rows); row <= Math.max(...rows); row++) {
    let line = '';
    for (let column = Math.min(...columns); column <= Math.max(...columns); column++) {
      const key = `${row},${column}`;
      line += water.has(key) ? '🟦' : cells.has(key) ? '🟩' : '⬜';
    }
    drawing.push(line);
  }
  const curved = shapes.length ? ' (superficie real)' : '';
  const trimmed = cut ? ` (${whole} enteros y ${cut} para recortar)` : '';
  return [
    `Hola, quiero cotizar césped: ${metres(total)} m²${curved}.`,
    `Pedazos de 1 m²: ${squares}${trimmed}`,
    ...zones.map((area, i) => `Zona ${i + 1}: ${metres(area)} m²`),
    ...shapes.map(describeShape),
    '',
    'Así es mi espacio (cada cuadro es 1 m²):',
    ...drawing,
  ].join('\n');
}
