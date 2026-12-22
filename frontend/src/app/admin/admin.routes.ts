import { Routes } from '@angular/router';
import { AdminShellComponent } from './admin-shell.component';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminShellComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'orders' },
      { path: 'orders', loadComponent: () => import('./admin-orders.component').then((m) => m.AdminOrdersComponent) },
      { path: 'products', loadComponent: () => import('./admin-products.component').then((m) => m.AdminProductsComponent) },
      { path: 'products/new', loadComponent: () => import('./product-form.component').then((m) => m.ProductFormComponent) },
      { path: 'products/:id', loadComponent: () => import('./product-form.component').then((m) => m.ProductFormComponent) },
      { path: 'categories', loadComponent: () => import('./admin-categories.component').then((m) => m.AdminCategoriesComponent) }
    ]
  }
];
