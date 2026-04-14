import AsyncStorage from '@react-native-async-storage/async-storage';

const CART_KEY = 'grocery_cart';
const BUDGET_KEY = 'grocery_budget';
const GROCERY_LIST_KEY = 'grocery_list';

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface GroceryListItem {
  id: string;
  name: string;
  checked: boolean;
  productId?: string;
}

export async function getCart(): Promise<CartItem[]> {
  const data = await AsyncStorage.getItem(CART_KEY);
  return data ? JSON.parse(data) : [];
}

export async function addToCart(productId: string): Promise<void> {
  const cart = await getCart();
  const existing = cart.find((i) => i.productId === productId);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ productId, quantity: 1 });
  }
  await AsyncStorage.setItem(CART_KEY, JSON.stringify(cart));
}

export async function updateCartQuantity(productId: string, quantity: number): Promise<void> {
  const cart = await getCart();
  if (quantity <= 0) {
    const filtered = cart.filter((i) => i.productId !== productId);
    await AsyncStorage.setItem(CART_KEY, JSON.stringify(filtered));
  } else {
    const item = cart.find((i) => i.productId === productId);
    if (item) item.quantity = quantity;
    await AsyncStorage.setItem(CART_KEY, JSON.stringify(cart));
  }
}

export async function clearCart(): Promise<void> {
  await AsyncStorage.removeItem(CART_KEY);
}

export async function getBudget(): Promise<number | null> {
  const data = await AsyncStorage.getItem(BUDGET_KEY);
  return data ? parseFloat(data) : null;
}

export async function setBudget(amount: number): Promise<void> {
  await AsyncStorage.setItem(BUDGET_KEY, String(amount));
}

export async function getGroceryList(): Promise<GroceryListItem[]> {
  const data = await AsyncStorage.getItem(GROCERY_LIST_KEY);
  return data ? JSON.parse(data) : [];
}

export async function addGroceryItem(name: string, productId?: string): Promise<void> {
  const list = await getGroceryList();
  list.push({ id: Date.now().toString(), name, checked: false, productId });
  await AsyncStorage.setItem(GROCERY_LIST_KEY, JSON.stringify(list));
}

export async function toggleGroceryItem(id: string): Promise<void> {
  const list = await getGroceryList();
  const item = list.find((i) => i.id === id);
  if (item) item.checked = !item.checked;
  await AsyncStorage.setItem(GROCERY_LIST_KEY, JSON.stringify(list));
}

export async function deleteGroceryItem(id: string): Promise<void> {
  const list = await getGroceryList();
  await AsyncStorage.setItem(GROCERY_LIST_KEY, JSON.stringify(list.filter((i) => i.id !== id)));
}

export async function clearCheckedGroceryItems(): Promise<void> {
  const list = await getGroceryList();
  await AsyncStorage.setItem(GROCERY_LIST_KEY, JSON.stringify(list.filter((i) => !i.checked)));
}
