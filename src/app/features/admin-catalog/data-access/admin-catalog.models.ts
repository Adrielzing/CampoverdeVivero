export type LightLevel = 'Low' | 'Medium' | 'High';
export type WateringLevel = 'Low' | 'Medium' | 'High';
export type ManualStockReason = 'Intake' | 'Adjustment';
export type StockReason = ManualStockReason | 'Sale' | 'Return';

export const LEVEL_LABELS: Record<LightLevel, string> = {
  Low: 'Baja',
  Medium: 'Media',
  High: 'Alta',
};
export const LEVELS = Object.keys(LEVEL_LABELS) as LightLevel[];

export const REASON_LABELS: Record<StockReason, string> = {
  Intake: 'Ingreso',
  Adjustment: 'Ajuste',
  Sale: 'Venta',
  Return: 'Devolución',
};

export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export const MAX_IMAGES = 6;

export interface Category {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

export interface ProductListItem {
  id: string;
  name: string;
  slug: string;
  categoryName: string;
  isActive: boolean;
  totalStock: number;
  minPrice: number | null;
  imageUrl: string | null;
}

export interface Page<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}

export interface Variant {
  id: string;
  label: string;
  potDiameterCm: number | null;
  price: number;
  stock: number;
  isActive: boolean;
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  sortOrder: number;
}

export interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  light: LightLevel;
  watering: WateringLevel;
  isActive: boolean;
  variants: Variant[];
  images: ProductImage[];
}

export type SaveProduct = Pick<
  ProductDetail,
  'name' | 'description' | 'categoryId' | 'light' | 'watering'
>;
export type SaveVariant = Pick<Variant, 'label' | 'potDiameterCm' | 'price' | 'isActive'>;

export interface StockMovementRequest {
  quantity: number;
  reason: ManualStockReason;
  note: string | null;
}

export interface StockMovement {
  id: string;
  quantity: number;
  reason: StockReason;
  note: string | null;
  userName: string;
  createdAt: string;
}

export interface ProductFilter {
  search: string;
  categoryId: string;
  page: number;
}

/** Error de una operación, ubicado en un campo del formulario cuando se sabe cuál. */
export interface FormError {
  field: string | null;
  message: string;
}
