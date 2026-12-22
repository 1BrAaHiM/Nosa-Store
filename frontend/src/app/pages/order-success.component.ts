import { Component, OnDestroy, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { CreateOrderResult } from '../core/models';
import { SHARED_PIPES } from '../core/pipes';
import { LAST_ORDER_KEY } from './checkout.component';

@Component({
  selector: 'app-order-success',
  imports: [RouterLink, ...SHARED_PIPES],
  template: `
    <div class="container">
      <div class="success fade-up">
        @if (result(); as r) {
          <div class="success-icon">
            <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" stroke="currentColor" stroke-width="1.6" fill="none" /></svg>
          </div>
          <h1>{{ 'success.title' | t }}</h1>
          <p class="muted">{{ 'success.number' | t }}</p>
          <div class="order-no" dir="ltr">{{ r.orderNumber }}</div>
          <p>{{ opening() ? ('success.opening' | t) : ('success.text' | t) }}</p>

          <div class="btn-row" style="margin-top: 22px">
            <a class="btn btn-wa" [href]="r.whatsAppUrl" target="_blank" rel="noopener">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm4.5 12.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>
              {{ 'success.send' | t }}
            </a>
            <button type="button" class="btn btn-outline" (click)="copy(r.message)">{{ copied() ? ('success.copied' | t) : ('success.copy' | t) }}</button>
          </div>
          @if (phone()) {
            <p class="muted" style="font-size: 14px; margin-top: 18px">{{ 'success.manual' | t: { phone: '+' + phone() } }}</p>
          }
          <pre class="msg-preview">{{ r.message }}</pre>
          <div style="margin-top: 28px"><a routerLink="/shop" class="link-underline">{{ 'success.home' | t }}</a></div>
        } @else {
          <h1>{{ 'success.title' | t }}</h1>
          <p class="muted">{{ 'success.missing' | t }}</p>
          <a routerLink="/" class="btn btn-outline" style="margin-top: 20px">{{ 'success.home' | t }}</a>
        }
      </div>
    </div>
  `
})
export class OrderSuccessComponent implements OnDestroy {
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);

  readonly number = input.required<string>();

  readonly result = signal<CreateOrderResult | null>(null);
  readonly opening = signal(false);
  readonly copied = signal(false);
  readonly phone = signal('');
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    const state = this.router.getCurrentNavigation()?.extras.state as { result?: CreateOrderResult; autoOpen?: boolean } | undefined;
    let result = state?.result ?? null;
    if (!result) {
      try {
        result = JSON.parse(sessionStorage.getItem(LAST_ORDER_KEY) ?? 'null');
      } catch {
        result = null;
      }
    }
    this.result.set(result);
    this.api.store().subscribe({ next: (s) => this.phone.set(s.whatsAppNumber), error: () => undefined });

    // Open WhatsApp automatically right after checkout (same tab, so pop-up blockers don't interfere).
    if (result && state?.autoOpen) {
      this.opening.set(true);
      this.timer = setTimeout(() => {
        this.opening.set(false);
        window.location.href = result!.whatsAppUrl;
      }, 1200);
    }
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
  }

  async copy(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }
}
