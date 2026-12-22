import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { Category, Product } from '../core/models';
import { SHARED_PIPES } from '../core/pipes';
import { ProductCardComponent } from '../shared/product-card.component';

@Component({
  selector: 'app-home',
  imports: [RouterLink, ProductCardComponent, ...SHARED_PIPES],
  template: `
    <section class="hero">
      <div class="container hero-grid">
        <div class="fade-up">
          <p class="eyebrow">{{ 'home.eyebrow' | t }}</p>
          <h1 class="hero-title">{{ 'home.title' | t }}</h1>
          <p class="hero-sub">{{ 'home.subtitle' | t }}</p>
          <div class="hero-cta">
            <a routerLink="/shop" class="btn">{{ 'home.shopNow' | t }}</a>
            <a routerLink="/shop" [queryParams]="{ category: 'accessories' }" class="btn btn-outline">{{ 'home.jewelry' | t }}</a>
          </div>
        </div>
        <div class="hero-collage fade-up" style="animation-delay: 120ms">
          <figure class="tall"><img src="/media/products/cropped-trench-sand.jpg" alt="Cropped trench jacket in sand" /></figure>
          <figure class="sq"><img src="/media/products/golden-sun-necklace.jpg" alt="Golden sun pendant necklace" /></figure>
          <figure class="sq"><img src="/media/products/polo-knit-sweaters.jpg" alt="Embroidered knit sweaters in many colors" /></figure>
          <div class="hero-stamp">{{ 'home.promise1' | t }}</div>
        </div>
      </div>
    </section>

    <div class="promises">
      <div class="container promises-inner">
        <div>{{ 'home.promise1' | t }}</div>
        <div>{{ 'home.promise2' | t }}</div>
        <div>{{ 'home.promise3' | t }}</div>
      </div>
    </div>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <h2 class="section-title">{{ 'home.categories' | t }}</h2>
        </div>
        <div class="cat-grid">
          @for (c of categories(); track c.id) {
            <a class="cat-tile" routerLink="/shop" [queryParams]="{ category: c.slug }">
              @if (categoryImage(c); as img) {
                <img [src]="img" [alt]="c | pick: 'name'" loading="lazy" />
              }
              <div class="cat-tile-label">
                <h3>{{ c | pick: 'name' }}</h3>
                <span>{{ 'home.items' | t: { n: c.productCount } }}</span>
              </div>
            </a>
          } @empty {
            @for (i of [1, 2, 3]; track i) {
              <div class="skeleton card"></div>
            }
          }
        </div>
      </div>
    </section>

    <section class="section" style="padding-top: 0">
      <div class="container">
        <div class="section-head">
          <h2 class="section-title">{{ 'home.featured' | t }}</h2>
          <a routerLink="/shop" class="link-underline">{{ 'home.viewAll' | t }}</a>
        </div>
        @if (error()) {
          <div class="state-box">
            <p>{{ 'common.error' | t }}</p>
            <button class="btn btn-outline" type="button" (click)="load()">{{ 'common.retry' | t }}</button>
          </div>
        } @else {
          <div class="product-grid">
            @for (p of featured(); track p.id; let i = $index) {
              <app-product-card [product]="p" [delay]="i * 60" />
            } @empty {
              @for (i of [1, 2, 3, 4]; track i) {
                <div class="skeleton card"></div>
              }
            }
          </div>
        }
      </div>
    </section>

    <section class="section steps">
      <div class="container">
        <div class="section-head">
          <h2 class="section-title">{{ 'home.howTitle' | t }}</h2>
        </div>
        <div class="steps-grid">
          <div class="step"><div class="step-num">01</div><h3>{{ 'home.step1' | t }}</h3><p>{{ 'home.step1d' | t }}</p></div>
          <div class="step"><div class="step-num">02</div><h3>{{ 'home.step2' | t }}</h3><p>{{ 'home.step2d' | t }}</p></div>
          <div class="step"><div class="step-num">03</div><h3>{{ 'home.step3' | t }}</h3><p>{{ 'home.step3d' | t }}</p></div>
        </div>
      </div>
    </section>
  `
})
export class HomeComponent {
  private readonly api = inject(ApiService);

  readonly categories = signal<Category[]>([]);
  readonly products = signal<Product[]>([]);
  readonly error = signal(false);

  readonly featured = computed(() => {
    const all = this.products();
    const featured = all.filter((p) => p.isFeatured);
    return (featured.length >= 4 ? featured : all).slice(0, 8);
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.error.set(false);
    forkJoin({ categories: this.api.categories(), products: this.api.products() }).subscribe({
      next: ({ categories, products }) => {
        this.categories.set(categories);
        this.products.set(products);
      },
      error: () => this.error.set(true)
    });
  }

  /** Uses the newest featured product photo of each category as its tile image. */
  categoryImage(c: Category): string | null {
    const inCat = this.products().filter((p) => p.categoryId === c.id && p.images.length);
    const pick = inCat.find((p) => p.isFeatured) ?? inCat[0];
    return pick?.images[0] ?? null;
  }
}
