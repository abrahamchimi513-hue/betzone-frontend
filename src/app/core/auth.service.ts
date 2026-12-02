import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthResponse, LoginRequest, ProfilRequest, RegisterRequest, Utilisateur } from './models';

const TOKEN_KEY = 'betzone.token';
const USER_KEY = 'betzone.user';

function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value);
  } catch { /* stockage indisponible : la session reste en mémoire */ }
}

declare const google: any;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly base = `${environment.apiUrl}/auth`;

  readonly token = signal<string | null>(read(TOKEN_KEY));
  readonly user = signal<Utilisateur | null>(this.loadUser());

  readonly isLoggedIn = computed(() => !!this.token() && !!this.user());
  readonly isAdmin = computed(() => this.user()?.role === 'ADMIN');
  readonly isParieur = computed(() => this.user()?.role === 'PARIEUR');
  readonly nomComplet = computed(() => {
    const u = this.user();
    return u ? `${u.prenom} ${u.nom}` : '';
  });

  private loadUser(): Utilisateur | null {
    const raw = read(USER_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw) as Utilisateur; } catch { return null; }
  }

  private store(res: AuthResponse): void {
    write(TOKEN_KEY, res.token);
    write(USER_KEY, JSON.stringify(res.utilisateur));
    this.token.set(res.token);
    this.user.set(res.utilisateur);
  }

  login(req: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/login`, req).pipe(tap((r) => this.store(r)));
  }

  register(req: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/register`, req).pipe(tap((r) => this.store(r)));
  }

  loginGoogle(idToken: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/google`, { idToken }).pipe(tap((r) => this.store(r)));
  }

  updateProfile(req: ProfilRequest): Observable<Utilisateur> {
    return this.http.put<Utilisateur>(`${environment.apiUrl}/profile`, req).pipe(
      tap((u) => { write(USER_KEY, JSON.stringify(u)); this.user.set(u); })
    );
  }

  /** Vide la session locale. Si `redirect` est vrai, renvoie vers la page de connexion. */
  logout(redirect = true): void {
    write(TOKEN_KEY, null);
    write(USER_KEY, null);
    this.token.set(null);
    this.user.set(null);
    try { google?.accounts?.id?.disableAutoSelect(); } catch { /* GIS non chargé */ }
    if (redirect) void this.router.navigateByUrl('/connexion');
  }

  get googleEnabled(): boolean { return !!environment.googleClientId; }

  /**
   * Affiche le bouton « Se connecter avec Google » dans `host`.
   * Le script GIS est chargé en différé : on attend sa disponibilité.
   */
  renderGoogleButton(host: HTMLElement, onToken: (idToken: string) => void): void {
    if (!this.googleEnabled) return;
    let tries = 0;
    const timer = setInterval(() => {
      tries++;
      if (typeof google !== 'undefined' && google?.accounts?.id) {
        clearInterval(timer);
        google.accounts.id.initialize({
          client_id: environment.googleClientId,
          callback: (resp: { credential: string }) => onToken(resp.credential)
        });
        google.accounts.id.renderButton(host, {
          theme: 'outline', size: 'large', width: Math.min(host.clientWidth || 320, 400),
          text: 'continue_with', shape: 'pill', locale: 'fr'
        });
      } else if (tries > 50) {
        clearInterval(timer);
      }
    }, 150);
  }
}
