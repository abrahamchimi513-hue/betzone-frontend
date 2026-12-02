import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FavoriApi } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { BetslipService } from '../core/betslip.service';
import { Match } from '../core/models';
import { ToastService } from '../core/toast.service';
import { ISSUES, ISSUE_SHORT, coteDe, errorMessage } from '../core/util';
import { IconComponent } from './icon.component';

/** Ligne de match façon bookmaker : équipes, heure et trois boutons de cotes 1 / X / 2. */
@Component({
  selector: 'app-match-row',
  standalone: true,
  imports: [IconComponent, DatePipe, DecimalPipe, RouterLink],
  template: `
    <div class="mr">
      <div class="mr-info">
        <a class="mr-time" [routerLink]="['/matchs', match().id]">
          <b>{{ match().coupEnvoi | date: 'HH:mm' }}</b>
          <span>{{ match().coupEnvoi | date: 'dd/MM' }}</span>
        </a>
        <a class="mr-teams" [routerLink]="['/matchs', match().id]">
          <span>{{ match().equipeDomicile.nom }}</span>
          <span>{{ match().equipeExterieur.nom }}</span>
        </a>
        @if (auth.isParieur()) {
          <div class="favs">
            <button type="button" class="star" [class.on]="estFavori(match().equipeDomicile.id)"
                    (click)="basculer(match().equipeDomicile.id)" [attr.aria-label]="'Favori ' + match().equipeDomicile.nom"><app-icon name="star" [size]="18" [filled]="estFavori(match().equipeDomicile.id)" /></button>
            <button type="button" class="star" [class.on]="estFavori(match().equipeExterieur.id)"
                    (click)="basculer(match().equipeExterieur.id)" [attr.aria-label]="'Favori ' + match().equipeExterieur.nom"><app-icon name="star" [size]="18" [filled]="estFavori(match().equipeExterieur.id)" /></button>
          </div>
        }
      </div>
      <div class="odds">
        @for (i of issues; track i) {
          <button type="button" class="odd" [class.selected]="slip.isSelected(match().id, i)"
                  [disabled]="cote(i) === null || match().statut !== 'PROGRAMME'"
                  (click)="slip.toggle(match(), i)">
            <small>{{ short[i] }}</small>
            <b>{{ cote(i) === null ? '–' : (cote(i) | number: '1.2-2') }}</b>
          </button>
        }
      </div>
    </div>
  `,
  styles: [`
    .mr { display: grid; gap: 8px; padding: 10px 12px; border-bottom: 1px solid var(--line); }
    .mr:last-child { border-bottom: 0; }
    .mr-info { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .mr-time { display: flex; flex-direction: column; align-items: center; min-width: 46px; color: var(--muted); font-size: .75rem; line-height: 1.2; }
    .mr-time b { color: var(--text); font-size: .9rem; }
    .mr-time:hover, .mr-teams:hover { text-decoration: none; }
    .mr-teams { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; color: var(--text); font-weight: 600; }
    .mr-teams span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .favs { display: flex; flex-direction: column; gap: 2px; }
    .star { border: 0; background: transparent; color: #c5cdc8; font-size: 1rem; line-height: 1; padding: 2px 6px; }
    .star.on { color: var(--yellow-dark); }
    @media (min-width: 700px) {
      .mr { grid-template-columns: 1fr minmax(240px, 300px); align-items: center; gap: 18px; }
    }
  `]
})
export class MatchRowComponent {
  readonly match = input.required<Match>();
  readonly slip = inject(BetslipService);
  readonly auth = inject(AuthService);
  private readonly favoris = inject(FavoriApi);
  private readonly toast = inject(ToastService);

  readonly issues = ISSUES;
  readonly short = ISSUE_SHORT;
  private readonly cotes = computed(() => this.match().cotes);

  cote(i: (typeof ISSUES)[number]): number | null { return coteDe(this.cotes(), i); }
  estFavori(id: number): boolean { return this.favoris.ids().has(id); }

  basculer(id: number): void {
    const req = this.estFavori(id) ? this.favoris.retirer(id) : this.favoris.ajouter(id);
    req.subscribe({ error: (e: unknown) => this.toast.error(errorMessage(e)) });
  }
}
