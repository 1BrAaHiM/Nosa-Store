import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../core/models';
import { SHARED_PIPES } from '../core/pipes';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, ...SHARED_PIPES],
  template: `
    @let p = product();
    <a class="p-card" [routerLink]="['/product', p.id]" [style.animation-delay.ms]="delay()">
      <div class="p-card-media">
        <img [src]="p.images[0]" [alt]="p | pick: 'name'" loading="lazy" />
        @if (p.stock <= 0) {
          <span class="p-tag sold">{{ 'product.soldOut' | t }}</span>
        } @else if (p.oldPrice && p.oldPrice > p.price) {
          <span class="p-tag">{{ 'product.sale' | t }}</span>
        }
      </div>
      <h3 class="p-card-name">{{ p | pick: 'name' }}</h3>
      <div class="price-row">
        <span class="price-now">{{ p.price | money }}</span>
        @if (p.oldPrice && p.oldPrice > p.price) {
          <span class="price-old">{{ p.oldPrice | money }}</span>
        }
      </div>
    </a>
  `
})
export class ProductCardComponent {
  readonly product = input.required<Product>();
  readonly delay = input(0);
}
