import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';
import { Category, ProductUpsert } from '../core/models';

const splitList = (v: string): string[] =>
  v
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

@Component({
  selector: 'app-product-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div style="margin-bottom: 18px"><a routerLink="/admin/products" class="link-underline">← All products</a></div>
    <form class="panel" [formGroup]="form" (ngSubmit)="save()" novalidate>
      <h2 style="font-size: 30px; margin-bottom: 20px">{{ isNew() ? 'Add product' : 'Edit product' }}</h2>

      @if (error()) {
        <div class="notice error" role="alert">{{ error() }}</div>
      }

      <div class="form-grid">
        <div class="field">
          <label for="nameEn">Name (English) *</label>
          <input id="nameEn" class="input" formControlName="nameEn" [class.invalid]="bad('nameEn')" />
        </div>
        <div class="field">
          <label for="nameAr">Name (Arabic) *</label>
          <input id="nameAr" class="input" formControlName="nameAr" dir="rtl" [class.invalid]="bad('nameAr')" />
        </div>
        <div class="field">
          <label for="descEn">Description (English)</label>
          <textarea id="descEn" class="textarea" formControlName="descriptionEn"></textarea>
        </div>
        <div class="field">
          <label for="descAr">Description (Arabic)</label>
          <textarea id="descAr" class="textarea" formControlName="descriptionAr" dir="rtl"></textarea>
        </div>
        <div class="field">
          <label for="price">Price (EGP) *</label>
          <input id="price" class="input" type="number" min="1" step="1" formControlName="price" [class.invalid]="bad('price')" />
        </div>
        <div class="field">
          <label for="oldPrice">Old price (optional, shows "Sale")</label>
          <input id="oldPrice" class="input" type="number" min="0" step="1" formControlName="oldPrice" />
        </div>
        <div class="field">
          <label for="category">Category *</label>
          <select id="category" class="select" formControlName="categoryId" [class.invalid]="bad('categoryId')">
            <option [ngValue]="0" disabled>Choose…</option>
            @for (c of categories(); track c.id) {
              <option [ngValue]="c.id">{{ c.nameEn }} / {{ c.nameAr }}</option>
            }
          </select>
        </div>
        <div class="field">
          <label for="stock">Stock (pieces available) *</label>
          <input id="stock" class="input" type="number" min="0" step="1" formControlName="stock" [class.invalid]="bad('stock')" />
        </div>
        <div class="field">
          <label for="sizes">Sizes</label>
          <input id="sizes" class="input" formControlName="sizes" placeholder="S, M, L, XL" />
          <div class="hint">Separate with commas. Leave empty if there is no size.</div>
        </div>
        <div class="field">
          <label for="colors">Colors</label>
          <input id="colors" class="input" formControlName="colors" placeholder="Black, Ivory" />
          <div class="hint">Separate with commas. Leave empty if there is no color choice.</div>
        </div>

        <div class="field full">
          <label>Photos * <span class="muted">(first photo is the main one)</span></label>
          <div class="img-list">
            @for (img of images(); track img; let i = $index) {
              <div class="img-item">
                <img [src]="img" alt="" />
                <div class="img-actions">
                  <button type="button" (click)="move(i, -1)" [disabled]="i === 0" aria-label="Move left">◀</button>
                  <button type="button" (click)="removeImage(i)">Remove</button>
                  <button type="button" (click)="move(i, 1)" [disabled]="i === images().length - 1" aria-label="Move right">▶</button>
                </div>
              </div>
            }
            <label class="upload-box">
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple class="visually-hidden" (change)="upload($event)" />
              {{ uploading() ? 'Uploading…' : '+ Upload photos' }}
            </label>
          </div>
          @if (imageError()) {
            <div class="form-error">{{ imageError() }}</div>
          }
        </div>

        <div class="field full" style="display: flex; gap: 28px; flex-wrap: wrap">
          <label class="check"><input type="checkbox" formControlName="isActive" /> Visible in shop</label>
          <label class="check"><input type="checkbox" formControlName="isFeatured" /> Featured on home page</label>
        </div>
      </div>

      <div class="btn-row" style="justify-content: start; margin-top: 26px">
        <button class="btn" type="submit" [disabled]="saving() || uploading()">{{ saving() ? 'Saving…' : 'Save product' }}</button>
        <a routerLink="/admin/products" class="btn btn-outline">Cancel</a>
      </div>
    </form>
  `
})
export class ProductFormComponent {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  /** Route param; undefined on /admin/products/new */
  readonly id = input<string | undefined>();

  readonly categories = signal<Category[]>([]);
  readonly images = signal<string[]>([]);
  readonly saving = signal(false);
  readonly uploading = signal(false);
  readonly error = signal('');
  readonly imageError = signal('');
  readonly isNew = signal(true);

  readonly form = this.fb.nonNullable.group({
    nameEn: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    nameAr: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    descriptionEn: ['', Validators.maxLength(2000)],
    descriptionAr: ['', Validators.maxLength(2000)],
    price: [0, [Validators.required, Validators.min(0.01)]],
    oldPrice: [null as number | null],
    categoryId: [0, [Validators.required, Validators.min(1)]],
    stock: [10, [Validators.required, Validators.min(0)]],
    sizes: [''],
    colors: [''],
    isActive: [true],
    isFeatured: [false]
  });

  constructor() {
    this.api.categories().subscribe({ next: (c) => this.categories.set(c), error: () => undefined });

    effect(() => {
      const raw = this.id();
      untracked(() => {
        const id = raw ? Number(raw) : NaN;
        this.isNew.set(!Number.isFinite(id));
        if (Number.isFinite(id)) this.loadProduct(id);
      });
    });
  }

  private loadProduct(id: number): void {
    // Admin list includes hidden products, so use it to find the one to edit.
    this.api.adminProducts().subscribe({
      next: (list) => {
        const p = list.find((x) => x.id === id);
        if (!p) {
          this.error.set('Product not found.');
          return;
        }
        this.form.patchValue({
          nameEn: p.nameEn,
          nameAr: p.nameAr,
          descriptionEn: p.descriptionEn,
          descriptionAr: p.descriptionAr,
          price: p.price,
          oldPrice: p.oldPrice,
          categoryId: p.categoryId,
          stock: p.stock,
          sizes: p.sizes.join(', '),
          colors: p.colors.join(', '),
          isActive: p.isActive,
          isFeatured: p.isFeatured
        });
        this.images.set([...p.images]);
      },
      error: (e) => this.error.set(errorMessage(e, 'Could not load the product.'))
    });
  }

  bad(name: 'nameEn' | 'nameAr' | 'price' | 'categoryId' | 'stock'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  upload(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const files = Array.from(inputEl.files ?? []);
    inputEl.value = '';
    if (!files.length) return;
    this.imageError.set('');
    this.uploading.set(true);

    let remaining = files.length;
    for (const file of files) {
      if (file.size > 8 * 1024 * 1024) {
        this.imageError.set(`"${file.name}" is larger than 8 MB.`);
        if (--remaining === 0) this.uploading.set(false);
        continue;
      }
      this.api.uploadImage(file).subscribe({
        next: (res) => {
          this.images.update((list) => [...list, res.url]);
          if (--remaining === 0) this.uploading.set(false);
        },
        error: (e) => {
          this.imageError.set(errorMessage(e, `Could not upload "${file.name}".`));
          if (--remaining === 0) this.uploading.set(false);
        }
      });
    }
  }

  removeImage(i: number): void {
    this.images.update((list) => list.filter((_, idx) => idx !== i));
  }

  move(i: number, dir: number): void {
    this.images.update((list) => {
      const next = [...list];
      const j = i + dir;
      if (j < 0 || j >= next.length) return list;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  save(): void {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Please fill in the required fields marked with *.');
      return;
    }
    if (!this.images().length) {
      this.imageError.set('Add at least one photo.');
      return;
    }
    const v = this.form.getRawValue();
    const dto: ProductUpsert = {
      nameEn: v.nameEn,
      nameAr: v.nameAr,
      descriptionEn: v.descriptionEn,
      descriptionAr: v.descriptionAr,
      price: Number(v.price),
      oldPrice: v.oldPrice ? Number(v.oldPrice) : null,
      categoryId: Number(v.categoryId),
      stock: Math.floor(Number(v.stock)),
      sizes: splitList(v.sizes),
      colors: splitList(v.colors),
      isActive: v.isActive,
      isFeatured: v.isFeatured,
      images: this.images()
    };

    this.saving.set(true);
    const id = Number(this.id());
    const request = this.isNew() ? this.api.createProduct(dto) : this.api.updateProduct(id, dto);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/admin/products']);
      },
      error: (e) => {
        this.saving.set(false);
        this.error.set(errorMessage(e, 'Could not save the product.'));
      }
    });
  }
}
