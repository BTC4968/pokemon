import { Routes } from '@angular/router';
import { ShellComponent } from './features/layout/shell.component';

/** Application route tree with animated feature children. */
export const routes: Routes = [
  {
    path: '',
    component: ShellComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'pokedex' },
      {
        path: 'pokedex',
        loadComponent: () =>
          import('./features/pokedex/pokedex.component').then((m) => m.PokedexComponent),
      },
      {
        path: 'teams',
        loadComponent: () =>
          import('./features/team-builder/team-builder.component').then((m) => m.TeamBuilderComponent),
      },
      {
        path: 'battles',
        loadComponent: () =>
          import('./features/battles/battles.component').then((m) => m.BattlesComponent),
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/profile/profile.component').then((m) => m.ProfileComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'pokedex' },
];
