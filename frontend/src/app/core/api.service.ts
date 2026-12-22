import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';
import {
  Category,
  CategoryUpsert,
  CreateOrder,
  CreateOrderResult,
  Order,
  OrderStatus,
  Product,
  ProductUpsert,
  StoreInfo
} from './models';

export interface ProductQuery {
  category?: string;
  search?: string;
  featured?: boolean;
  sort?: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api';

  private storeInfo$?: Observable<StoreInfo>;

  store(): Observable<StoreInfo> {
    this.storeInfo$ ??= this.http.get<StoreInfo>(`${this.base}/store`).pipe(shareReplay(1));
    return this.storeInfo$;
  }

  categories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.base}/categories`);
  }

  products(query: ProductQuery = {}): Observable<Product[]> {
    let params = new HttpParams();
    if (query.category) params = params.set('category', query.category);
    if (query.search) params = params.set('search', query.search);
    if (query.featured) params = params.set('featured', 'true');
    if (query.sort) params = params.set('sort', query.sort);
    return this.http.get<Product[]>(`${this.base}/products`, { params });
  }

  product(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.base}/products/${id}`);
  }

  createOrder(order: CreateOrder): Observable<CreateOrderResult> {
    return this.http.post<CreateOrderResult>(`${this.base}/orders`, order);
  }

  // ----- Admin (the admin key header is added by adminKeyInterceptor) -----

  verifyAdmin(key: string): Observable<boolean> {
    return this.http.get(`${this.base}/admin/verify`, { headers: { 'X-Admin-Key': key } }).pipe(map(() => true));
  }

  adminProducts(): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.base}/products/admin/all`);
  }

  createProduct(dto: ProductUpsert): Observable<Product> {
    return this.http.post<Product>(`${this.base}/products`, dto);
  }

  updateProduct(id: number, dto: ProductUpsert): Observable<Product> {
    return this.http.put<Product>(`${this.base}/products/${id}`, dto);
  }

  deleteProduct(id: number): Observable<{ hidden?: boolean; message?: string } | null> {
    return this.http.delete<{ hidden?: boolean; message?: string } | null>(`${this.base}/products/${id}`);
  }

  uploadImage(file: File): Observable<{ url: string }> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.post<{ url: string }>(`${this.base}/uploads`, form);
  }

  createCategory(dto: CategoryUpsert): Observable<Category> {
    return this.http.post<Category>(`${this.base}/categories`, dto);
  }

  updateCategory(id: number, dto: CategoryUpsert): Observable<Category> {
    return this.http.put<Category>(`${this.base}/categories/${id}`, dto);
  }

  deleteCategory(id: number): Observable<unknown> {
    return this.http.delete(`${this.base}/categories/${id}`);
  }

  orders(status?: OrderStatus): Observable<Order[]> {
    const params = status ? new HttpParams().set('status', status) : undefined;
    return this.http.get<Order[]>(`${this.base}/orders`, { params });
  }

  updateOrderStatus(id: number, status: OrderStatus): Observable<Order> {
    return this.http.patch<Order>(`${this.base}/orders/${id}/status`, { status });
  }
}

/** Turns any API error into a readable message (server `message`, validation errors, or a fallback). */
export function errorMessage(err: unknown, fallback: string): string {
  const e = err as { status?: number; error?: { message?: string; errors?: Record<string, string[]>; title?: string } };
  if (e?.error?.message) return e.error.message;
  if (e?.error?.errors) {
    const first = Object.values(e.error.errors).flat()[0];
    if (first) return first;
  }
  return fallback;
}
