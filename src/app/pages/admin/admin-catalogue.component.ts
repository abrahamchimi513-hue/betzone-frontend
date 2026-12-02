import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminApi, CatalogueApi } from '../../core/api.service';
import { Competition, Equipe, Sport } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { errorMessage } from '../../core/util';
import { EmptyComponent, LoaderComponent } from '../../shared/state.components';
import { IconComponent } from '../../shared/icon.component';

type Onglet = 'sports' | 'competitions' | 'equipes';
type Modal = { kind: Onglet; id: number | null } | { kind: 'suppression'; onglet: Onglet; id: number; nom: string } | null;

@Component({
  selector: 'app-admin-catalogue',
  standalone: true,
  imports: [IconComponent, ReactiveFormsModule, EmptyComponent, LoaderComponent],
  template: `
    <div class="row between">
      <h1 class="title"><app-icon name="folder" [size]="24" /> Catalogue</h1>
      <button class="btn yellow" type="button" (click)="ouvrirForm(onglet(), null)">+ Ajouter</button>
    </div>

    <div class="chips">
      <button class="chip" type="button" [class.active]="onglet() === 'sports'" (click)="onglet.set('sports')">Sports ({{ sports().length }})</button>
      <button class="chip" type="button" [class.active]="onglet() === 'competitions'" (click)="onglet.set('competitions')">Compétitions ({{ competitions().length }})</button>
      <button class="chip" type="button" [class.active]="onglet() === 'equipes'" (click)="onglet.set('equipes')">Équipes ({{ equipes().length }})</button>
    </div>

    @if (chargement()) {
      <app-loader />
    } @else if (erreur()) {
      <div class="alert error">{{ erreur() }}</div>
    } @else {
      <div class="card flush">
        @switch (onglet()) {
          @case ('sports') {
            @if (sports().length === 0) { <app-empty icone="trophy" titre="Aucun sport" /> } @else {
              <div class="table-wrap"><table class="table">
                <thead><tr><th>Nom</th><th></th></tr></thead>
                <tbody>
                  @for (s of sports(); track s.id) {
                    <tr><td><b>{{ s.nom }}</b></td><td class="right">
                      <button class="btn sm light" type="button" (click)="ouvrirForm('sports', s.id)">Modifier</button>
                      <button class="btn sm danger" type="button" (click)="demanderSuppression('sports', s.id, s.nom)">Supprimer</button>
                    </td></tr>
                  }
                </tbody>
              </table></div>
            }
          }
          @case ('competitions') {
            @if (competitions().length === 0) { <app-empty icone="trophy" titre="Aucune compétition" /> } @else {
              <div class="table-wrap"><table class="table">
                <thead><tr><th>Nom</th><th>Pays</th><th>Sport</th><th></th></tr></thead>
                <tbody>
                  @for (c of competitions(); track c.id) {
                    <tr><td><b>{{ c.nom }}</b></td><td>{{ c.pays || '—' }}</td><td>{{ c.sportNom }}</td><td class="right">
                      <button class="btn sm light" type="button" (click)="ouvrirForm('competitions', c.id)">Modifier</button>
                      <button class="btn sm danger" type="button" (click)="demanderSuppression('competitions', c.id, c.nom)">Supprimer</button>
                    </td></tr>
                  }
                </tbody>
              </table></div>
            }
          }
          @case ('equipes') {
            @if (equipes().length === 0) { <app-empty icone="shirt" titre="Aucune équipe" /> } @else {
              <div class="table-wrap"><table class="table">
                <thead><tr><th>Nom</th><th>Ville</th><th>Sport</th><th></th></tr></thead>
                <tbody>
                  @for (e of equipes(); track e.id) {
                    <tr><td><b>{{ e.nom }}</b></td><td>{{ e.ville || '—' }}</td><td>{{ e.sportNom }}</td><td class="right">
                      <button class="btn sm light" type="button" (click)="ouvrirForm('equipes', e.id)">Modifier</button>
                      <button class="btn sm danger" type="button" (click)="demanderSuppression('equipes', e.id, e.nom)">Supprimer</button>
                    </td></tr>
                  }
                </tbody>
              </table></div>
            }
          }
        }
      </div>
    }

    @if (modal(); as m) {
      <div class="modal-back" (click)="fermer()">
        <div class="modal" (click)="$event.stopPropagation()" role="dialog">
          @if (m.kind === 'suppression') {
            <h2>Supprimer « {{ m.nom }} » ?</h2>
            <p class="muted">Impossible si cet élément est encore utilisé (compétition, équipe ou match associé).</p>
            @if (erreurModal()) { <div class="alert error">{{ erreurModal() }}</div> }
            <div class="modal-actions">
              <button class="btn light" type="button" (click)="fermer()">Retour</button>
              <button class="btn danger" type="button" [disabled]="envoi()" (click)="supprimer(m.onglet, m.id)">@if (envoi()) { <span class="spinner"></span> } Supprimer</button>
            </div>
          } @else {
            <h2>{{ m.id ? 'Modifier' : 'Ajouter' }} {{ m.kind === 'sports' ? 'un sport' : m.kind === 'competitions' ? 'une compétition' : 'une équipe' }}</h2>
            <form [formGroup]="form" (ngSubmit)="enregistrer(m.kind, m.id)" novalidate>
              <div class="field" [class.invalid]="inv('nom')">
                <label for="nom">Nom</label>
                <input id="nom" class="input" formControlName="nom">
                @if (inv('nom')) { <span class="field-error">Le nom est obligatoire.</span> }
              </div>
              @if (m.kind === 'competitions') {
                <div class="field"><label for="pays">Pays</label><input id="pays" class="input" formControlName="pays"></div>
              }
              @if (m.kind === 'equipes') {
                <div class="field"><label for="ville">Ville</label><input id="ville" class="input" formControlName="ville"></div>
                <div class="field"><label for="logo">Logo (URL)</label><input id="logo" class="input" formControlName="logo" placeholder="https://…"></div>
              }
              @if (m.kind !== 'sports') {
                <div class="field" [class.invalid]="inv('sportId')">
                  <label for="sport">Sport</label>
                  <select id="sport" class="input" formControlName="sportId">
                    <option [ngValue]="null">— Choisir —</option>
                    @for (s of sports(); track s.id) { <option [ngValue]="s.id">{{ s.nom }}</option> }
                  </select>
                  @if (inv('sportId')) { <span class="field-error">Le sport est obligatoire.</span> }
                </div>
              }
              @if (erreurModal()) { <div class="alert error">{{ erreurModal() }}</div> }
              <div class="modal-actions">
                <button class="btn light" type="button" (click)="fermer()">Fermer</button>
                <button class="btn" type="submit" [disabled]="envoi()">@if (envoi()) { <span class="spinner"></span> } Enregistrer</button>
              </div>
            </form>
          }
        </div>
      </div>
    }
  `,
  styles: [`h1 { margin: 0; } td .btn + .btn { margin-left: 6px; }`]
})
export class AdminCatalogueComponent implements OnInit {
  private readonly admin = inject(AdminApi);
  private readonly catalogue = inject(CatalogueApi);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly sports = signal<Sport[]>([]);
  readonly competitions = signal<Competition[]>([]);
  readonly equipes = signal<Equipe[]>([]);
  readonly onglet = signal<Onglet>('sports');
  readonly chargement = signal(true);
  readonly erreur = signal('');

  readonly modal = signal<Modal>(null);
  readonly envoi = signal(false);
  readonly erreurModal = signal('');

  readonly form = this.fb.group({
    nom: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(120)]),
    pays: this.fb.nonNullable.control(''),
    ville: this.fb.nonNullable.control(''),
    logo: this.fb.nonNullable.control(''),
    sportId: this.fb.control<number | null>(null)
  });

  ngOnInit(): void { this.charger(); }

  charger(): void {
    this.chargement.set(true);
    this.erreur.set('');
    let restant = 3;
    const fin = () => { if (--restant === 0) this.chargement.set(false); };
    const echec = (e: unknown) => { this.erreur.set(errorMessage(e)); fin(); };
    this.catalogue.sports().subscribe({ next: (l) => { this.sports.set(l); fin(); }, error: echec });
    this.catalogue.competitions().subscribe({ next: (l) => { this.competitions.set(l); fin(); }, error: echec });
    this.catalogue.equipes().subscribe({ next: (l) => { this.equipes.set(l); fin(); }, error: echec });
  }

  inv(n: 'nom' | 'sportId'): boolean {
    const c = this.form.controls[n];
    return c.invalid && (c.touched || c.dirty);
  }

  ouvrirForm(kind: Onglet, id: number | null): void {
    this.erreurModal.set('');
    this.envoi.set(false);
    const sportRequis = kind !== 'sports' ? [Validators.required] : [];
    this.form.controls.sportId.setValidators(sportRequis);
    const base = { nom: '', pays: '', ville: '', logo: '', sportId: null as number | null };
    if (id !== null) {
      if (kind === 'sports') { const s = this.sports().find((x) => x.id === id); if (s) base.nom = s.nom; }
      if (kind === 'competitions') {
        const c = this.competitions().find((x) => x.id === id);
        if (c) { base.nom = c.nom; base.pays = c.pays ?? ''; base.sportId = c.sportId; }
      }
      if (kind === 'equipes') {
        const e = this.equipes().find((x) => x.id === id);
        if (e) { base.nom = e.nom; base.ville = e.ville ?? ''; base.logo = e.logo ?? ''; base.sportId = e.sportId; }
      }
    }
    this.form.reset(base);
    this.form.controls.sportId.updateValueAndValidity();
    this.modal.set({ kind, id });
  }

  demanderSuppression(onglet: Onglet, id: number, nom: string): void {
    this.erreurModal.set('');
    this.envoi.set(false);
    this.modal.set({ kind: 'suppression', onglet, id, nom });
  }

  fermer(): void { this.modal.set(null); }

  private fin(message: string): void {
    this.envoi.set(false);
    this.fermer();
    this.toast.success(message);
    this.charger();
  }
  private echec(e: unknown): void { this.envoi.set(false); this.erreurModal.set(errorMessage(e)); }

  enregistrer(kind: Onglet, id: number | null): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.envoi()) return;
    const v = this.form.getRawValue();
    const obs = { next: () => this.fin('Enregistré.'), error: (e: unknown) => this.echec(e) };
    this.envoi.set(true);
    this.erreurModal.set('');
    if (kind === 'sports') {
      (id ? this.admin.modifierSport(id, { nom: v.nom }) : this.admin.creerSport({ nom: v.nom })).subscribe(obs);
    } else if (kind === 'competitions') {
      const req = { nom: v.nom, pays: v.pays || null, sportId: v.sportId! };
      (id ? this.admin.modifierCompetition(id, req) : this.admin.creerCompetition(req)).subscribe(obs);
    } else {
      const req = { nom: v.nom, ville: v.ville || null, logo: v.logo || null, sportId: v.sportId! };
      (id ? this.admin.modifierEquipe(id, req) : this.admin.creerEquipe(req)).subscribe(obs);
    }
  }

  supprimer(onglet: Onglet, id: number): void {
    this.envoi.set(true);
    this.erreurModal.set('');
    const req = onglet === 'sports' ? this.admin.supprimerSport(id)
      : onglet === 'competitions' ? this.admin.supprimerCompetition(id) : this.admin.supprimerEquipe(id);
    req.subscribe({ next: () => this.fin('Supprimé.'), error: (e: unknown) => this.echec(e) });
  }
}
