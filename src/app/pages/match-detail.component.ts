import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogueApi } from '../core/api.service';
import { BetslipService } from '../core/betslip.service';
import { Match } from '../core/models';
import { ISSUES, ISSUE_LABEL, ISSUE_SHORT, STATUT_MATCH_CLASS, STATUT_MATCH_LABEL, coteDe, errorMessage } from '../core/util';
import { BetFormComponent } from '../shared/bet-form.component';
import { LoaderComponent } from '../shared/state.components';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-match-detail',
  standalone: true,
  imports: [IconComponent, DatePipe, DecimalPipe, RouterLink, LoaderComponent, BetFormComponent],
  template: `
    <section class="container page">
      <a routerLink="/" class="small back"><app-icon name="chevron-left" [size]="16" /> Tous les matchs</a>

      @if (chargement()) {
        <app-loader texte="Chargement du match…" />
      } @else if (erreur()) {
        <div class="card stack" style="margin-top:12px">
          <div class="alert error">{{ erreur() }}</div>
          <a class="btn" routerLink="/">Retour aux matchs</a>
        </div>
      } @else {
        @if (match(); as m) {
        <div class="card board">
          <div class="row between">
            <span class="muted small">{{ m.competition }} · {{ m.sport }}</span>
            <span class="badge" [class]="'badge ' + statutClass[m.statut]">{{ statutLabel[m.statut] }}</span>
          </div>
          <div class="teams">
            <div class="team"><div class="logo">{{ m.equipeDomicile.nom[0] }}</div><b>{{ m.equipeDomicile.nom }}</b><span class="muted small">{{ m.equipeDomicile.ville }}</span></div>
            <div class="vs">
              @if (m.statut === 'TERMINE') { <span class="score">{{ m.scoreDomicile }} - {{ m.scoreExterieur }}</span> }
              @else { <span>VS</span> }
            </div>
            <div class="team"><div class="logo">{{ m.equipeExterieur.nom[0] }}</div><b>{{ m.equipeExterieur.nom }}</b><span class="muted small">{{ m.equipeExterieur.ville }}</span></div>
          </div>
          <p class="center muted small">{{ m.coupEnvoi | date: "EEEE d MMMM y 'à' HH:mm" }}</p>
        </div>

        <div class="card" style="margin-top:12px">
          <h3>Résultat du match (1 X 2)</h3>
          @if (m.statut === 'PROGRAMME') {
            <div class="odds big">
              @for (i of issues; track i) {
                <button type="button" class="odd" [class.selected]="slip.isSelected(m.id, i)" (click)="slip.toggle(m, i)">
                  <small>{{ short[i] }} · {{ label[i] }}</small>
                  <b>{{ cote(i) | number: '1.2-2' }}</b>
                </button>
              }
            </div>
          } @else if (m.statut === 'ANNULE') {
            <div class="alert info">Ce match a été annulé : les paris ont été remboursés.</div>
          } @else {
            <div class="alert info">Ce match est terminé : les paris ne sont plus ouverts.</div>
          }
        </div>

        <!-- Formulaire de pari intégré sur mobile/tablette (le coupon latéral est caché < 1100px) -->
        @if (m.statut === 'PROGRAMME' && slip.selection()?.match?.id === m.id) {
          <div class="card inline-bet" style="margin-top:12px">
            <h3 class="title"><app-icon name="ticket" [size]="20" /> Votre pari</h3>
            <app-bet-form />
          </div>
        }
        }
      }
    </section>
  `,
  styles: [`
    .board { text-align: center; }
    .teams { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px; padding: 18px 0 6px; }
    .team { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 0; }
    .team b { overflow-wrap: anywhere; }
    .logo { width: 56px; height: 56px; border-radius: 50%; background: var(--green-800); color: var(--yellow); font-weight: 900; font-size: 1.5rem; display: flex; align-items: center; justify-content: center; }
    .vs { font-weight: 900; color: var(--muted); font-size: 1.1rem; }
    .score { color: var(--text); font-size: 1.8rem; }
    .odds.big .odd { min-height: 64px; }
    .odds.big .odd small { font-size: .7rem; text-align: center; }
    .odds.big .odd b { font-size: 1.25rem; }
    @media (min-width: 1100px) { .inline-bet { display: none; } }
  `]
})
export class MatchDetailComponent implements OnInit {
  /** Alimenté par withComponentInputBinding() depuis /matchs/:id */
  readonly id = input.required<string>();
  readonly slip = inject(BetslipService);
  private readonly api = inject(CatalogueApi);

  readonly match = signal<Match | null>(null);
  readonly chargement = signal(true);
  readonly erreur = signal('');

  readonly issues = ISSUES;
  readonly short = ISSUE_SHORT;
  readonly label = ISSUE_LABEL;
  readonly statutLabel = STATUT_MATCH_LABEL;
  readonly statutClass = STATUT_MATCH_CLASS;
  readonly cotes = computed(() => this.match()?.cotes ?? []);

  cote(i: (typeof ISSUES)[number]): number | null { return coteDe(this.cotes(), i); }

  ngOnInit(): void {
    const n = Number(this.id());
    if (!Number.isFinite(n)) {
      this.erreur.set('Identifiant de match invalide.');
      this.chargement.set(false);
      return;
    }
    this.api.match(n).subscribe({
      next: (m) => { this.match.set(m); this.chargement.set(false); },
      error: (e: unknown) => { this.erreur.set(errorMessage(e)); this.chargement.set(false); }
    });
  }
}
