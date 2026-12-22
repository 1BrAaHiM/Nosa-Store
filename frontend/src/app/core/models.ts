export type Lang = 'en' | 'ar';

export interface Category {
  id: number;
  slug: string;
  nameEn: string;
  nameAr: string;
  sortOrder: number;
  productCount: number;
}

export interface Product {
  id: number;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  price: number;
  oldPrice: number | null;
  categoryId: number;
  categorySlug: string;
  sizes: string[];
  colors: string[];
  stock: number;
  isFeatured: boolean;
  isActive: boolean;
  images: string[];
  createdAt: string;
}

export interface ProductUpsert {
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  price: number;
  oldPrice: number | null;
  categoryId: number;
  sizes: string[];
  colors: string[];
  stock: number;
  isFeatured: boolean;
  isActive: boolean;
  images: string[];
}

export interface CategoryUpsert {
  slug: string;
  nameEn: string;
  nameAr: string;
  sortOrder: number;
}

export interface StoreInfo {
  name: string;
  whatsAppNumber: string;
  currency: string;
  deliveryFee: number;
  freeDeliveryFrom: number;
  maxQuantityPerItem: number;
}

export interface CartLine {
  key: string;
  productId: number;
  nameEn: string;
  nameAr: string;
  image: string;
  price: number;
  quantity: number;
  size: string;
  color: string;
  stock: number;
}

export interface CreateOrder {
  customerName: string;
  phone: string;
  city: string;
  address: string;
  notes: string;
  language: Lang;
  items: { productId: number; quantity: number; size: string; color: string }[];
}

export interface CreateOrderResult {
  orderNumber: string;
  total: number;
  whatsAppUrl: string;
  message: string;
}

export type OrderStatus = 'New' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled';

export interface OrderItem {
  productId: number;
  productNameEn: string;
  productNameAr: string;
  unitPrice: number;
  quantity: number;
  size: string;
  color: string;
  lineTotal: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  notes: string;
  language: Lang;
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  items: OrderItem[];
  whatsAppMessage: string;
}
