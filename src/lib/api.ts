import type {
  AuthResponse,
  Cart,
  Category,
  Order,
  PaymentConfirmPayload,
  PaymentIntentResponse,
  PaymentMethod,
  Product,
  UserAccount,
} from '../types/store';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

// Kept strictly in JS memory (never localStorage/sessionStorage) per secure token handling
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof data?.detail === 'string' ? data.detail : 'Request failed. Please try again.';
    throw new Error(message);
  }
  return data as T;
}

export function registerAccount(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/register/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginAccount(payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/login/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchCurrentUser(): Promise<{ user: UserAccount }> {
  return apiRequest<{ user: UserAccount }>('/api/auth/me/');
}

export function fetchCategories(): Promise<Category[]> {
  return apiRequest<Category[]>('/api/categories/');
}

export function fetchProducts(params: {
  category?: string;
  search?: string;
  ordering?: string;
}): Promise<Product[]> {
  const query = new URLSearchParams();
  if (params.category && params.category !== 'all') query.set('category', params.category);
  if (params.search && params.search.trim()) query.set('search', params.search.trim());
  if (params.ordering) query.set('ordering', params.ordering);
  const qs = query.toString();
  return apiRequest<Product[]>(`/api/products/${qs ? `?${qs}` : ''}`);
}

export function fetchProductBySlug(slug: string): Promise<Product> {
  return apiRequest<Product>(`/api/products/${encodeURIComponent(slug)}/`);
}

export function fetchCart(): Promise<Cart> {
  return apiRequest<Cart>('/api/cart/');
}

export function addCartItem(productId: number, variantId: number, quantity = 1): Promise<Cart> {
  return apiRequest<Cart>('/api/cart/', {
    method: 'POST',
    body: JSON.stringify({ product_id: productId, variant_id: variantId, quantity }),
  });
}

export function updateCartItemQty(itemId: number, quantity: number): Promise<Cart> {
  return apiRequest<Cart>(`/api/cart/items/${itemId}/`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  });
}

export function deleteCartItem(itemId: number): Promise<Cart> {
  return apiRequest<Cart>(`/api/cart/items/${itemId}/`, {
    method: 'DELETE',
  });
}

export function createPaymentIntent(paymentMethod: PaymentMethod): Promise<PaymentIntentResponse> {
  return apiRequest<PaymentIntentResponse>('/api/payments/create-intent/', {
    method: 'POST',
    body: JSON.stringify({ payment_method: paymentMethod }),
  });
}

export function confirmPaymentAndOrder(payload: PaymentConfirmPayload): Promise<Order> {
  return apiRequest<Order>('/api/payments/confirm/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchUserOrders(): Promise<Order[]> {
  return apiRequest<Order[]>('/api/orders/');
}

export function lookupOrder(orderNumber: string): Promise<Order> {
  const clean = orderNumber.trim().replace(/^#/, '');
  return apiRequest<Order>(`/api/orders/${encodeURIComponent(clean)}/`);
}
