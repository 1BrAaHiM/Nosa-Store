import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/home.component').then((m) => m.HomeComponent), title: 'NOSA STORE' },
  { path: 'shop', loadComponent: () => import('./pages/shop.component').then((m) => m.ShopComponent), title: 'Shop · NOSA STORE' },
  {
    path: 'product/:id',
    loadComponent: () => import('./pages/product.component').then((m) => m.ProductComponent),
    title: 'NOSA STORE'
  },
  { path: 'cart', loadComponent: () => import('./pages/cart.component').then((m) => m.CartComponent), title: 'Bag · NOSA STORE' },
  {
    path: 'checkout',
    loadComponent: () => import('./pages/checkout.component').then((m) => m.CheckoutComponent),
    title: 'Checkout · NOSA STORE'
  },
  {
    path: 'order/:number',
    loadComponent: () => import('./pages/order-success.component').then((m) => m.OrderSuccessComponent),
    title: 'Order received · NOSA STORE'
  },
  {
    path: 'admin',
    loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES),
    title: 'Admin · NOSA STORE'
  },
  { path: '**', redirectTo: '' }
];
