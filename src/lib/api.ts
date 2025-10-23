import { products as localProducts } from '@/data/products';

const BACKEND = import.meta.env.VITE_BACKEND_URL || '';

export async function fetchProducts() {
  if (!BACKEND) return localProducts;
  try {
    const res = await fetch(`${BACKEND.replace(/\/$/, '')}/api/products`);
    if (!res.ok) throw new Error('Bad response');
    const data = await res.json();
    // assume data is array of products
    return data;
  } catch (e) {
    console.warn('Falling back to local products:', e.message);
    return localProducts;
  }
}
