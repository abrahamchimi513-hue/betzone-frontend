import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AdminApi } from '../../core/api.service';
import { Utilisateur } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { errorMessage } from '../../core/util';
import { PagerComponent } from '../../shared/pager.component';
import { EmptyComponent, SkeletonComponent } from '../../shared/state.components';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [IconComponent, DatePipe, PagerComponent, EmptyComponent, SkeletonComponent],
  template: `
    <h1 class="title"><app-icon name="users" [size]="24" /> Utilisateurs</h1>
    <div class="card flush">
      @if (chargement()) {
        <div style="padding:14px"><app-skeleton [nb]="5" /></div>
      } @else if (erreur()) {
        <div class="alert error" style="margin:14px">{{ erreur() }}</div>
      } @else if (users().length === 0) {
        <app-empty icone="users" titre="Aucun utilisateur" />
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Utilisateur</th><th>Rôle</th><th>Connexion</th><th>Inscrit le</th><th>Statut</th><th></th></tr></thead>
            <tbody>
              @for (u of users(); track u.id) {
                <tr>
                  <td><b>{{ u.prenom }} {{ u.nom }}</b><div class="small muted">{{ u.email }}</div></td>
                  <td><span class="badge" [class]="'badge ' + (u.role === 'ADMIN' ? 'yellow' : 'blue')">{{ u.role }}</span></td>
                  <td>{{ u.fournisseur }}</td>
                  <td>{{ u.dateInscription | date: 'dd/MM/yyyy' }}</td>
                  <td><span class="badge" [class]="'badge ' + (u.actif ? 'green' : 'red')">{{ u.actif ? 'Actif' : 'Bloqué' }}</span></td>
                  <td class="right">
                    @if (u.role !== 'ADMIN') {
                      <button class="btn sm" [class.danger]="u.actif" type="button" [disabled]="enCours() === u.id" (click)="basculer(u)">
                        @if (enCours() === u.id) { <span class="spinner"></span> }
                        {{ u.actif ? 'Bloquer' : 'Débloquer' }}
                      </button>
                    }
                  </td>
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
export class AdminUsersComponent implements OnInit {
  private readonly api = inject(AdminApi);
  private readonly toast = inject(ToastService);

  readonly users = signal<Utilisateur[]>([]);
  readonly page = signal(0);
  readonly totalPages = signal(0);
  readonly chargement = signal(true);
  readonly erreur = signal('');
  readonly enCours = signal<number | null>(null);

  ngOnInit(): void { this.charger(); }

  aller(p: number): void { this.page.set(p); this.charger(); }

  private charger(): void {
    this.chargement.set(true);
    this.api.utilisateurs(this.page()).subscribe({
      next: (p) => { this.users.set(p.contenu); this.totalPages.set(p.totalPages); this.chargement.set(false); },
      error: (e: unknown) => { this.erreur.set(errorMessage(e)); this.chargement.set(false); }
    });
  }

  basculer(u: Utilisateur): void {
    this.enCours.set(u.id);
    const req = u.actif ? this.api.bloquer(u.id) : this.api.debloquer(u.id);
    req.subscribe({
      next: (maj) => {
        this.users.update((l) => l.map((x) => (x.id === maj.id ? maj : x)));
        this.enCours.set(null);
        this.toast.success(maj.actif ? 'Utilisateur débloqué.' : 'Utilisateur bloqué.');
      },
      error: (e: unknown) => { this.enCours.set(null); this.toast.error(errorMessage(e)); }
    });
  }
}
