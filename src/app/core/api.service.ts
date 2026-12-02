import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  Competition, CompetitionRequest, CotesRequest, DepotRequest, Equipe, EquipeRequest, Match, MatchRequest,
  Page, Pari, PariRequest, Portefeuille, ResultatRequest, Sport, SportRequest, Stats, StatutMatch, StatutPari,
  Utilisateur
} from './models';

const API = environment.apiUrl;

function params(obj: Record<string, string | number | null | undefined>): HttpParams {
  let p = new HttpParams();
  for (const [k, v] of Object.entries(obj)) {
    if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
  }
  return p;
}

/** Catalogue public : matchs, sports, compétitions, équipes. */
@Injectable({ providedIn: 'root' })
export class CatalogueApi {
  private readonly http = inject(HttpClient);

  matchs(f: { sportId?: number | null; competitionId?: number | null; date?: string | null; page?: number; size?: number }): Observable<Page<Match>> {
    return this.http.get<Page<Match>>(`${API}/matches`, { params: params({ ...f }) });
  }
  match(id: number): Observable<Match> { return this.http.get<Match>(`${API}/matches/${id}`); }
  sports(): Observable<Sport[]> { return this.http.get<Sport[]>(`${API}/sports`); }
  competitions(sportId?: number | null): Observable<Competition[]> {
    return this.http.get<Competition[]>(`${API}/competitions`, { params: params({ sportId }) });
  }
  equipes(sportId?: number | null): Observable<Equipe[]> {
    return this.http.get<Equipe[]>(`${API}/teams`, { params: params({ sportId }) });
  }
}

/** Paris du parieur connecté. */
@Injectable({ providedIn: 'root' })
export class BetApi {
  private readonly http = inject(HttpClient);
  placer(req: PariRequest): Observable<Pari> { return this.http.post<Pari>(`${API}/bets`, req); }
  mesParis(statut?: StatutPari | null): Observable<Pari[]> {
    return this.http.get<Pari[]>(`${API}/bets/me`, { params: params({ statut }) });
  }
}

/** Portefeuille : le solde est un signal partagé (en-tête, coupon, page portefeuille). */
@Injectable({ providedIn: 'root' })
export class WalletApi {
  private readonly http = inject(HttpClient);
  readonly solde = signal<number | null>(null);

  charger(): Observable<Portefeuille> {
    return this.http.get<Portefeuille>(`${API}/wallet`).pipe(tap((w) => this.solde.set(w.solde)));
  }
  deposer(req: DepotRequest): Observable<Portefeuille> {
    return this.http.post<Portefeuille>(`${API}/wallet/deposit`, req).pipe(tap((w) => this.solde.set(w.solde)));
  }
  /** Rafraîchit uniquement le solde (silencieux en cas d'erreur). */
  rafraichir(): void { this.charger().subscribe({ error: () => undefined }); }
  reset(): void { this.solde.set(null); }
}

/** Équipes favorites. */
@Injectable({ providedIn: 'root' })
export class FavoriApi {
  private readonly http = inject(HttpClient);
  /** Identifiants des équipes favorites, partagés par toutes les pages. */
  readonly ids = signal<Set<number>>(new Set());

  private maj(list: Equipe[]): Equipe[] { this.ids.set(new Set(list.map((e) => e.id))); return list; }

  lister(): Observable<Equipe[]> { return this.http.get<Equipe[]>(`${API}/favorites`).pipe(tap((l) => this.maj(l))); }
  ajouter(id: number): Observable<Equipe[]> { return this.http.put<Equipe[]>(`${API}/favorites/${id}`, {}).pipe(tap((l) => this.maj(l))); }
  retirer(id: number): Observable<Equipe[]> { return this.http.delete<Equipe[]>(`${API}/favorites/${id}`).pipe(tap((l) => this.maj(l))); }
  matchs(): Observable<Match[]> { return this.http.get<Match[]>(`${API}/favorites/matches`); }
  reset(): void { this.ids.set(new Set()); }
}

/** Administration. */
@Injectable({ providedIn: 'root' })
export class AdminApi {
  private readonly http = inject(HttpClient);

  stats(): Observable<Stats> { return this.http.get<Stats>(`${API}/admin/stats`); }

  matchs(statut: StatutMatch | null, page: number, size = 10): Observable<Page<Match>> {
    return this.http.get<Page<Match>>(`${API}/admin/matches`, { params: params({ statut, page, size }) });
  }
  creerMatch(req: MatchRequest): Observable<Match> { return this.http.post<Match>(`${API}/admin/matches`, req); }
  modifierMatch(id: number, req: MatchRequest): Observable<Match> { return this.http.put<Match>(`${API}/admin/matches/${id}`, req); }
  supprimerMatch(id: number): Observable<void> { return this.http.delete<void>(`${API}/admin/matches/${id}`); }
  modifierCotes(id: number, req: CotesRequest): Observable<Match> { return this.http.put<Match>(`${API}/admin/matches/${id}/cotes`, req); }
  saisirResultat(id: number, req: ResultatRequest): Observable<Match> { return this.http.post<Match>(`${API}/admin/matches/${id}/resultat`, req); }
  annulerMatch(id: number): Observable<Match> { return this.http.post<Match>(`${API}/admin/matches/${id}/annuler`, {}); }

  utilisateurs(page: number, size = 10): Observable<Page<Utilisateur>> {
    return this.http.get<Page<Utilisateur>>(`${API}/admin/users`, { params: params({ page, size }) });
  }
  bloquer(id: number): Observable<Utilisateur> { return this.http.patch<Utilisateur>(`${API}/admin/users/${id}/block`, {}); }
  debloquer(id: number): Observable<Utilisateur> { return this.http.patch<Utilisateur>(`${API}/admin/users/${id}/unblock`, {}); }

  paris(statut: StatutPari | null, page: number, size = 10): Observable<Page<Pari>> {
    return this.http.get<Page<Pari>>(`${API}/admin/bets`, { params: params({ statut, page, size }) });
  }

  creerSport(req: SportRequest): Observable<Sport> { return this.http.post<Sport>(`${API}/admin/sports`, req); }
  modifierSport(id: number, req: SportRequest): Observable<Sport> { return this.http.put<Sport>(`${API}/admin/sports/${id}`, req); }
  supprimerSport(id: number): Observable<void> { return this.http.delete<void>(`${API}/admin/sports/${id}`); }
  creerCompetition(req: CompetitionRequest): Observable<Competition> { return this.http.post<Competition>(`${API}/admin/competitions`, req); }
  modifierCompetition(id: number, req: CompetitionRequest): Observable<Competition> { return this.http.put<Competition>(`${API}/admin/competitions/${id}`, req); }
  supprimerCompetition(id: number): Observable<void> { return this.http.delete<void>(`${API}/admin/competitions/${id}`); }
  creerEquipe(req: EquipeRequest): Observable<Equipe> { return this.http.post<Equipe>(`${API}/admin/teams`, req); }
  modifierEquipe(id: number, req: EquipeRequest): Observable<Equipe> { return this.http.put<Equipe>(`${API}/admin/teams/${id}`, req); }
  supprimerEquipe(id: number): Observable<void> { return this.http.delete<void>(`${API}/admin/teams/${id}`); }
}
