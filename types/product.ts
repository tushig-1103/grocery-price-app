export interface Product {
  id: string;
  barcode: string;
  name: string;
  price: number;
  unit: string;
  category: string;
  description: string;
  imageUri?: string;
  createdAt: string;
  updatedAt: string;
}

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;
