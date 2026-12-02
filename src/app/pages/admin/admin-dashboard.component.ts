import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AdminApi } from '../../core/api.service';
import { Stats } from '../../core/models';
import { errorMessage } from '../../core/util';
import { LoaderComponent } from '../../shared/state.components';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [IconComponent, DecimalPipe, LoaderComponent],
  template: `
    <h1 class="title"><app-icon name="dashboard" [size]="24" /> Tableau de bord</h1>
    @if (chargement()) {
      <app-loader texte="Chargement des statistiques…" />
    } @else if (erreur()) {
      <div class="alert error">{{ erreur() }}</div>
    } @else {
      @if (s(); as st) {
      <div class="grid stats">
        <div class="card kpi"><span>Utilisateurs</span><b>{{ st.nombreUtilisateurs }}</b></div>
        <div class="card kpi"><span>Paris placés</span><b>{{ st.nombreParis }}</b></div>
        <div class="card kpi"><span>Total misé</span><b>{{ st.totalMises | number: '1.0-2' }}</b></div>
        <div class="card kpi"><span>Gains versés</span><b>{{ st.totalGainsVerses | number: '1.0-2' }}</b></div>
        <div class="card kpi"><span>Matchs à venir</span><b>{{ st.matchsAVenir }}</b></div>
      </div>
      <p class="muted small" style="margin-top:14px">Tous les montants sont exprimés en crédits virtuels.</p>
      }
    }
  `,
  styles: [`
    .kpi { display: flex; flex-direction: column; gap: 4px; border-left: 4px solid var(--yellow); }
    .kpi span { color: var(--muted); font-size: .82rem; font-weight: 600; }
    .kpi b { font-size: 1.6rem; color: var(--green-700); font-variant-numeric: tabular-nums; }
  `]
})
export class AdminDashboardComponent implements OnInit {
  private readonly api = inject(AdminApi);
  readonly s = signal<Stats | null>(null);
  readonly chargement = signal(true);
  readonly erreur = signal('');

  ngOnInit(): void {
    this.api.stats().subscribe({
      next: (v) => { this.s.set(v); this.chargement.set(false); },
      error: (e: unknown) => { this.erreur.set(errorMessage(e)); this.chargement.set(false); }
    });
  }
}
