import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BetApi } from '../core/api.service';
import { Pari, StatutPari } from '../core/models';
import { ISSUE_LABEL, STATUT_PARI_CLASS, STATUT_PARI_LABEL, errorMessage } from '../core/util';
import { EmptyComponent, SkeletonComponent } from '../shared/state.components';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-my-bets',
  standalone: true,
  imports: [IconComponent, DatePipe, DecimalPipe, RouterLink, EmptyComponent, SkeletonComponent],
  template: `
    <section class="container page stack">
      <h1 class="title"><app-icon name="ticket" [size]="24" /> Mes paris</h1>
      <div class="chips">
        <button class="chip" type="button" [class.active]="filtre() === null" (click)="filtrer(null)">Tous</button>
        @for (s of statuts; track s) {
          <button class="chip" type="button" [class.active]="filtre() === s" (click)="filtrer(s)">{{ label[s] }}</button>
        }
      </div>

      @if (chargement()) {
        <app-skeleton [nb]="4" />
      } @else if (erreur()) {
        <div class="alert error">{{ erreur() }}</div>
      } @else if (paris().length === 0) {
        <app-empty icone="ticket" titre="Aucun pari" texte="Vous n'avez pas encore de pari dans cette catégorie.">
          <a class="btn" routerLink="/">Voir les matchs</a>
        </app-empty>
      } @else {
        @for (p of paris(); track p.id) {
          <article class="card bet">
            <div class="row between">
              <span class="muted small">{{ p.competition }} · {{ p.datePari | date: 'dd/MM/yyyy HH:mm' }}</span>
              <span class="badge" [class]="'badge ' + classe[p.statut]">{{ label[p.statut] }}</span>
            </div>
            <a class="match" [routerLink]="['/matchs', p.matchId]">
              {{ p.equipeDomicile }} <span class="muted">vs</span> {{ p.equipeExterieur }}
              @if (p.scoreDomicile !== null) { <b class="score">{{ p.scoreDomicile }} - {{ p.scoreExterieur }}</b> }
            </a>
            <div class="grid cols-2 nums">
              <div><small class="muted">Pronostic</small><div><b>{{ issue[p.issue] }}</b></div></div>
              <div><small class="muted">Cote figée</small><div><b>{{ p.coteFigee | number: '1.2-2' }}</b></div></div>
              <div><small class="muted">Mise</small><div><b>{{ p.mise | number: '1.2-2' }}</b></div></div>
              <div>
                <small class="muted">{{ p.statut === 'GAGNE' ? 'Gain' : 'Gain potentiel' }}</small>
                <div [class.win]="p.statut === 'GAGNE'" [class.lose]="p.statut === 'PERDU'"><b>{{ p.gainPotentiel | number: '1.2-2' }}</b></div>
              </div>
            </div>
          </article>
        }
      }
    </section>
  `,
  styles: [`
    .bet { display: grid; gap: 10px; }
    .match { font-weight: 700; color: var(--text); font-size: 1.05rem; }
    .score { margin-left: 8px; background: #eef1ef; padding: 1px 8px; border-radius: 6px; }
    .nums { grid-template-columns: repeat(2, 1fr); }
    @media (min-width: 700px) { .nums { grid-template-columns: repeat(4, 1fr); } }
  `]
})
export class MyBetsComponent implements OnInit {
  private readonly api = inject(BetApi);

  readonly paris = signal<Pari[]>([]);
  readonly filtre = signal<StatutPari | null>(null);
  readonly chargement = signal(true);
  readonly erreur = signal('');

  readonly statuts: StatutPari[] = ['EN_ATTENTE', 'GAGNE', 'PERDU', 'ANNULE'];
  readonly label = STATUT_PARI_LABEL;
  readonly classe = STATUT_PARI_CLASS;
  readonly issue = ISSUE_LABEL;

  ngOnInit(): void { this.charger(); }

  filtrer(s: StatutPari | null): void { this.filtre.set(s); this.charger(); }

  private charger(): void {
    this.chargement.set(true);
    this.erreur.set('');
    this.api.mesParis(this.filtre()).subscribe({
      next: (l) => { this.paris.set(l); this.chargement.set(false); },
      error: (e: unknown) => { this.erreur.set(errorMessage(e)); this.chargement.set(false); }
    });
  }
}
