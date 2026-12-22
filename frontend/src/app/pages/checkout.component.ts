import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';
import { CartService } from '../core/cart.service';
import { I18nService } from '../core/i18n.service';
import { StoreInfo } from '../core/models';
import { SHARED_PIPES } from '../core/pipes';
import { deliveryFor } from './cart.component';

const CUSTOMER_KEY = 'nosa.customer';
export const LAST_ORDER_KEY = 'nosa.lastOrder';

/** Accepts Egyptian mobiles (01xxxxxxxxx) and international numbers (+…); Arabic digits allowed. */
const PHONE_PATTERN = /^\+?[0-9\u0660-\u0669\s-]{8,20}$/;

@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule, RouterLink, ...SHARED_PIPES],
  template: `
    <div class="container">
      <div class="page-head">
        <h1 class="page-title">{{ 'checkout.title' | t }}</h1>
        <p class="muted" style="max-width: 620px">{{ 'checkout.subtitle' | t }}</p>
      </div>

      @if (cart.lines().length === 0) {
        <div class="state-box">
          <p>{{ 'cart.empty' | t }}</p>
          <a routerLink="/shop" class="btn">{{ 'cart.continue' | t }}</a>
        </div>
      } @else {
        <div class="two-col">
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="panel">
            @if (serverError()) {
              <div class="notice error" role="alert">{{ serverError() }}</div>
            }
            <div class="form-grid">
              <div class="field">
                <label for="name">{{ 'checkout.name' | t }}</label>
                <input id="name" class="input" formControlName="customerName" autocomplete="name" [class.invalid]="invalid('customerName')" />
                @if (invalid('customerName')) {
                  <div class="form-error">{{ 'checkout.required' | t }}</div>
                }
              </div>
              <div class="field">
                <label for="phone">{{ 'checkout.phone' | t }}</label>
                <input id="phone" class="input" formControlName="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="01xxxxxxxxx" [class.invalid]="invalid('phone')" />
                @if (invalid('phone')) {
                  <div class="form-error">{{ form.controls.phone.hasError('required') ? ('checkout.required' | t) : ('checkout.invalidPhone' | t) }}</div>
                }
              </div>
              <div class="field full">
                <label for="city">{{ 'checkout.city' | t }}</label>
                <input id="city" class="input" formControlName="city" autocomplete="address-level2" [class.invalid]="invalid('city')" />
                @if (invalid('city')) {
                  <div class="form-error">{{ 'checkout.required' | t }}</div>
                }
              </div>
              <div class="field full">
                <label for="address">{{ 'checkout.address' | t }}</label>
                <textarea id="address" class="textarea" formControlName="address" autocomplete="street-address" [class.invalid]="invalid('address')"></textarea>
                <div class="hint">{{ 'checkout.addressHint' | t }}</div>
                @if (invalid('address')) {
                  <div class="form-error">{{ form.controls.address.hasError('required') ? ('checkout.required' | t) : ('checkout.tooShort' | t) }}</div>
                }
              </div>
              <div class="field full">
                <label for="notes">{{ 'checkout.notes' | t }}</label>
                <textarea id="notes" class="textarea" formControlName="notes" maxlength="500"></textarea>
              </div>
            </div>
            <button type="submit" class="btn btn-wa btn-block" style="margin-top: 24px" [disabled]="sending()">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm4.5 12.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>
              {{ sending() ? ('checkout.sending' | t) : ('checkout.submit' | t) }}
            </button>
          </form>

          <aside class="summary">
            <h2>{{ 'checkout.summary' | t }}</h2>
            @for (l of cart.lines(); track l.key) {
              <div class="sum-item">
                <img [src]="l.image" alt="" />
                <div class="grow">
                  <div>{{ l | pick: 'name' }}</div>
                  <div class="muted">
                    {{ l.quantity }} ×
                    @if (l.size) { {{ l.size }} }
                    @if (l.color) { · {{ l.color }} }
                  </div>
                </div>
                <span>{{ l.price * l.quantity | money }}</span>
              </div>
            }
            <div class="sum-row" style="margin-top: 10px"><span>{{ 'cart.subtotal' | t }}</span><span>{{ cart.subtotal() | money }}</span></div>
            <div class="sum-row">
              <span>{{ 'cart.delivery' | t }}</span>
              <span>{{ delivery() > 0 ? (delivery() | money) : (store()?.deliveryFee ? ('cart.free' | t) : ('cart.deliveryConfirm' | t)) }}</span>
            </div>
            <div class="sum-row total"><span>{{ 'cart.total' | t }}</span><span>{{ cart.subtotal() + delivery() | money }}</span></div>
          </aside>
        </div>
      }
    </div>
  `
})
export class CheckoutComponent {
  readonly cart = inject(CartService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly fb = inject(FormBuilder);

  readonly store = signal<StoreInfo | null>(null);
  readonly sending = signal(false);
  readonly serverError = signal('');
  readonly delivery = computed(() => deliveryFor(this.cart.subtotal(), this.store()));

  readonly form = this.fb.nonNullable.group({
    customerName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    city: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    address: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(300)]],
    notes: ['', [Validators.maxLength(500)]]
  });

  constructor() {
    this.api.store().subscribe({ next: (s) => this.store.set(s), error: () => undefined });
    this.api.products().subscribe({ next: (p) => this.cart.reconcile(p), error: () => undefined });

    // Remember the customer's details on this device for next time.
    try {
      const saved = JSON.parse(localStorage.getItem(CUSTOMER_KEY) ?? 'null');
      if (saved) this.form.patchValue({ customerName: saved.customerName ?? '', phone: saved.phone ?? '', city: saved.city ?? '', address: saved.address ?? '' });
    } catch {
      /* ignore */
    }
  }

  invalid(name: 'customerName' | 'phone' | 'city' | 'address'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  submit(): void {
    if (this.sending()) return;
    this.serverError.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.sending.set(true);

    this.api
      .createOrder({
        ...value,
        language: this.i18n.lang(),
        items: this.cart.lines().map((l) => ({ productId: l.productId, quantity: l.quantity, size: l.size, color: l.color }))
      })
      .subscribe({
        next: (result) => {
          try {
            localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ customerName: value.customerName, phone: value.phone, city: value.city, address: value.address }));
            sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(result));
          } catch {
            /* ignore */
          }
          this.cart.clear();
          this.sending.set(false);
          this.router.navigate(['/order', result.orderNumber], { state: { result, autoOpen: true } });
        },
        error: (err: HttpErrorResponse) => {
          this.sending.set(false);
          if (err.status === 0) this.serverError.set(this.i18n.t('checkout.network'));
          else if (err.status === 429) this.serverError.set(this.i18n.t('checkout.tooMany'));
          else this.serverError.set(errorMessage(err, this.i18n.t('checkout.error')));
          // Refresh the bag in case a price or stock level changed.
          this.api.products().subscribe({ next: (p) => this.cart.reconcile(p), error: () => undefined });
        }
      });
  }
}
