import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CatalogueApi } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Competition, Match, Sport } from '../core/models';
import { errorMessage } from '../core/util';
import { MatchRowComponent } from '../shared/match-row.component';
import { PagerComponent } from '../shared/pager.component';
import { EmptyComponent, SkeletonComponent } from '../shared/state.components';
import { IconComponent } from '../shared/icon.component';

interface Groupe { competition: string; sport: string; matchs: Match[]; }

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [IconComponent, DatePipe, FormsModule, RouterLink, MatchRowComponent, PagerComponent, EmptyComponent, SkeletonComponent],
  template: `
    <section class="container page">
      @if (!auth.isLoggedIn()) {
        <div class="hero">
          <div>
            <h1>Pariez avec <span>1 000 crédits</span> offerts</h1>
            <p>Football, basket et plus encore. Des crédits virtuels uniquement : zéro argent réel, 100 % fun.</p>
            <div class="row">
              <a class="btn yellow" routerLink="/inscription">Créer mon compte</a>
              <a class="btn ghost-light" routerLink="/connexion">J'ai déjà un compte</a>
            </div>
          </div>
          <div class="hero-ball" aria-hidden="true"><app-icon name="ball" [size]="112" /></div>
        </div>
      }

      <div class="chips" role="tablist" aria-label="Sports">
        <button class="chip" type="button" [class.active]="sportId() === null" (click)="choisirSport(null)">Tous</button>
        @for (s of sports(); track s.id) {
          <button class="chip" type="button" [class.active]="sportId() === s.id" (click)="choisirSport(s.id)">{{ s.nom }}</button>
        }
      </div>

      <div class="filters card">
        <div class="field">
          <label for="comp">Compétition</label>
          <select id="comp" class="input" [ngModel]="competitionId()" (ngModelChange)="choisirCompetition($event)">
            <option [ngValue]="null">Toutes les compétitions</option>
            @for (c of competitions(); track c.id) { <option [ngValue]="c.id">{{ c.nom }}</option> }
          </select>
        </div>
        <div class="field">
          <label for="date">Date</label>
          <input id="date" class="input" type="date" [ngModel]="date()" (ngModelChange)="choisirDate($event)">
        </div>
        @if (filtresActifs()) {
          <button class="btn light sm" type="button" (click)="reinitialiser()">Réinitialiser</button>
        }
      </div>

      @if (erreur()) {
        <div class="alert error">{{ erreur() }} <button class="btn sm light" type="button" (click)="charger()">Réessayer</button></div>
      }

      @if (chargement()) {
        <app-skeleton [nb]="5" />
      } @else if (groupes().length === 0 && !erreur()) {
        <app-empty icone="ball" titre="Aucun match à venir" texte="Aucun match ne correspond à vos filtres pour le moment.">
          @if (filtresActifs()) { <button class="btn" type="button" (click)="reinitialiser()">Voir tous les matchs</button> }
        </app-empty>
      } @else {
        @for (g of groupes(); track g.competition) {
          <div class="card flush group">
            <div class="group-head"><b>{{ g.competition }}</b><span class="muted small">{{ g.sport }}</span></div>
            @for (m of g.matchs; track m.id) {
              <app-match-row [match]="m" />
            }
          </div>
        }
        <app-pager [page]="page()" [totalPages]="totalPages()" (changer)="allerPage($event)" />
      }
    </section>
  `,
  styles: [`
    .hero { display: flex; align-items: center; justify-content: space-between; gap: 12px; background: linear-gradient(135deg, var(--green-800), var(--green-600)); color: #fff; border-radius: 16px; padding: 20px 18px; margin-bottom: 14px; overflow: hidden; }
    .hero h1 { font-size: 1.45rem; } .hero h1 span { color: var(--yellow); }
    .hero p { color: #d3e6dc; max-width: 520px; }
    .hero-ball { color: var(--yellow); opacity: .9; display: none; }
    .btn.ghost-light { background: transparent; color: #fff; border: 1.5px solid rgba(255,255,255,.55); }
    .filters { display: grid; gap: 0 12px; margin: 6px 0 12px; padding-bottom: 2px; align-items: end; }
    .group { margin-bottom: 12px; }
    .group-head { display: flex; justify-content: space-between; align-items: center; padding: 10px 12px; background: var(--green-800); color: #fff; }
    .group-head .muted { color: #9ec2b1; }
    @media (min-width: 640px) {
      .hero { padding: 28px; } .hero h1 { font-size: 2rem; } .hero-ball { display: block; }
      .filters { grid-template-columns: 1fr 1fr auto; }
      .filters .btn { margin-bottom: 12px; }
    }
  `]
})
export class HomeComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(CatalogueApi);

  readonly sports = signal<Sport[]>([]);
  readonly competitions = signal<Competition[]>([]);
  readonly matchs = signal<Match[]>([]);
  readonly sportId = signal<number | null>(null);
  readonly competitionId = signal<number | null>(null);
  readonly date = signal<string>('');
  readonly page = signal(0);
  readonly totalPages = signal(0);
  readonly chargement = signal(true);
  readonly erreur = signal('');

  readonly filtresActifs = computed(() => this.sportId() !== null || this.competitionId() !== null || !!this.date());

  /** Regroupe les matchs de la page par compétition (affichage façon bookmaker). */
  readonly groupes = computed<Groupe[]>(() => {
    const map = new Map<string, Groupe>();
    for (const m of this.matchs()) {
      const key = `${m.competitionId}`;
      if (!map.has(key)) map.set(key, { competition: m.competition, sport: m.sport, matchs: [] });
      map.get(key)!.matchs.push(m);
    }
    return [...map.values()];
  });

  ngOnInit(): void {
    this.api.sports().subscribe({ next: (s) => this.sports.set(s), error: () => undefined });
    this.chargerCompetitions();
    this.charger();
  }

  private chargerCompetitions(): void {
    this.api.competitions(this.sportId()).subscribe({ next: (c) => this.competitions.set(c), error: () => undefined });
  }

  charger(): void {
    this.chargement.set(true);
    this.erreur.set('');
    this.api.matchs({ sportId: this.sportId(), competitionId: this.competitionId(), date: this.date() || null, page: this.page(), size: 10 }).subscribe({
      next: (p) => {
        this.matchs.set(p.contenu);
        this.totalPages.set(p.totalPages);
        this.chargement.set(false);
      },
      error: (e: unknown) => {
        this.matchs.set([]);
        this.erreur.set(errorMessage(e));
        this.chargement.set(false);
      }
    });
  }

  choisirSport(id: number | null): void {
    this.sportId.set(id);
    this.competitionId.set(null);
    this.page.set(0);
    this.chargerCompetitions();
    this.charger();
  }
  choisirCompetition(id: number | null): void { this.competitionId.set(id); this.page.set(0); this.charger(); }
  choisirDate(d: string): void { this.date.set(d ?? ''); this.page.set(0); this.charger(); }
  allerPage(p: number): void { this.page.set(p); this.charger(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  reinitialiser(): void {
    this.sportId.set(null); this.competitionId.set(null); this.date.set(''); this.page.set(0);
    this.chargerCompetitions();
    this.charger();
  }
}
