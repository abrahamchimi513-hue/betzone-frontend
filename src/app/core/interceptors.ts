import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { LoadingService } from './loading.service';
import { ToastService } from './toast.service';

const isApi = (url: string) => url.startsWith(environment.apiUrl);
const isAuthCall = (url: string) => url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/google');

/** Ajoute le jeton JWT aux appels vers l'API. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token();
  if (token && isApi(req.url)) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
  return next(req);
};

/** Compte les requêtes en cours pour afficher le spinner global. */
export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isApi(req.url)) return next(req);
  const loading = inject(LoadingService);
  loading.start();
  return next(req).pipe(finalize(() => loading.stop()));
};

/** Session expirée (401 hors connexion) : on déconnecte et on renvoie vers /connexion. */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);
  const router = inject(Router);
  return next(req).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && isApi(req.url) && !isAuthCall(req.url) && auth.token()) {
        auth.logout(false);
        toast.info('Votre session a expiré, veuillez vous reconnecter.');
        void router.navigateByUrl('/connexion');
      }
      return throwError(() => err);
    })
  );
};
