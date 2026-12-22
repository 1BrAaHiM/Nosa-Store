import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ApiService } from './core/api.service';
import { CartService } from './core/cart.service';
import { I18nService } from './core/i18n.service';
import { SHARED_PIPES } from './core/pipes';
import { Category } from './core/models';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ...SHARED_PIPES],
  template: `
    <div class="announce">
      <span>{{ 'home.promise2' | t }}</span>
      <span class="dot">·</span>
      <span>{{ 'home.promise3' | t }}</span>
    </div>

    <header class="site-header" [class.is-admin]="isAdmin()">
      <div class="container header-inner">
        <button class="icon-btn menu-btn" type="button" (click)="menuOpen.set(!menuOpen())" [attr.aria-label]="'nav.menu' | t" [attr.aria-expanded]="menuOpen()">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18" stroke="currentColor" stroke-width="1.5" fill="none" /></svg>
        </button>

        <a routerLink="/" class="logo" aria-label="NOSA STORE">
          <span class="logo-mark">NOSA</span>
          <span class="logo-sub">STORE</span>
        </a>

        <nav class="main-nav" [class.open]="menuOpen()" (click)="menuOpen.set(false)">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">{{ 'nav.home' | t }}</a>
          <a routerLink="/shop" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" [queryParams]="{}">{{ 'nav.shop' | t }}</a>
          @for (c of categories(); track c.id) {
            <a routerLink="/shop" [queryParams]="{ category: c.slug }">{{ c | pick: 'name' }}</a>
          }
        </nav>

        <div class="header-actions">
          <button type="button" class="lang-btn" (click)="i18n.toggle()">{{ 'nav.switchLang' | t }}</button>
          <a routerLink="/cart" class="icon-btn cart-btn" [attr.aria-label]="'nav.cart' | t">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M6 8h12l-1 12H7L6 8Z M9 8V6a3 3 0 0 1 6 0v2" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linejoin="round" />
            </svg>
            @if (cart.count() > 0) {
              <span class="badge">{{ cart.count() }}</span>
            }
          </a>
        </div>
      </div>
    </header>

    <main>
      <router-outlet />
    </main>

    @if (cart.flash(); as msg) {
      <div class="toast" role="status">
        <span>{{ msg }}</span>
        <a routerLink="/cart" class="toast-link">{{ 'nav.cart' | t }} →</a>
      </div>
    }

    <footer class="site-footer">
      <div class="container footer-inner">
        <div>
          <div class="logo logo-footer"><span class="logo-mark">NOSA</span><span class="logo-sub">STORE</span></div>
          <p class="muted">{{ 'footer.tagline' | t }}</p>
        </div>
        <div class="footer-links">
          <a routerLink="/shop">{{ 'nav.shop' | t }}</a>
          @for (c of categories(); track c.id) {
            <a routerLink="/shop" [queryParams]="{ category: c.slug }">{{ c | pick: 'name' }}</a>
          }
        </div>
        <div>
          <p class="eyebrow">{{ 'footer.contact' | t }}</p>
          @if (whatsApp(); as wa) {
            <a class="wa-link" [href]="'https://wa.me/' + wa" target="_blank" rel="noopener">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>
              <span dir="ltr">+{{ wa }}</span>
            </a>
          }
          <a routerLink="/admin" class="admin-link">{{ 'nav.admin' | t }}</a>
        </div>
      </div>
      <div class="container footer-bottom">© {{ year }} NOSA STORE. {{ 'footer.rights' | t }}</div>
    </footer>
  `
})
export class AppComponent {
  readonly i18n = inject(I18nService);
  readonly cart = inject(CartService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly categories = signal<Category[]>([]);
  readonly whatsApp = signal<string>('');
  readonly menuOpen = signal(false);
  readonly isAdmin = signal(false);
  readonly year = new Date().getFullYear();

  constructor() {
    this.api.categories().subscribe({ next: (c) => this.categories.set(c), error: () => this.categories.set([]) });
    this.api.store().subscribe({ next: (s) => this.whatsApp.set(s.whatsAppNumber), error: () => undefined });
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => {
      this.menuOpen.set(false);
      this.isAdmin.set((e as NavigationEnd).urlAfterRedirects.startsWith('/admin'));
    });
  }
}
