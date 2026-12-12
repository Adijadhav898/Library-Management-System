import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./scroll-animation/scroll-animation').then((m) => m.ScrollAnimation),
  },
  { path: 'login', loadComponent: () => import('./pages/login/login').then((m) => m.Login) },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.Dashboard) },
      { path: 'books', loadComponent: () => import('./pages/books/books').then((m) => m.Books) },
      { path: 'members', loadComponent: () => import('./pages/members/members').then((m) => m.Members) },
      { path: 'staff', canActivate: [adminGuard], loadComponent: () => import('./pages/staff/staff').then((m) => m.Staff) },
      { path: 'loans', loadComponent: () => import('./pages/loans/loans').then((m) => m.Loans) },
    ],
  },
  { path: '**', redirectTo: '' },
];
