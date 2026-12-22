import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { CartService } from '../core/cart.service';
import { I18nService } from '../core/i18n.service';
import { Product } from '../core/models';
import { SHARED_PIPES } from '../core/pipes';

@Component({
  selector: 'app-product',
  imports: [RouterLink, ...SHARED_PIPES],
  template: `
    <div class="container">
      <div class="breadcrumb">
        <a routerLink="/shop">{{ 'nav.shop' | t }}</a>
        @if (product(); as p) {
          <span> / {{ p | pick: 'name' }}</span>
        }
      </div>

      @if (loading()) {
        <div class="pdp">
          <div class="skeleton" style="aspect-ratio: 3/4"></div>
          <div><div class="skeleton" style="height: 60px; margin-bottom: 20px"></div><div class="skeleton" style="height: 200px"></div></div>
        </div>
      } @else if (!product()) {
        <div class="state-box">
          <p>{{ 'product.notFound' | t }}</p>
          <a routerLink="/shop" class="btn btn-outline">{{ 'product.back' | t }}</a>
        </div>
      } @else {
        @let p = product()!;
        <div class="pdp">
          <div class="pdp-gallery">
            <div class="pdp-main"><img [src]="p.images[activeImage()] || p.images[0]" [alt]="p | pick: 'name'" /></div>
            @if (p.images.length > 1) {
              <div class="pdp-thumbs">
                @for (img of p.images; track img; let i = $index) {
                  <button type="button" [class.active]="i === activeImage()" (click)="activeImage.set(i)" [attr.aria-label]="'Image ' + (i + 1)">
                    <img [src]="img" alt="" />
                  </button>
                }
              </div>
            }
          </div>

          <div class="pdp-info fade-up">
            <h1>{{ p | pick: 'name' }}</h1>
            <div class="pdp-price price-row">
              <span class="price-now">{{ p.price | money }}</span>
              @if (p.oldPrice && p.oldPrice > p.price) {
                <span class="price-old">{{ p.oldPrice | money }}</span>
              }
            </div>
            @if (p | pick: 'description'; as desc) {
              <p class="pdp-desc">{{ desc }}</p>
            }

            @if (p.sizes.length) {
              <div class="opt-group">
                <div class="opt-label">{{ 'product.size' | t }} <strong>{{ size() }}</strong></div>
                <div class="chips">
                  @for (s of p.sizes; track s) {
                    <button type="button" class="chip" [class.active]="size() === s" (click)="size.set(s); error.set('')">{{ s }}</button>
                  }
                </div>
              </div>
            }

            @if (p.colors.length) {
              <div class="opt-group">
                <div class="opt-label">{{ 'product.color' | t }} <strong>{{ color() }}</strong></div>
                <div class="chips">
                  @for (c of p.colors; track c) {
                    <button type="button" class="chip" [class.active]="color() === c" (click)="color.set(c); error.set('')">{{ c }}</button>
                  }
                </div>
              </div>
            }

            @if (p.stock > 0) {
              <div class="opt-group">
                <div class="opt-label">{{ 'product.quantity' | t }}</div>
                <div class="qty">
                  <button type="button" (click)="qty.set(qty() - 1)" [disabled]="qty() <= 1" aria-label="-">−</button>
                  <span>{{ qty() }}</span>
                  <button type="button" (click)="qty.set(qty() + 1)" [disabled]="qty() >= maxQty()" aria-label="+">+</button>
                </div>
                @if (p.stock <= 5) {
                  <div class="hint muted" style="margin-top: 8px">{{ 'product.lowStock' | t: { n: p.stock } }}</div>
                }
              </div>

              @if (error()) {
                <div class="form-error">{{ error() }}</div>
              }

              <div class="pdp-actions">
                <button type="button" class="btn btn-outline" (click)="add(false)">{{ 'product.add' | t }}</button>
                <button type="button" class="btn" (click)="add(true)">{{ 'product.buyNow' | t }}</button>
              </div>
            } @else {
              <div class="pdp-actions" style="grid-template-columns: 1fr">
                <button type="button" class="btn" disabled>{{ 'product.soldOut' | t }}</button>
              </div>
            }

            <p class="pdp-note">{{ 'product.delivery' | t }}</p>
            @if (askLink(); as link) {
              <a class="text-link" [href]="link" target="_blank" rel="noopener">{{ 'product.askWhatsApp' | t }}</a>
            }
          </div>
        </div>
      }
    </div>
  `
})
export class ProductComponent {
  private readonly api = inject(ApiService);
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  readonly i18n = inject(I18nService);

  readonly id = input.required<string>();

  readonly product = signal<Product | null>(null);
  readonly loading = signal(true);
  readonly activeImage = signal(0);
  readonly size = signal('');
  readonly color = signal('');
  readonly qty = signal(1);
  readonly error = signal('');
  readonly maxPerItem = signal(20);
  readonly storePhone = signal('');

  readonly maxQty = computed(() => Math.min(this.product()?.stock ?? 1, this.maxPerItem()));

  readonly askLink = computed(() => {
    const p = this.product();
    const phone = this.storePhone();
    if (!p || !phone) return null;
    const text = this.i18n.t('product.askMessage', { name: this.i18n.pick(p, 'name') }) + `\n${location.origin}/product/${p.id}`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  });

  constructor() {
    this.api.store().subscribe({
      next: (s) => {
        this.maxPerItem.set(s.maxQuantityPerItem);
        this.storePhone.set(s.whatsAppNumber);
      },
      error: () => undefined
    });

    effect(() => {
      const id = Number(this.id());
      untracked(() => this.load(id));
    });

    effect(() => {
      const p = this.product();
      if (p) this.title.setTitle(`${this.i18n.pick(p, 'name')} · NOSA STORE`);
    });
  }

  private load(id: number): void {
    this.loading.set(true);
    this.product.set(null);
    this.activeImage.set(0);
    this.qty.set(1);
    this.error.set('');
    if (!Number.isFinite(id) || id <= 0) {
      this.loading.set(false);
      return;
    }
    this.api.product(id).subscribe({
      next: (p) => {
        this.product.set(p);
        this.size.set(p.sizes.length === 1 ? p.sizes[0] : '');
        this.color.set(p.colors.length === 1 ? p.colors[0] : '');
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  add(buyNow: boolean): void {
    const p = this.product();
    if (!p) return;
    if (p.sizes.length && !this.size()) {
      this.error.set(this.i18n.t('product.chooseSize'));
      return;
    }
    if (p.colors.length && !this.color()) {
      this.error.set(this.i18n.t('product.chooseColor'));
      return;
    }
    this.cart.add(p, this.qty(), this.size(), this.color(), this.maxPerItem());
    if (buyNow) {
      this.router.navigate(['/checkout']);
    } else {
      this.cart.showFlash(this.i18n.t('product.added'));
    }
  }
}
