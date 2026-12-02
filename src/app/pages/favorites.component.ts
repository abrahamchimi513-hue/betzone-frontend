import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogueApi, FavoriApi } from '../core/api.service';
import { Equipe, Match } from '../core/models';
import { ToastService } from '../core/toast.service';
import { errorMessage } from '../core/util';
import { MatchRowComponent } from '../shared/match-row.component';
import { EmptyComponent, SkeletonComponent } from '../shared/state.components';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-favorites',
  standalone: true,
  imports: [IconComponent, RouterLink, MatchRowComponent, EmptyComponent, SkeletonComponent],
  template: `
    <section class="container page stack">
      <h1 class="title"><app-icon name="star" [size]="24" /> Mes équipes favorites</h1>

      @if (chargement()) {
        <app-skeleton [nb]="3" />
      } @else if (erreur()) {
        <div class="alert error">{{ erreur() }}</div>
      } @else {
        <div class="card">
          <h3>Équipes suivies</h3>
          <div class="row">
            @for (e of toutes(); track e.id) {
              <button type="button" class="chip" [class.active]="favoris.ids().has(e.id)" (click)="basculer(e)">
                <app-icon name="star" [size]="15" [filled]="favoris.ids().has(e.id)" /> {{ e.nom }}
              </button>
            }
          </div>
          @if (toutes().length === 0) { <p class="muted">Aucune équipe disponible.</p> }
        </div>

        <h2>Prochains matchs de vos favoris</h2>
        @if (matchs().length === 0) {
          <app-empty icone="star" titre="Aucun match à suivre" texte="Ajoutez des équipes à vos favoris pour voir leurs prochains matchs ici.">
            <a class="btn" routerLink="/">Voir tous les matchs</a>
          </app-empty>
        } @else {
          <div class="card flush">
            @for (m of matchs(); track m.id) { <app-match-row [match]="m" /> }
          </div>
        }
      }
    </section>
  `
})
export class FavoritesComponent implements OnInit {
  readonly favoris = inject(FavoriApi);
  private readonly catalogue = inject(CatalogueApi);
  private readonly toast = inject(ToastService);

  readonly toutes = signal<Equipe[]>([]);
  readonly matchs = signal<Match[]>([]);
  readonly chargement = signal(true);
  readonly erreur = signal('');

  ngOnInit(): void {
    this.catalogue.equipes().subscribe({
      next: (l) => { this.toutes.set(l); this.chargerMatchs(true); },
      error: (e: unknown) => { this.erreur.set(errorMessage(e)); this.chargement.set(false); }
    });
  }

  private chargerMatchs(premier = false): void {
    this.favoris.matchs().subscribe({
      next: (m) => { this.matchs.set(m); if (premier) this.chargement.set(false); },
      error: (e: unknown) => { this.erreur.set(errorMessage(e)); this.chargement.set(false); }
    });
  }

  basculer(e: Equipe): void {
    const req = this.favoris.ids().has(e.id) ? this.favoris.retirer(e.id) : this.favoris.ajouter(e.id);
    req.subscribe({
      next: () => this.chargerMatchs(),
      error: (err: unknown) => this.toast.error(errorMessage(err))
    });
  }
}
