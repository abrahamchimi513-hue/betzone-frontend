import { CurrencyPipe, DecimalPipe, NgClass } from '@angular/common';
import { Component, EventEmitter, Output, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BetApi, WalletApi } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { BetslipService } from '../core/betslip.service';
import { ToastService } from '../core/toast.service';
import { ISSUE_LABEL, errorMessage } from '../core/util';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-bet-form',
  standalone: true,
  imports: [IconComponent, ReactiveFormsModule, DecimalPipe, NgClass, RouterLink, CurrencyPipe],
  template: `
    @if (slip.selection(); as s) {
      <div class="slip">
        <div class="slip-match">
          <div class="row between">
            <b>{{ s.match.equipeDomicile.nom }} – {{ s.match.equipeExterieur.nom }}</b>
            <button type="button" class="x" (click)="slip.clear(); fermer.emit()" aria-label="Retirer la sélection"><app-icon name="x" [size]="18" /></button>
          </div>
          <div class="small muted">{{ s.match.competition }}</div>
          <div class="pick row between">
            <span>{{ issueLabel[s.issue] }}</span>
            <span class="cote">{{ s.cote | number: '1.2-2' }}</span>
          </div>
        </div>

        @if (!auth.isLoggedIn()) {
          <div class="alert info">Connectez-vous pour placer ce pari.</div>
          <a class="btn yellow block" routerLink="/connexion" [queryParams]="{ retour: router.url }" (click)="fermer.emit()">Se connecter</a>
        } @else if (auth.isAdmin()) {
          <div class="alert info">Les administrateurs ne peuvent pas parier.</div>
        } @else {
          <form [formGroup]="form" (ngSubmit)="valider()" novalidate>
            <div class="field" [class.invalid]="invalide()">
              <label for="mise">Mise (crédits)</label>
              <input id="mise" class="input" type="number" inputmode="decimal" formControlName="mise" min="1" max="500" step="1" placeholder="1 à 500">
              @if (invalide()) {
                <span class="field-error">
                  @if (form.controls.mise.hasError('required')) { La mise est obligatoire. }
                  @else { La mise doit être comprise entre 1 et 500 crédits. }
                </span>
              }
            </div>
            <div class="quick">
              @for (m of rapides; track m) {
                <button type="button" class="chip" (click)="form.controls.mise.setValue(m)">{{ m }}</button>
              }
            </div>

            <div class="sum">
              <div class="row between"><span class="muted">Gain potentiel</span><b class="win">{{ gain() | number: '1.2-2' }}</b></div>
              <div class="row between small"><span class="muted">Votre solde</span><span>{{ wallet.solde() === null ? '…' : (wallet.solde() | number: '1.2-2') }}</span></div>
            </div>

            @if (erreur()) { <div class="alert error">{{ erreur() }}</div> }

            <button class="btn yellow block" type="submit" [disabled]="envoi()">
              @if (envoi()) { <span class="spinner dark"></span> Validation… } @else { Placer le pari }
            </button>
          </form>
        }
      </div>
    }
  `,
  styles: [`
    .slip-match { background: #f4f7f5; border-radius: 10px; padding: 10px 12px; margin-bottom: 12px; }
    .x { border: 0; background: transparent; color: var(--muted); font-size: 1rem; padding: 4px; }
    .pick { margin-top: 8px; font-weight: 700; }
    .cote { background: var(--yellow); color: #1b1b1b; padding: 2px 10px; border-radius: 6px; font-variant-numeric: tabular-nums; }
    .quick { display: flex; gap: 6px; margin-bottom: 12px; flex-wrap: wrap; }
    .sum { background: #f4f7f5; border-radius: 10px; padding: 10px 12px; margin-bottom: 12px; display: grid; gap: 4px; }
  `]
})
export class BetFormComponent {
  readonly slip = inject(BetslipService);
  readonly auth = inject(AuthService);
  readonly wallet = inject(WalletApi);
  readonly router = inject(Router);
  private readonly api = inject(BetApi);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  @Output() fermer = new EventEmitter<void>();

  readonly issueLabel = ISSUE_LABEL;
  readonly rapides = [10, 50, 100, 500];
  readonly envoi = signal(false);
  readonly erreur = signal('');

  readonly form = this.fb.nonNullable.group({
    mise: [100, [Validators.required, Validators.min(1), Validators.max(500)]]
  });

  private readonly miseSig = signal(100);
  readonly gain = computed(() => {
    const s = this.slip.selection();
    const m = this.miseSig();
    return s && m > 0 ? Math.round(m * s.cote * 100) / 100 : 0;
  });

  constructor() {
    this.form.controls.mise.valueChanges.subscribe((v) => this.miseSig.set(Number(v) || 0));
  }

  invalide(): boolean {
    const c = this.form.controls.mise;
    return c.invalid && (c.dirty || c.touched);
  }

  valider(): void {
    this.form.markAllAsTouched();
    const s = this.slip.selection();
    if (this.form.invalid || !s || this.envoi()) return;
    this.envoi.set(true);
    this.erreur.set('');
    this.api.placer({ matchId: s.match.id, issue: s.issue, mise: Number(this.form.controls.mise.value) }).subscribe({
      next: (p) => {
        this.envoi.set(false);
        this.toast.success(`Pari placé ! Gain potentiel : ${p.gainPotentiel.toFixed(2)} crédits.`);
        this.wallet.rafraichir();
        this.slip.clear();
        this.fermer.emit();
        void this.router.navigateByUrl('/mes-paris');
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(errorMessage(e));
        this.wallet.rafraichir();
      }
    });
  }
}
