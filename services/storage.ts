import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import { Product, ProductInput } from '@/types/product';

const PRODUCTS_KEY = 'grocery_products';
const ADMIN_PIN_KEY = 'admin_pin';
const DEFAULT_ADMIN_PIN = 'admin123';

export async function getAdminPin(): Promise<string> {
  const pin = await AsyncStorage.getItem(ADMIN_PIN_KEY);
  return pin ?? DEFAULT_ADMIN_PIN;
}

export async function verifyAdminPin(input: string): Promise<boolean> {
  const pin = await getAdminPin();
  return input === pin;
}

export async function getAllProducts(): Promise<Product[]> {
  const data = await AsyncStorage.getItem(PRODUCTS_KEY);
  if (!data) return [];
  return JSON.parse(data) as Product[];
}

export async function getProductById(id: string): Promise<Product | null> {
  const products = await getAllProducts();
  return products.find((p) => p.id === id) ?? null;
}

export async function getProductByBarcode(barcode: string): Promise<Product | null> {
  const products = await getAllProducts();
  return products.find((p) => p.barcode === barcode) ?? null;
}

export async function saveProduct(input: ProductInput): Promise<Product> {
  const products = await getAllProducts();
  const now = new Date().toISOString();
  const product: Product = {
    ...input,
    id: Date.now().toString(),
    createdAt: now,
    updatedAt: now,
  };
  products.push(product);
  await AsyncStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
  return product;
}

export async function updateProduct(id: string, input: Partial<ProductInput>): Promise<Product> {
  const products = await getAllProducts();
  const idx = products.findIndex((p) => p.id === id);
  if (idx === -1) throw new Error('Product not found');
  const updated: Product = {
    ...products[idx],
    ...input,
    updatedAt: new Date().toISOString(),
  };
  products[idx] = updated;
  await AsyncStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
  return updated;
}

export async function deleteProduct(id: string): Promise<void> {
  const products = await getAllProducts();
  const product = products.find((p) => p.id === id);
  if (product?.imageUri) {
    try {
      const file = new File(product.imageUri);
      if (file.exists) file.delete();
    } catch {
      // зураг устгах чадахгүй ч үргэлжлүүлнэ
    }
  }
  const filtered = products.filter((p) => p.id !== id);
  await AsyncStorage.setItem(PRODUCTS_KEY, JSON.stringify(filtered));
}

export async function saveImageToLocal(uri: string): Promise<string> {
  const filename = `product_${Date.now()}.jpg`;
  const dest = new File(Paths.document, filename);
  const source = new File(uri);
  source.copy(dest);
  return dest.uri;
}
