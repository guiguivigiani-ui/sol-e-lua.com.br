export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  description: string;
  composition: string;
  price: number;
  promoPrice?: number | null;
  image: string;
  sizes: string[];
  colors: ProductColor[];
  stockBySize: Record<string, number>;
  soldCount: number;
  isNew?: boolean;
  createdAt: number;
}

export interface CartItem {
  key: string; // `${productId}__${size}__${colorName}`
  productId: string;
  name: string;
  sku: string;
  image: string;
  size: string;
  colorName: string;
  colorHex: string;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
}

export type PaymentMethod = 'pix' | 'credito' | 'debito' | 'boleto';

export type OrderStatus = 'aguardando' | 'pago' | 'enviado' | 'entregue' | 'cancelado';

export interface CustomerAddress {
  cep: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  cityState: string;
}

export interface Order {
  id: string;
  number: number;
  createdAt: number;
  status: OrderStatus;
  stockRestored?: boolean;
  customer: {
    name: string;
    phone: string;
    email?: string;
  };
  address: CustomerAddress;
  items: CartItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shipping: number;
  total: number;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface Coupon {
  code: string;
  percent: number;
}

export interface ThemePalette {
  id: string;
  label: string;
  bg: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  fg: string;
  muted: string;
  accent: string;
  accentFg: string;
}

export interface StoreSettings {
  storeName: string;
  storeTagline: string;
  whatsapp: string;
  pixKey: string;
  pixHolder: string;
  fixedShipping: number;
  freeShippingThreshold: number;
  coupons: Coupon[];
  pin: string;
  themeId: string;
  customBg?: string;
  customAccent?: string;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  products: Product[];
  orders: Order[];
  settings: StoreSettings;
}

export type SortOption = 'novidades' | 'mais_vendidos' | 'menor_preco' | 'maior_preco';
