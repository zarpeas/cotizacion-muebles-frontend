import { Routes } from '@angular/router';

export const GESTION_COMERCIAL_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/gestion-comercial/gestion-comercial').then((m) => m.GestionComercial),
  },
];
