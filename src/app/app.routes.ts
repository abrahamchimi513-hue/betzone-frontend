import { Routes } from '@angular/router';
import { adminGuard, guestGuard, parieurGuard } from './core/guards';

export const routes: Routes = [
  { path: '', title: 'BetZone · Paris sportifs', loadComponent: () => import('./pages/home.component').then((m) => m.HomeComponent) },
  { path: 'matchs/:id', title: 'Match · BetZone', loadComponent: () => import('./pages/match-detail.component').then((m) => m.MatchDetailComponent) },
  { path: 'connexion', title: 'Connexion · BetZone', canActivate: [guestGuard], loadComponent: () => import('./pages/login.component').then((m) => m.LoginComponent) },
  { path: 'inscription', title: 'Inscription · BetZone', canActivate: [guestGuard], loadComponent: () => import('./pages/register.component').then((m) => m.RegisterComponent) },
  { path: 'portefeuille', title: 'Portefeuille · BetZone', canActivate: [parieurGuard], loadComponent: () => import('./pages/wallet.component').then((m) => m.WalletComponent) },
  { path: 'mes-paris', title: 'Mes paris · BetZone', canActivate: [parieurGuard], loadComponent: () => import('./pages/my-bets.component').then((m) => m.MyBetsComponent) },
  { path: 'favoris', title: 'Favoris · BetZone', canActivate: [parieurGuard], loadComponent: () => import('./pages/favorites.component').then((m) => m.FavoritesComponent) },
  { path: 'profil', title: 'Profil · BetZone', canActivate: [parieurGuard], loadComponent: () => import('./pages/profile.component').then((m) => m.ProfileComponent) },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./pages/admin/admin-shell.component').then((m) => m.AdminShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'tableau-de-bord' },
      { path: 'tableau-de-bord', title: 'Tableau de bord · Admin', loadComponent: () => import('./pages/admin/admin-dashboard.component').then((m) => m.AdminDashboardComponent) },
      { path: 'matchs', title: 'Matchs · Admin', loadComponent: () => import('./pages/admin/admin-matches.component').then((m) => m.AdminMatchesComponent) },
      { path: 'catalogue', title: 'Catalogue · Admin', loadComponent: () => import('./pages/admin/admin-catalogue.component').then((m) => m.AdminCatalogueComponent) },
      { path: 'utilisateurs', title: 'Utilisateurs · Admin', loadComponent: () => import('./pages/admin/admin-users.component').then((m) => m.AdminUsersComponent) },
      { path: 'paris', title: 'Paris · Admin', loadComponent: () => import('./pages/admin/admin-bets.component').then((m) => m.AdminBetsComponent) }
    ]
  },
  { path: 'acces-refuse', title: 'Accès refusé · BetZone', loadComponent: () => import('./pages/forbidden.component').then((m) => m.ForbiddenComponent) },
  { path: '**', title: 'Page introuvable · BetZone', loadComponent: () => import('./pages/not-found.component').then((m) => m.NotFoundComponent) }
];
