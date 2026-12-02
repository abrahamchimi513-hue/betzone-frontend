import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AdminApi } from '../../core/api.service';
import { Pari, StatutPari } from '../../core/models';
import { ISSUE_SHORT, STATUT_PARI_CLASS, STATUT_PARI_LABEL, errorMessage } from '../../core/util';
import { PagerComponent } from '../../shared/pager.component';
import { EmptyComponent, SkeletonComponent } from '../../shared/state.components';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'app-admin-bets',
  standalone: true,
  imports: [IconComponent, DatePipe, DecimalPipe, PagerComponent, EmptyComponent, SkeletonComponent],
  template: `
    <h1 class="title"><app-icon name="ticket" [size]="24" /> Tous les paris</h1>
    <div class="chips">
      <button class="chip" type="button" [class.active]="filtre() === null" (click)="filtrer(null)">Tous</button>
      @for (s of statuts; track s) {
        <button class="chip" type="button" [class.active]="filtre() === s" (click)="filtrer(s)">{{ label[s] }}</button>
      }
    </div>
    <div class="card flush">
      @if (chargement()) {
        <div style="padding:14px"><app-skeleton [nb]="5" /></div>
      } @else if (erreur()) {
        <div class="alert error" style="margin:14px">{{ erreur() }}</div>
      } @else if (paris().length === 0) {
        <app-empty icone="ticket" titre="Aucun pari" texte="Aucun pari ne correspond à ce filtre." />
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Date</th><th>Parieur</th><th>Match</th><th>Pari</th><th class="right">Mise</th><th class="right">Gain pot.</th><th>Statut</th></tr></thead>
            <tbody>
              @for (p of paris(); track p.id) {
                <tr>
                  <td>{{ p.datePari | date: 'dd/MM HH:mm' }}</td>
                  <td class="small">{{ p.utilisateurEmail }}</td>
                  <td>{{ p.equipeDomicile }} – {{ p.equipeExterieur }}</td>
                  <td><b>{{ short[p.issue] }}</b> &#64; {{ p.coteFigee | number: '1.2-2' }}</td>
                  <td class="right">{{ p.mise | number: '1.2-2' }}</td>
                  <td class="right">{{ p.gainPotentiel | number: '1.2-2' }}</td>
                  <td><span class="badge" [class]="'badge ' + classe[p.statut]">{{ label[p.statut] }}</span></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pager [page]="page()" [totalPages]="totalPages()" (changer)="aller($event)" />
      }
    </div>
  `
})
export class AdminBetsComponent implements OnInit {
  private readonly api = inject(AdminApi);

  readonly paris = signal<Pari[]>([]);
  readonly filtre = signal<StatutPari | null>(null);
  readonly page = signal(0);
  readonly totalPages = signal(0);
  readonly chargement = signal(true);
  readonly erreur = signal('');

  readonly statuts: StatutPari[] = ['EN_ATTENTE', 'GAGNE', 'PERDU', 'ANNULE'];
  readonly label = STATUT_PARI_LABEL;
  readonly classe = STATUT_PARI_CLASS;
  readonly short = ISSUE_SHORT;

  ngOnInit(): void { this.charger(); }
  filtrer(s: StatutPari | null): void { this.filtre.set(s); this.page.set(0); this.charger(); }
  aller(p: number): void { this.page.set(p); this.charger(); }

  private charger(): void {
    this.chargement.set(true);
    this.erreur.set('');
    this.api.paris(this.filtre(), this.page()).subscribe({
      next: (p) => { this.paris.set(p.contenu); this.totalPages.set(p.totalPages); this.chargement.set(false); },
      error: (e: unknown) => { this.erreur.set(errorMessage(e)); this.chargement.set(false); }
    });
  }
}
