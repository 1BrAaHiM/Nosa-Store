import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Category, Product } from '../core/models';
import { SHARED_PIPES } from '../core/pipes';
import { I18nService } from '../core/i18n.service';
import { ProductCardComponent } from '../shared/product-card.component';

@Component({
  selector: 'app-shop',
  imports: [FormsModule, ProductCardComponent, ...SHARED_PIPES],
  template: `
    <div class="container">
      <div class="page-head">
        <p class="eyebrow">NOSA STORE</p>
        <h1 class="page-title">{{ activeCategory() ? (activeCategory()! | pick: 'name') : ('shop.title' | t) }}</h1>
      </div>

      <div class="toolbar">
        <div class="chips">
          <button type="button" class="chip" [class.active]="!category()" (click)="go({ category: null })">{{ 'shop.all' | t }}</button>
          @for (c of categories(); track c.id) {
            <button type="button" class="chip" [class.active]="category() === c.slug" (click)="go({ category: c.slug })">
              {{ c | pick: 'name' }}
            </button>
          }
        </div>
        <div class="toolbar-right">
          <label class="visually-hidden" for="search">{{ 'shop.search' | t }}</label>
          <input
            id="search"
            class="input search-input"
            type="search"
            [placeholder]="'shop.search' | t"
            [ngModel]="searchText()"
            (ngModelChange)="onSearch($event)"
          />
          <label class="visually-hidden" for="sort">{{ 'shop.sort' | t }}</label>
          <select id="sort" class="select" style="width: auto" [ngModel]="sort() ?? ''" (ngModelChange)="go({ sort: $event || null })">
            <option value="">{{ 'shop.sortNewest' | t }}</option>
            <option value="price-asc">{{ 'shop.sortLow' | t }}</option>
            <option value="price-desc">{{ 'shop.sortHigh' | t }}</option>
          </select>
        </div>
      </div>

      @if (loading()) {
        <div class="product-grid">
          @for (i of [1, 2, 3, 4, 5, 6, 7, 8]; track i) {
            <div class="skeleton card"></div>
          }
        </div>
      } @else if (error()) {
        <div class="state-box">
          <p>{{ 'common.error' | t }}</p>
          <button class="btn btn-outline" type="button" (click)="fetch()">{{ 'common.retry' | t }}</button>
        </div>
      } @else {
        <p class="muted" style="margin-top: -14px">{{ 'shop.count' | t: { n: products().length } }}</p>
        <div class="product-grid">
          @for (p of products(); track p.id; let i = $index) {
            <app-product-card [product]="p" [delay]="(i % 8) * 50" />
          } @empty {
            <div class="state-box" style="grid-column: 1 / -1">{{ 'shop.empty' | t }}</div>
          }
        </div>
      }
      <div style="height: 60px"></div>
    </div>
  `
})
export class ShopComponent {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  readonly i18n = inject(I18nService);

  // Bound from the URL query string (?category=...&search=...&sort=...)
  readonly category = input<string | undefined>();
  readonly search = input<string | undefined>();
  readonly sort = input<string | undefined>();

  readonly categories = signal<Category[]>([]);
  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly searchText = signal('');

  readonly activeCategory = computed(() => this.categories().find((c) => c.slug === this.category()) ?? null);

  private searchTimer?: ReturnType<typeof setTimeout>;
  private requestId = 0;

  constructor() {
    this.api.categories().subscribe({ next: (c) => this.categories.set(c), error: () => undefined });
    effect(() => {
      this.category();
      this.sort();
      const s = this.search() ?? '';
      untracked(() => {
        this.searchText.set(s);
        this.fetch();
      });
    });
  }

  fetch(): void {
    const id = ++this.requestId;
    this.loading.set(true);
    this.error.set(false);
    this.api.products({ category: this.category(), search: this.search(), sort: this.sort() }).subscribe({
      next: (items) => {
        if (id !== this.requestId) return;
        this.products.set(items);
        this.loading.set(false);
      },
      error: () => {
        if (id !== this.requestId) return;
        this.error.set(true);
        this.loading.set(false);
      }
    });
  }

  onSearch(value: string): void {
    this.searchText.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.go({ search: value.trim() || null }), 350);
  }

  go(params: Record<string, string | null>): void {
    this.router.navigate(['/shop'], { queryParams: params, queryParamsHandling: 'merge', replaceUrl: 'search' in params });
  }
}
