import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, errorMessage } from '../core/api.service';
import { I18nService } from '../core/i18n.service';
import { Order, OrderStatus } from '../core/models';

const STATUSES: OrderStatus[] = ['New', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

@Component({
  selector: 'app-admin-orders',
  imports: [FormsModule, DatePipe],
  template: `
    <div class="toolbar" style="margin-bottom: 20px">
      <div class="chips">
        <button type="button" class="chip" [class.active]="!filter()" (click)="filter.set(null)">All ({{ orders().length }})</button>
        @for (s of statuses; track s) {
          <button type="button" class="chip" [class.active]="filter() === s" (click)="filter.set(s)">{{ s }} ({{ countOf(s) }})</button>
        }
      </div>
      <div class="toolbar-right">
        <span class="muted" style="align-self: center">Revenue (not cancelled): <strong>{{ money(revenue()) }}</strong></span>
        <button type="button" class="btn btn-outline btn-sm" (click)="load()">Refresh</button>
      </div>
    </div>

    @if (error()) {
      <div class="notice error">{{ error() }}</div>
    }
    @if (loading()) {
      <p class="muted">Loading orders…</p>
    } @else {
      @for (o of visible(); track o.id) {
        <div class="order-card">
          <div class="order-card-head">
            <div>
              <strong style="font-size: 17px">{{ o.orderNumber }}</strong>
              <span class="pill status-{{ o.status }}" style="margin-inline-start: 8px">{{ o.status }}</span>
              <div class="muted" style="font-size: 13px">{{ o.createdAt | date: 'medium' }}</div>
            </div>
            <div style="text-align: end">
              <div style="font-size: 20px; font-weight: 500">{{ money(o.total) }}</div>
              <div class="muted" style="font-size: 13px">{{ o.items.length }} item(s)</div>
            </div>
          </div>
          <div style="font-size: 15px">
            <strong>{{ o.customerName }}</strong> · <span dir="ltr">{{ o.phone }}</span><br />
            {{ o.city }} — {{ o.address }}
            @if (o.notes) {
              <div class="muted">Notes: {{ o.notes }}</div>
            }
          </div>
          <ul>
            @for (i of o.items; track $index) {
              <li>
                {{ i.productNameEn }}
                @if (i.size) { · Size {{ i.size }} }
                @if (i.color) { · {{ i.color }} }
                — {{ i.quantity }} × {{ money(i.unitPrice) }} = {{ money(i.lineTotal) }}
              </li>
            }
          </ul>
          <div class="actions" style="justify-content: start; align-items: center">
            <label class="visually-hidden" [for]="'st' + o.id">Status</label>
            <select class="select" style="width: auto; min-height: 38px" [id]="'st' + o.id" [ngModel]="o.status" (ngModelChange)="setStatus(o, $event)" [disabled]="savingId() === o.id">
              @for (s of statuses; track s) {
                <option [value]="s">{{ s }}</option>
              }
            </select>
            <a class="btn btn-wa btn-sm" [href]="customerChat(o)" target="_blank" rel="noopener">WhatsApp customer</a>
            <button type="button" class="btn btn-outline btn-sm" (click)="copy(o.whatsAppMessage)">Copy order text</button>
          </div>
        </div>
      } @empty {
        <div class="state-box">No orders yet.</div>
      }
    }
  `
})
export class AdminOrdersComponent {
  private readonly api = inject(ApiService);
  private readonly i18n = inject(I18nService);

  readonly statuses = STATUSES;
  readonly orders = signal<Order[]>([]);
  readonly filter = signal<OrderStatus | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly savingId = signal<number | null>(null);

  readonly visible = computed(() => {
    const f = this.filter();
    return f ? this.orders().filter((o) => o.status === f) : this.orders();
  });

  readonly revenue = computed(() => this.orders().filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0));

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.orders().subscribe({
      next: (o) => {
        this.orders.set(o);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(errorMessage(e, 'Could not load orders.'));
        this.loading.set(false);
      }
    });
  }

  countOf(s: OrderStatus): number {
    return this.orders().filter((o) => o.status === s).length;
  }

  setStatus(order: Order, status: OrderStatus): void {
    this.savingId.set(order.id);
    this.api.updateOrderStatus(order.id, status).subscribe({
      next: (updated) => {
        this.orders.update((list) => list.map((o) => (o.id === updated.id ? updated : o)));
        this.savingId.set(null);
      },
      error: (e) => {
        this.error.set(errorMessage(e, 'Could not update the order.'));
        this.savingId.set(null);
        this.load();
      }
    });
  }

  customerChat(o: Order): string {
    let digits = o.phone.replace(/[^\d+]/g, '');
    if (digits.startsWith('+')) digits = digits.slice(1);
    else if (digits.startsWith('00')) digits = digits.slice(2);
    else if (digits.startsWith('0')) digits = '20' + digits.slice(1);
    const greeting = o.language === 'ar' ? `أهلاً ${o.customerName}، بخصوص طلبك ${o.orderNumber} من NOSA STORE` : `Hello ${o.customerName}, about your NOSA STORE order ${o.orderNumber}`;
    return `https://wa.me/${digits}?text=${encodeURIComponent(greeting)}`;
  }

  copy(text: string): void {
    navigator.clipboard?.writeText(text).catch(() => undefined);
  }

  money(n: number): string {
    return `EGP ${new Intl.NumberFormat('en-US').format(n)}`;
  }
}
