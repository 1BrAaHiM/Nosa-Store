import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';
import { Category, Product } from '../core/models';

@Component({
  selector: 'app-admin-products',
  imports: [RouterLink, FormsModule],
  template: `
    <div class="toolbar" style="margin-bottom: 20px">
      <input class="input search-input" type="search" placeholder="Search products…" [(ngModel)]="search" />
      <a routerLink="new" class="btn btn-sm">+ Add product</a>
    </div>
    @if (message()) {
      <div class="notice">{{ message() }}</div>
    }
    @if (error()) {
      <div class="notice error">{{ error() }}</div>
    }
    <div class="panel table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th></th>
            <th>Name</th>
            <th>Category</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          @for (p of filtered(); track p.id) {
            <tr>
              <td><img [src]="p.images[0]" alt="" /></td>
              <td>
                <strong>{{ p.nameEn }}</strong>
                <div class="muted" dir="rtl" style="text-align: start">{{ p.nameAr }}</div>
              </td>
              <td>{{ categoryName(p.categoryId) }}</td>
              <td>EGP {{ p.price }}</td>
              <td>
                @if (p.stock <= 0) {
                  <span class="pill off">Sold out</span>
                } @else {
                  {{ p.stock }}
                }
              </td>
              <td>
                @if (p.isActive) {
                  <span class="pill">Visible</span>
                } @else {
                  <span class="pill off">Hidden</span>
                }
                @if (p.isFeatured) {
                  <span class="pill gold" style="margin-inline-start: 4px">Featured</span>
                }
              </td>
              <td>
                <div class="actions">
                  <a [routerLink]="[p.id]" class="btn btn-outline btn-sm">Edit</a>
                  <button type="button" class="btn btn-danger btn-sm" (click)="remove(p)">Delete</button>
                </div>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="7" class="muted" style="text-align: center; padding: 40px">No products found.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `
})
export class AdminProductsComponent {
  private readonly api = inject(ApiService);

  readonly products = signal<Product[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly error = signal('');
  readonly message = signal('');
  search = '';

  constructor() {
    this.load();
    this.api.categories().subscribe({ next: (c) => this.categories.set(c), error: () => undefined });
  }

  load(): void {
    this.api.adminProducts().subscribe({
      next: (p) => this.products.set(p),
      error: (e) => this.error.set(errorMessage(e, 'Could not load products.'))
    });
  }

  filtered(): Product[] {
    const q = this.search.trim().toLowerCase();
    if (!q) return this.products();
    return this.products().filter((p) => p.nameEn.toLowerCase().includes(q) || p.nameAr.includes(q));
  }

  categoryName(id: number): string {
    return this.categories().find((c) => c.id === id)?.nameEn ?? '—';
  }

  remove(p: Product): void {
    if (!confirm(`Delete "${p.nameEn}"? This cannot be undone.`)) return;
    this.error.set('');
    this.api.deleteProduct(p.id).subscribe({
      next: (res) => {
        this.message.set(res?.hidden ? `"${p.nameEn}" has orders, so it was hidden from the shop instead of deleted.` : `"${p.nameEn}" was deleted.`);
        this.load();
      },
      error: (e) => this.error.set(errorMessage(e, 'Could not delete the product.'))
    });
  }
}
