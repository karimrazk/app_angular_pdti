import { Routes } from '@angular/router';
import { AccueilComponent } from './components/accueil/accueil.component';

export const routes: Routes = [
  { path: '', component: AccueilComponent },
  {
    path: 'communes', loadComponent: () => import('./components/communes/communes.component').then(m => m.CommunesComponent)
  },
  {
    path: 'tableau-indicateurs', loadComponent: () => import('./components/indicateurs-table/indicateurs-table.component').then(m => m.IndicateursTableComponent)
  },
  {
    path: 'province', loadComponent: () => import('./components/province/province.component').then(m => m.ProvinceComponent)
  },
  // Détail d'une commune par ID
  {
    path: 'communes/:commune',
    loadComponent: () =>
      import('./components/commune-detail/commune-detail.component')
        .then(m => m.CommuneDetailComponent)
  },
  //  Redirection pour tous les autres chemins
  {
    path: '**',
    redirectTo: '',
    pathMatch: 'full'
  }
];
