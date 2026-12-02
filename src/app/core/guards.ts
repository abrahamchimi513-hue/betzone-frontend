import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Réservé aux utilisateurs connectés. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isLoggedIn()) return true;
  return router.createUrlTree(['/connexion'], { queryParams: { retour: state.url } });
};

/** Réservé aux visiteurs non connectés (connexion / inscription). */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isLoggedIn() ? router.createUrlTree([auth.isAdmin() ? '/admin' : '/']) : true;
};

/** Réservé aux parieurs (portefeuille, paris, favoris). */
export const parieurGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isLoggedIn()) return router.createUrlTree(['/connexion'], { queryParams: { retour: state.url } });
  return auth.isParieur() ? true : router.createUrlTree(['/acces-refuse']);
};

/** Réservé aux administrateurs. */
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isLoggedIn()) return router.createUrlTree(['/connexion'], { queryParams: { retour: state.url } });
  return auth.isAdmin() ? true : router.createUrlTree(['/acces-refuse']);
};
