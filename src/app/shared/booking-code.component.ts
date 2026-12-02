import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CatalogueApi } from '../core/api.service';
import { BetslipService } from '../core/betslip.service';
import { ToastService } from '../core/toast.service';
import { Issue } from '../core/models';
import { errorMessage } from '../core/util';
import { IconComponent } from './icon.component';

const ISSUE_CAR: Record<Issue, string> = { VICTOIRE_DOMICILE: '1', NUL: 'X', VICTOIRE_EXTERIEUR: '2' };
const CAR_ISSUE: Record<string, Issue> = { '1': 'VICTOIRE_DOMICILE', X: 'NUL', '2': 'VICTOIRE_EXTERIEUR' };

/** Code de réservation : partage et rechargement d'une sélection, sans appel backend dédié. */
@Component({
  selector: 'app-booking-code',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent],
  template: `
    @if (code(); as c) {
      <div class="share">
        <span class="muted small">Code de réservation de ce coupon</span>
        <div class="row between">
          <b class="code">{{ c }}</b>
          <button class="btn sm light" type="button" (click)="copier(c)"><app-icon name="check" [size]="16" /> Copier</button>
        </div>
      </div>
    } @else {
      <div class="load">
        <label for="resa" class="lbl">Code de réservation</label>
        <input id="resa" class="input" type="text" placeholder="Entrer le code de réservation" autocomplete="off"
               [ngModel]="saisie()" (ngModelChange)="saisie.set($event)" (keyup.enter)="charger()">
        @if (erreur()) { <span class="field-error">{{ erreur() }}</span> }
        <button class="btn yellow block" type="button" [disabled]="chargement() || !saisie().trim()" (click)="charger()">
          @if (chargement()) { <span class="spinner dark"></span> Chargement… } @else { Charger le coupon }
        </button>
      </div>
      <div class="vide">
        <span class="big-ic"><app-icon name="ticket" [size]="44" /></span>
        <b>Votre coupon de pari est vide</b>
        <p class="muted small">Cliquez sur une cote pour ajouter une sélection.</p>
        <a class="btn light block" routerLink="/mes-paris">Voir mes paris</a>
      </div>
    }
  `,
  styles: [`
    .share { background: #f4f7f5; border-radius: 10px; padding: 10px 12px; margin-top: 12px; display: grid; gap: 6px; }
    .code { font-size: 1.15rem; letter-spacing: .08em; font-variant-numeric: tabular-nums; }
    .load { display: grid; gap: 8px; background: #f4f7f5; border-radius: 10px; padding: 12px; }
    .lbl { font-weight: 700; }
    .vide { display: grid; gap: 6px; justify-items: center; text-align: center; padding: 18px 0 4px; }
    .vide p { margin: 0 0 8px; }
  `]
})
export class BookingCodeComponent {
  private readonly slip = inject(BetslipService);
  private readonly api = inject(CatalogueApi);
  private readonly toast = inject(ToastService);

  readonly saisie = signal('');
  readonly erreur = signal('');
  readonly chargement = signal(false);

  /** Ex. « BZ-1F-X » : numéro du match en base 36, puis 1 / X / 2. */
  readonly code = computed(() => {
    const s = this.slip.selection();
    return s ? `BZ-${s.match.id.toString(36).toUpperCase()}-${ISSUE_CAR[s.issue]}` : null;
  });

  copier(c: string): void {
    navigator.clipboard?.writeText(c).then(
      () => this.toast.success('Code copié.'),
      () => this.toast.info(`Code : ${c}`)
    );
  }

  charger(): void {
    const m = /^BZ-([0-9A-Z]+)-([1X2])$/.exec(this.saisie().trim().toUpperCase());
    if (!m) { this.erreur.set('Code invalide. Exemple : BZ-1F-X'); return; }
    const id = parseInt(m[1], 36);
    const issue = CAR_ISSUE[m[2]];
    this.chargement.set(true);
    this.erreur.set('');
    this.api.match(id).subscribe({
      next: (match) => {
        this.chargement.set(false);
        if (match.statut !== 'PROGRAMME') { this.erreur.set('Ce match n\'accepte plus de paris.'); return; }
        this.slip.toggle(match, issue);
        if (!this.slip.selection()) { this.erreur.set('Cote indisponible pour ce code.'); return; }
        this.saisie.set('');
        this.toast.success('Coupon chargé.');
      },
      error: (e: unknown) => { this.chargement.set(false); this.erreur.set(errorMessage(e)); }
    });
  }
}
