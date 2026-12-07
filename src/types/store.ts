export interface UserAccount {
  id: number;
  name: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: UserAccount;
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string;
  product_count: number;
}

export interface ProductVariant {
  id: number;
  sku: string;
  name: string;
  finish_hex: string;
  price_delta: number;
  stock_quantity: number;
}

export interface Product {
  id: number;
  slug: string;
  sku: string;
  name: string;
  category: string;
  category_name: string;
  price: number;
  short_description: string;
  description: string;
  image_url: string;
  material: string;
  dimensions: string;
  origin: string;
  lead_time: string;
  availability_label: string;
  in_stock: boolean;
  featured: boolean;
  variants: ProductVariant[];
}

export interface CartItem {
  id: number;
  product_id: number;
  product_slug: string;
  product_name: string;
  variant_id: number;
  variant_name: string;
  sku: string;
  image_url: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface Cart {
  user_id: number;
  items: CartItem[];
  item_count: number;
  subtotal: number;
  shipping_fee: number;
  free_shipping_threshold: number;
  total: number;
}

export type PaymentMethod = 'CARD' | 'UPI' | 'COD';

export interface PaymentIntentResponse {
  intent_id: string;
  gateway: 'STRIPE' | 'SANDBOX' | 'COD';
  mode: 'live' | 'sandbox';
  amount: number;
  currency: string;
  client_secret: string;
  publishable_note: string;
}

export interface PaymentConfirmPayload {
  intent_id: string;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postal_code: string;
  payment_method: PaymentMethod;
  card_last4?: string;
  card_brand?: string;
  upi_id?: string;
}

export interface OrderItem {
  id: number;
  product_name: string;
  variant_name: string;
  sku: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface Order {
  order_number: string;
  user_id?: number;
  status: 'CONFIRMED' | 'PREPARING' | 'DISPATCHED' | 'DELIVERED';
  status_label: string;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postal_code: string;
  payment_method: PaymentMethod;
  payment_status: 'PAID' | 'COD_PENDING';
  transaction_id: string;
  payment_summary: string;
  subtotal: number;
  shipping_fee: number;
  total: number;
  created_at: string;
  estimated_dispatch: string;
  items: OrderItem[];
}
