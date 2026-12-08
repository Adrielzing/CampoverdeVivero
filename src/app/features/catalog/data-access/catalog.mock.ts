import { Product } from './catalog.models';

/** Datos de ejemplo mientras el backend no exponga el catálogo. */
export const CATALOG_MOCK: Product[] = [
  { id: '1', name: 'Monstera deliciosa', category: 'Interior', price: 18.5, stock: 12 },
  { id: '2', name: 'Lavanda', category: 'Exterior', price: 4.75, stock: 40 },
  { id: '3', name: 'Suculenta echeveria', category: 'Suculentas', price: 2.5, stock: 0 },
];
