export type Level = 'Low' | 'Medium' | 'High';

export interface Category {
  name: string;
  slug: string;
}

export interface ProductSummary {
  name: string;
  slug: string;
  categoryName: string;
  minPrice: number;
  inStock: boolean;
  lowStock: boolean;
  imageUrl: string | null;
}

export interface Variant {
  id: string;
  label: string;
  potDiameterCm: number | null;
  price: number;
  stock: number;
}

export interface Product {
  name: string;
  slug: string;
  description: string;
  categoryName: string;
  light: Level;
  watering: Level;
  variants: Variant[];
  images: { url: string; alt: string }[];
}

export interface ProductFilter {
  search: string;
  category: string;
  page: number;
}
