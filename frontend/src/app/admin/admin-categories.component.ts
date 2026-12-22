import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, errorMessage } from '../core/api.service';
import { Category, CategoryUpsert } from '../core/models';

@Component({
  selector: 'app-admin-categories',
  imports: [FormsModule],
  template: `
    @if (error()) {
      <div class="notice error">{{ error() }}</div>
    }
    <div class="two-col">
      <div class="panel table-wrap">
        <table class="table">
          <thead>
            <tr><th>Order</th><th>English</th><th>Arabic</th><th>Link name</th><th>Products</th><th></th></tr>
          </thead>
          <tbody>
            @for (c of categories(); track c.id) {
              <tr>
                <td>{{ c.sortOrder }}</td>
                <td>{{ c.nameEn }}</td>
                <td dir="rtl" style="text-align: start">{{ c.nameAr }}</td>
                <td><code>{{ c.slug }}</code></td>
                <td>{{ c.productCount }}</td>
                <td>
                  <div class="actions">
                    <button type="button" class="btn btn-outline btn-sm" (click)="edit(c)">Edit</button>
                    <button type="button" class="btn btn-danger btn-sm" (click)="remove(c)">Delete</button>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <form class="panel" (ngSubmit)="save()">
        <h2 style="font-size: 26px; margin-bottom: 16px">{{ editingId() ? 'Edit category' : 'Add category' }}</h2>
        <div class="field" style="margin-bottom: 14px">
          <label for="cEn">Name (English)</label>
          <input id="cEn" name="nameEn" class="input" [(ngModel)]="draft.nameEn" required (ngModelChange)="autoSlug()" />
        </div>
        <div class="field" style="margin-bottom: 14px">
          <label for="cAr">Name (Arabic)</label>
          <input id="cAr" name="nameAr" class="input" dir="rtl" [(ngModel)]="draft.nameAr" required />
        </div>
        <div class="field" style="margin-bottom: 14px">
          <label for="cSlug">Link name</label>
          <input id="cSlug" name="slug" class="input" [(ngModel)]="draft.slug" required pattern="[a-z0-9-]+" />
          <div class="hint">Lowercase letters, numbers and dashes, e.g. "bags".</div>
        </div>
        <div class="field" style="margin-bottom: 18px">
          <label for="cOrder">Display order</label>
          <input id="cOrder" name="sortOrder" class="input" type="number" [(ngModel)]="draft.sortOrder" />
        </div>
        <div class="btn-row" style="justify-content: start">
          <button class="btn btn-sm" type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save' }}</button>
          @if (editingId()) {
            <button class="btn btn-outline btn-sm" type="button" (click)="reset()">Cancel</button>
          }
        </div>
      </form>
    </div>
  `
})
export class AdminCategoriesComponent {
  private readonly api = inject(ApiService);

  readonly categories = signal<Category[]>([]);
  readonly error = signal('');
  readonly saving = signal(false);
  readonly editingId = signal<number | null>(null);
  draft: CategoryUpsert = { slug: '', nameEn: '', nameAr: '', sortOrder: 10 };
  private slugTouched = false;

  constructor() {
    this.load();
  }

  load(): void {
    this.api.categories().subscribe({
      next: (c) => this.categories.set(c),
      error: (e) => this.error.set(errorMessage(e, 'Could not load categories.'))
    });
  }

  autoSlug(): void {
    if (this.slugTouched || this.editingId()) return;
    this.draft.slug = this.draft.nameEn.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  edit(c: Category): void {
    this.editingId.set(c.id);
    this.slugTouched = true;
    this.draft = { slug: c.slug, nameEn: c.nameEn, nameAr: c.nameAr, sortOrder: c.sortOrder };
  }

  reset(): void {
    this.editingId.set(null);
    this.slugTouched = false;
    this.draft = { slug: '', nameEn: '', nameAr: '', sortOrder: (this.categories().length + 1) * 1 };
  }

  save(): void {
    this.error.set('');
    this.saving.set(true);
    const id = this.editingId();
    const req = id ? this.api.updateCategory(id, this.draft) : this.api.createCategory(this.draft);
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.reset();
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.error.set(errorMessage(e, 'Could not save the category.'));
      }
    });
  }

  remove(c: Category): void {
    if (!confirm(`Delete category "${c.nameEn}"?`)) return;
    this.api.deleteCategory(c.id).subscribe({
      next: () => this.load(),
      error: (e) => this.error.set(errorMessage(e, 'Could not delete the category.'))
    });
  }
}
