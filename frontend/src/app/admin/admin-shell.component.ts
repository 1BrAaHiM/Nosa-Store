import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AdminService } from '../core/admin.service';
import { ApiService, errorMessage } from '../core/api.service';

/** Admin area. Protected by the admin key configured on the server (no user accounts). */
@Component({
  selector: 'app-admin-shell',
  imports: [FormsModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="container admin-shell" dir="ltr" lang="en">
      @if (!admin.key()) {
        <div class="panel login-box">
          <p class="eyebrow">NOSA STORE</p>
          <h1 style="font-size: 38px; margin-bottom: 8px">Store admin</h1>
          <p class="muted" style="margin-top: 0">Enter the admin key set on the server (<code>Admin:ApiKey</code>).</p>
          <form (ngSubmit)="signIn()">
            <div class="field">
              <label for="key">Admin key</label>
              <input id="key" name="key" class="input" type="password" autocomplete="current-password" [(ngModel)]="keyInput" required />
            </div>
            @if (error()) {
              <div class="form-error">{{ error() }}</div>
            }
            <button class="btn btn-block" style="margin-top: 18px" type="submit" [disabled]="checking() || !keyInput">
              {{ checking() ? 'Checking…' : 'Sign in' }}
            </button>
          </form>
        </div>
      } @else {
        <div class="admin-top">
          <div>
            <p class="eyebrow" style="margin-bottom: 4px">NOSA STORE</p>
            <h1 style="font-size: 36px">Store admin</h1>
          </div>
          <nav class="admin-tabs">
            <a routerLink="orders" routerLinkActive="active">Orders</a>
            <a routerLink="products" routerLinkActive="active">Products</a>
            <a routerLink="categories" routerLinkActive="active">Categories</a>
            <button type="button" class="btn btn-outline btn-sm" (click)="admin.signOut()">Sign out</button>
          </nav>
        </div>
        <router-outlet />
      }
    </div>
  `
})
export class AdminShellComponent {
  readonly admin = inject(AdminService);
  private readonly api = inject(ApiService);

  keyInput = '';
  readonly checking = signal(false);
  readonly error = signal('');

  signIn(): void {
    const key = this.keyInput.trim();
    if (!key) return;
    this.checking.set(true);
    this.error.set('');
    this.api.verifyAdmin(key).subscribe({
      next: () => {
        this.admin.signIn(key);
        this.checking.set(false);
        this.keyInput = '';
      },
      error: (err) => {
        this.checking.set(false);
        this.error.set(err?.status === 0 ? 'Cannot reach the server. Is the backend running?' : errorMessage(err, 'Sign in failed.'));
      }
    });
  }
}
