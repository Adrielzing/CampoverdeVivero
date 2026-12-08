import { Cells, findZones } from './lawn-plan';

/** pool: óvalo dentro de un hueco encerrado. garden: césped ovalado en un rectángulo. */
export interface Shape {
  id: string;
  kind: 'pool' | 'garden';
  row: number;
  column: number;
  rows: number;
  columns: number;
  /** El hueco (pool) o el rectángulo de césped (garden). */
  cells: string[];
}

const parse = (key: string) => key.split(',').map(Number);

function shape(kind: Shape['kind'], cells: string[]): Shape {
  const rows = cells.map((c) => parse(c)[0]);
  const columns = cells.map((c) => parse(c)[1]);
  const row = Math.min(...rows);
  const column = Math.min(...columns);
  const height = Math.max(...rows) - row + 1;
  const width = Math.max(...columns) - column + 1;
  return {
    id: `${kind}:${row}:${column}:${height}:${width}`,
    kind,
    row,
    column,
    rows: height,
    columns: width,
    cells,
  };
}

/** Huecos sin salida hacia afuera y rectángulos que admiten forma ovalada. */
export function findShapes(cells: Cells): Shape[] {
  if (cells.size === 0) return [];
  const all = shape('garden', [...cells]);

  // Todo lo vacío del recuadro que rodea el dibujo, con un metro de margen.
  const empty = new Set<string>();
  for (let row = all.row - 1; row <= all.row + all.rows; row++) {
    for (let column = all.column - 1; column <= all.column + all.columns; column++) {
      if (!cells.has(`${row},${column}`)) empty.add(`${row},${column}`);
    }
  }
  // La región que toca el margen es «afuera»; las demás están encerradas.
  const outside = `${all.row - 1},${all.column - 1}`;
  const holes = findZones(empty)
    .filter((region) => !region.includes(outside))
    .map((region) => shape('pool', region));

  const gardens = findZones(cells)
    .map((zone) => shape('garden', zone))
    .filter((s) => s.rows >= 2 && s.columns >= 2 && s.cells.length === s.rows * s.columns);

  return [...holes, ...gardens];
}

/** El óvalo solo se ofrece donde cabe algo de al menos 2 × 2 metros. */
export const canBeOval = (s: Shape) => s.rows >= 2 && s.columns >= 2;

/**
 * Área (exacta) de la elipse (x-cx)²/a² + (y-cy)²/b² ≤ 1 dentro del cuadro de 1 m
 * que empieza en (x0, y0). Se integra en x el alto cubierto, usando la primitiva
 * de b·√(1-(u/a)²) y partiendo el tramo donde la curva cruza los bordes del cuadro.
 */
export function ellipseCellArea(
  cx: number,
  cy: number,
  a: number,
  b: number,
  x0: number,
  y0: number,
): number {
  const from = Math.max(x0, cx - a);
  const to = Math.min(x0 + 1, cx + a);
  if (to <= from) return 0;

  // También se parte en el centro: ahí la curva puede apenas tocar un borde del cuadro.
  const cuts = [from, to, ...(cx > from && cx < to ? [cx] : [])];
  for (const edge of [y0, y0 + 1]) {
    const d = (edge - cy) / b;
    if (Math.abs(d) >= 1) continue;
    const offset = a * Math.sqrt(1 - d * d);
    cuts.push(...[cx - offset, cx + offset].filter((x) => x > from && x < to));
  }
  cuts.sort((p, q) => p - q);

  const half = (u: number) => b * Math.sqrt(Math.max(0, 1 - (u / a) ** 2));
  const primitive = (u: number) =>
    (u * half(u) + a * b * Math.asin(Math.max(-1, Math.min(1, u / a)))) / 2;

  let area = 0;
  for (let i = 1; i < cuts.length; i++) {
    const [p, q] = [cuts[i - 1], cuts[i]];
    const middle = half((p + q) / 2 - cx);
    if (Math.min(y0 + 1, cy + middle) <= Math.max(y0, cy - middle)) continue;
    const curve = primitive(q - cx) - primitive(p - cx);
    const top = cy + middle < y0 + 1 ? cy * (q - p) + curve : (y0 + 1) * (q - p);
    const bottom = cy - middle > y0 ? cy * (q - p) - curve : y0 * (q - p);
    area += top - bottom;
  }
  return area;
}

/** Longitud del borde: ∫₀^2π √(a²sin²t + b²cos²t) dt, por la regla de Simpson. */
export function ellipsePerimeter(a: number, b: number): number {
  const steps = 360;
  const width = (2 * Math.PI) / steps;
  let sum = 0;
  for (let i = 0; i <= steps; i++) {
    const weight = i === 0 || i === steps ? 1 : i % 2 ? 4 : 2;
    sum += weight * Math.hypot(a * Math.sin(i * width), b * Math.cos(i * width));
  }
  return (sum * width) / 3;
}

const ovalPart = (s: Shape, key: string) => {
  const [row, column] = parse(key);
  const a = s.columns / 2;
  const b = s.rows / 2;
  return ellipseCellArea(s.column + a, s.row + b, a, b, column, row);
};

export const ovalArea = (s: Shape) => (Math.PI * s.rows * s.columns) / 4;

/** Cuánto césped (de 0 a 1 m²) lleva cada cuadro una vez aplicadas las formas. */
export function lawnCoverage(cells: Cells, shapes: readonly Shape[]): Map<string, number> {
  const coverage = new Map([...cells].map((key) => [key, 1]));
  for (const s of shapes) {
    if (s.kind === 'garden') {
      for (const key of s.cells) coverage.set(key, ovalPart(s, key));
      continue;
    }
    // El hueco se cubre de césped y la piscina recorta lo que ocupa.
    for (const key of s.cells) coverage.set(key, 1);
    for (let row = s.row; row < s.row + s.rows; row++) {
      for (let column = s.column; column < s.column + s.columns; column++) {
        const key = `${row},${column}`;
        const covered = coverage.get(key);
        if (covered !== undefined) coverage.set(key, Math.max(0, covered - ovalPart(s, key)));
      }
    }
  }
  for (const [key, covered] of coverage) if (covered < 1e-9) coverage.delete(key);
  return coverage;
}

/** Metros con dos decimales solo cuando hacen falta. */
export const metres = (value: number) => String(Math.round(value * 100) / 100);

export function describeShape(s: Shape): string {
  const name = s.kind === 'pool' ? 'Piscina ovalada' : 'Césped ovalado';
  const edge = ellipsePerimeter(s.columns / 2, s.rows / 2);
  return `${name} de ${s.columns} × ${s.rows} m: ${metres(ovalArea(s))} m², borde ${metres(edge)} m`;
}

/** Metros de césped (total y por zona) y piezas de 1 m² que hacen falta. */
export function measure(cells: Cells, shapes: readonly Shape[]) {
  const coverage = lawnCoverage(cells, shapes);
  const sum = (keys: Iterable<string>) => [...keys].reduce((t, k) => t + coverage.get(k)!, 0);
  const whole = [...coverage.values()].filter((covered) => covered > 1 - 1e-9).length;
  return {
    total: sum(coverage.keys()),
    // Cada cuadro con algo de césped necesita su pieza, aunque haya que recortarla.
    squares: coverage.size,
    whole,
    cut: coverage.size - whole,
    zones: findZones(new Set(coverage.keys()))
      .map(sum)
      .sort((a, b) => b - a),
  };
}
