import { Injectable, computed, effect, signal } from '@angular/core';
import { CartLine, Product } from './models';

const STORAGE_KEY = 'nosa.cart.v1';

@Injectable({ providedIn: 'root' })
export class CartService {
  readonly lines = signal<CartLine[]>(this.load());
  readonly count = computed(() => this.lines().reduce((s, l) => s + l.quantity, 0));
  readonly subtotal = computed(() => this.lines().reduce((s, l) => s + l.price * l.quantity, 0));

  /** Shown briefly after adding an item. */
  readonly flash = signal<string | null>(null);
  private flashTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.lines()));
      } catch {
        /* storage full / private mode */
      }
    });

    // Keep several open tabs in sync.
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) this.lines.set(this.load());
    });
  }

  static key(productId: number, size: string, color: string): string {
    return `${productId}|${size}|${color}`;
  }

  add(product: Product, quantity: number, size: string, color: string, maxPerItem = 20): void {
    const key = CartService.key(product.id, size, color);
    const limit = Math.min(product.stock, maxPerItem);
    this.lines.update((lines) => {
      const existing = lines.find((l) => l.key === key);
      if (existing) {
        return lines.map((l) =>
          l.key === key ? { ...l, quantity: Math.min(limit, l.quantity + quantity), price: product.price, stock: product.stock } : l
        );
      }
      return [
        ...lines,
        {
          key,
          productId: product.id,
          nameEn: product.nameEn,
          nameAr: product.nameAr,
          image: product.images[0] ?? '',
          price: product.price,
          quantity: Math.min(limit, quantity),
          size,
          color,
          stock: product.stock
        }
      ];
    });
  }

  showFlash(text: string): void {
    this.flash.set(text);
    clearTimeout(this.flashTimer);
    this.flashTimer = setTimeout(() => this.flash.set(null), 2600);
  }

  setQuantity(key: string, quantity: number, maxPerItem = 20): void {
    this.lines.update((lines) =>
      lines.map((l) => (l.key === key ? { ...l, quantity: Math.max(1, Math.min(quantity, l.stock, maxPerItem)) } : l))
    );
  }

  remove(key: string): void {
    this.lines.update((lines) => lines.filter((l) => l.key !== key));
  }

  clear(): void {
    this.lines.set([]);
  }

  /**
   * Re-checks the bag against the live catalogue: updates prices and stock,
   * removes products that were hidden or deleted. Returns true if anything changed.
   */
  reconcile(products: Product[]): boolean {
    const byId = new Map(products.map((p) => [p.id, p]));
    let changed = false;
    const next: CartLine[] = [];
    for (const line of this.lines()) {
      const p = byId.get(line.productId);
      if (!p || p.stock <= 0) {
        changed = true;
        continue;
      }
      const quantity = Math.min(line.quantity, p.stock);
      if (p.price !== line.price || quantity !== line.quantity || p.stock !== line.stock) changed = true;
      next.push({ ...line, price: p.price, quantity, stock: p.stock, nameEn: p.nameEn, nameAr: p.nameAr, image: p.images[0] ?? line.image });
    }
    if (changed) this.lines.set(next);
    return changed;
  }

  private load(): CartLine[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((l) => l && typeof l.productId === 'number' && l.quantity > 0) : [];
    } catch {
      return [];
    }
  }
}
