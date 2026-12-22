import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { CartService } from '../core/cart.service';
import { SHARED_PIPES } from '../core/pipes';
import { StoreInfo } from '../core/models';

/** Delivery fee shown to the customer; the server recalculates it when the order is placed. */
export function deliveryFor(subtotal: number, store: StoreInfo | null): number {
  if (!store || store.deliveryFee <= 0) return 0;
  if (store.freeDeliveryFrom > 0 && subtotal >= store.freeDeliveryFrom) return 0;
  return store.deliveryFee;
}

@Component({
  selector: 'app-cart',
  imports: [RouterLink, ...SHARED_PIPES],
  template: `
    <div class="container">
      <div class="page-head">
        <h1 class="page-title">{{ 'cart.title' | t }}</h1>
      </div>

      @if (cart.lines().length === 0) {
        <div class="state-box">
          <p>{{ 'cart.empty' | t }}</p>
          <a routerLink="/shop" class="btn">{{ 'cart.continue' | t }}</a>
        </div>
      } @else {
        @if (updated()) {
          <div class="notice">{{ 'cart.updated' | t }}</div>
        }
        <div class="two-col">
          <div>
            @for (l of cart.lines(); track l.key) {
              <div class="cart-line">
                <a [routerLink]="['/product', l.productId]"><img [src]="l.image" [alt]="l | pick: 'name'" /></a>
                <div>
                  <h3><a [routerLink]="['/product', l.productId]">{{ l | pick: 'name' }}</a></h3>
                  <div class="meta">
                    @if (l.size) {
                      <span>{{ 'product.size' | t }}: {{ l.size }}</span>
                    }
                    @if (l.size && l.color) {
                      <span> · </span>
                    }
                    @if (l.color) {
                      <span>{{ 'product.color' | t }}: {{ l.color }}</span>
                    }
                  </div>
                  <div class="qty">
                    <button type="button" (click)="cart.setQuantity(l.key, l.quantity - 1, max())" [disabled]="l.quantity <= 1" aria-label="-">−</button>
                    <span>{{ l.quantity }}</span>
                    <button type="button" (click)="cart.setQuantity(l.key, l.quantity + 1, max())" [disabled]="l.quantity >= l.stock || l.quantity >= max()" aria-label="+">+</button>
                  </div>
                </div>
                <div class="cart-line-end">
                  <strong>{{ l.price * l.quantity | money }}</strong>
                  <button type="button" class="remove-btn" (click)="cart.remove(l.key)">{{ 'cart.remove' | t }}</button>
                </div>
              </div>
            }
          </div>

          <aside class="summary">
            <h2>{{ 'checkout.summary' | t }}</h2>
            <div class="sum-row"><span>{{ 'cart.subtotal' | t }}</span><span>{{ cart.subtotal() | money }}</span></div>
            <div class="sum-row">
              <span>{{ 'cart.delivery' | t }}</span>
              <span>{{ delivery() > 0 ? (delivery() | money) : (store()?.deliveryFee ? ('cart.free' | t) : ('cart.deliveryConfirm' | t)) }}</span>
            </div>
            <div class="sum-row total"><span>{{ 'cart.total' | t }}</span><span>{{ cart.subtotal() + delivery() | money }}</span></div>
            <a routerLink="/checkout" class="btn btn-block" style="margin-top: 18px">{{ 'cart.checkout' | t }}</a>
            <a routerLink="/shop" class="btn btn-outline btn-block" style="margin-top: 10px">{{ 'cart.continue' | t }}</a>
          </aside>
        </div>
      }
    </div>
  `
})
export class CartComponent {
  readonly cart = inject(CartService);
  private readonly api = inject(ApiService);

  readonly store = signal<StoreInfo | null>(null);
  readonly updated = signal(false);
  readonly max = computed(() => this.store()?.maxQuantityPerItem ?? 20);
  readonly delivery = computed(() => deliveryFor(this.cart.subtotal(), this.store()));

  constructor() {
    this.api.store().subscribe({ next: (s) => this.store.set(s), error: () => undefined });
    // Make sure prices and availability in the bag are current.
    this.api.products().subscribe({ next: (p) => this.updated.set(this.cart.reconcile(p)), error: () => undefined });
  }
}
