import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { WalletApi } from '../core/api.service';
import { Transaction } from '../core/models';
import { ToastService } from '../core/toast.service';
import { TYPE_TX_LABEL, errorMessage } from '../core/util';
import { EmptyComponent, SkeletonComponent } from '../shared/state.components';

@Component({
  selector: 'app-wallet',
  standalone: true,
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule, EmptyComponent, SkeletonComponent],
  template: `
    <section class="container page stack">
      <div class="balance-card">
        <span>Solde disponible</span>
        <b>{{ wallet.solde() === null ? '…' : (wallet.solde() | number: '1.2-2') }}</b>
        <small>crédits virtuels · aucun argent réel</small>
      </div>

      <div class="card">
        <h2>Ajouter des crédits (fictif)</h2>
        <form [formGroup]="form" (ngSubmit)="deposer()" novalidate class="dep">
          <div class="field" [class.invalid]="invalide()">
            <label for="montant">Montant (1 à 10 000)</label>
            <input id="montant" class="input" type="number" inputmode="decimal" formControlName="montant" min="1" max="10000">
            @if (invalide()) { <span class="field-error">Le montant doit être compris entre 1 et 10 000 crédits.</span> }
          </div>
          <button class="btn yellow" type="submit" [disabled]="envoi()">
            @if (envoi()) { <span class="spinner dark"></span> Dépôt… } @else { + Déposer }
          </button>
        </form>
        <div class="row">
          @for (m of rapides; track m) { <button class="chip" type="button" (click)="form.controls.montant.setValue(m)">{{ m }}</button> }
        </div>
      </div>

      <div class="card flush">
        <div class="card-title" style="padding:14px 14px 0"><h2>Historique des transactions</h2></div>
        @if (chargement()) {
          <div style="padding:14px"><app-skeleton [nb]="4" /></div>
        } @else if (erreur()) {
          <div class="alert error" style="margin:14px">{{ erreur() }}</div>
        } @else if (transactions().length === 0) {
          <app-empty icone="credit-card" titre="Aucune transaction" texte="Vos dépôts, mises et gains apparaîtront ici." />
        } @else {
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Date</th><th>Type</th><th class="right">Montant</th></tr></thead>
              <tbody>
                @for (t of transactions(); track t.id) {
                  <tr>
                    <td>{{ t.date | date: 'dd/MM/yyyy HH:mm' }}</td>
                    <td><span class="badge" [class]="'badge ' + classe(t)">{{ label[t.type] }}</span></td>
                    <td class="right" [class.win]="signe(t) > 0" [class.lose]="signe(t) < 0">{{ signe(t) > 0 ? '+' : '−' }}{{ t.montant | number: '1.2-2' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </section>
  `,
  styles: [`
    .balance-card { background: linear-gradient(135deg, var(--green-800), var(--green-600)); color: #fff; border-radius: 16px; padding: 22px; display: flex; flex-direction: column; gap: 4px; }
    .balance-card b { font-size: 2.4rem; color: var(--yellow); font-variant-numeric: tabular-nums; }
    .balance-card small { color: #b6d4c6; }
    .dep { display: grid; gap: 0 12px; align-items: end; margin-bottom: 4px; }
    .dep .btn { margin-bottom: 12px; }
    @media (min-width: 560px) { .dep { grid-template-columns: 1fr auto; } }
  `]
})
export class WalletComponent implements OnInit {
  readonly wallet = inject(WalletApi);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly transactions = signal<Transaction[]>([]);
  readonly chargement = signal(true);
  readonly erreur = signal('');
  readonly envoi = signal(false);
  readonly label = TYPE_TX_LABEL;
  readonly rapides = [100, 500, 1000, 5000];

  readonly form = this.fb.nonNullable.group({
    montant: [500, [Validators.required, Validators.min(1), Validators.max(10000)]]
  });

  ngOnInit(): void {
    this.wallet.charger().subscribe({
      next: (w) => { this.transactions.set(w.transactions); this.chargement.set(false); },
      error: (e: unknown) => { this.erreur.set(errorMessage(e)); this.chargement.set(false); }
    });
  }

  invalide(): boolean {
    const c = this.form.controls.montant;
    return c.invalid && (c.touched || c.dirty);
  }

  signe(t: Transaction): number { return t.type === 'MISE' ? -1 : 1; }
  classe(t: Transaction): string {
    return { DEPOT: 'blue', MISE: 'red', GAIN: 'green', REMBOURSEMENT: 'gray' }[t.type];
  }

  deposer(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.envoi()) return;
    this.envoi.set(true);
    this.wallet.deposer({ montant: Number(this.form.controls.montant.value) }).subscribe({
      next: (w) => {
        this.transactions.set(w.transactions);
        this.envoi.set(false);
        this.toast.success('Crédits ajoutés à votre portefeuille.');
      },
      error: (e: unknown) => { this.envoi.set(false); this.toast.error(errorMessage(e)); }
    });
  }
}
