import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminApi, CatalogueApi } from '../../core/api.service';
import { Competition, Equipe, Match, StatutMatch } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { STATUT_MATCH_CLASS, STATUT_MATCH_LABEL, coteDe, errorMessage, toInputDateTime, toLocalIso } from '../../core/util';
import { PagerComponent } from '../../shared/pager.component';
import { EmptyComponent, SkeletonComponent } from '../../shared/state.components';
import { IconComponent } from '../../shared/icon.component';

type Modal = 'form' | 'cotes' | 'resultat' | 'confirm' | null;
type Confirmation = { action: 'supprimer' | 'annuler'; match: Match } | null;

const COTE = [Validators.required, Validators.min(1.01)];

@Component({
  selector: 'app-admin-matches',
  standalone: true,
  imports: [IconComponent, DatePipe, ReactiveFormsModule, PagerComponent, EmptyComponent, SkeletonComponent],
  template: `
    <div class="row between">
      <h1 class="title"><app-icon name="ball" [size]="24" /> Matchs</h1>
      <button class="btn yellow" type="button" (click)="ouvrirCreation()">+ Nouveau match</button>
    </div>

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
      } @else if (matchs().length === 0) {
        <app-empty icone="ball" titre="Aucun match" texte="Créez votre premier match avec le bouton ci-dessus." />
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Coup d'envoi</th><th>Match</th><th>Compétition</th><th>Cotes 1 / X / 2</th><th>Statut</th><th></th></tr></thead>
            <tbody>
              @for (m of matchs(); track m.id) {
                <tr>
                  <td>{{ m.coupEnvoi | date: 'dd/MM/yyyy HH:mm' }}</td>
                  <td>
                    <b>{{ m.equipeDomicile.nom }} – {{ m.equipeExterieur.nom }}</b>
                    @if (m.statut === 'TERMINE') { <div class="small muted">Score : {{ m.scoreDomicile }} - {{ m.scoreExterieur }}</div> }
                  </td>
                  <td>{{ m.competition }}</td>
                  <td>{{ cote(m, 'VICTOIRE_DOMICILE') }} / {{ cote(m, 'NUL') }} / {{ cote(m, 'VICTOIRE_EXTERIEUR') }}</td>
                  <td><span class="badge" [class]="'badge ' + classe[m.statut]">{{ label[m.statut] }}</span></td>
                  <td>
                    <div class="actions">
                      @if (m.statut === 'PROGRAMME') {
                        <button class="btn sm light" type="button" (click)="ouvrirCotes(m)">Cotes</button>
                        <button class="btn sm light" type="button" (click)="ouvrirEdition(m)">Modifier</button>
                        <button class="btn sm" type="button" (click)="ouvrirResultat(m)">Résultat</button>
                        <button class="btn sm light" type="button" (click)="confirmer('annuler', m)">Annuler</button>
                      }
                      <button class="btn sm danger" type="button" (click)="confirmer('supprimer', m)">Supprimer</button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pager [page]="page()" [totalPages]="totalPages()" (changer)="aller($event)" />
      }
    </div>

    @if (modal() === 'form') {
      <div class="modal-back" (click)="fermer()">
        <div class="modal wide" (click)="$event.stopPropagation()" role="dialog" aria-label="Match">
          <h2>{{ edition() ? 'Modifier le match' : 'Nouveau match' }}</h2>
          <form [formGroup]="formMatch" (ngSubmit)="enregistrerMatch()" novalidate>
            <div class="field" [class.invalid]="inv(formMatch, 'competitionId')">
              <label for="cp">Compétition</label>
              <select id="cp" class="input" formControlName="competitionId">
                <option [ngValue]="null">— Choisir —</option>
                @for (c of competitions(); track c.id) { <option [ngValue]="c.id">{{ c.nom }} ({{ c.sportNom }})</option> }
              </select>
              @if (inv(formMatch, 'competitionId')) { <span class="field-error">La compétition est obligatoire.</span> }
            </div>
            <div class="duo">
              <div class="field" [class.invalid]="inv(formMatch, 'equipeDomicileId')">
                <label for="dom">Équipe à domicile</label>
                <select id="dom" class="input" formControlName="equipeDomicileId">
                  <option [ngValue]="null">— Choisir —</option>
                  @for (e of equipesDuSport(); track e.id) { <option [ngValue]="e.id">{{ e.nom }}</option> }
                </select>
                @if (inv(formMatch, 'equipeDomicileId')) { <span class="field-error">Obligatoire.</span> }
              </div>
              <div class="field" [class.invalid]="inv(formMatch, 'equipeExterieurId')">
                <label for="ext">Équipe à l'extérieur</label>
                <select id="ext" class="input" formControlName="equipeExterieurId">
                  <option [ngValue]="null">— Choisir —</option>
                  @for (e of equipesDuSport(); track e.id) { <option [ngValue]="e.id">{{ e.nom }}</option> }
                </select>
                @if (inv(formMatch, 'equipeExterieurId')) { <span class="field-error">Obligatoire.</span> }
              </div>
            </div>
            @if (memesEquipes()) { <div class="alert error">Les deux équipes doivent être différentes.</div> }
            <div class="field" [class.invalid]="inv(formMatch, 'coupEnvoi')">
              <label for="ce">Coup d'envoi</label>
              <input id="ce" class="input" type="datetime-local" formControlName="coupEnvoi">
              @if (inv(formMatch, 'coupEnvoi')) { <span class="field-error">Le coup d'envoi est obligatoire (date future).</span> }
            </div>
            <div class="trio">
              <div class="field" [class.invalid]="inv(formMatch, 'coteDomicile')"><label for="c1">Cote 1</label><input id="c1" class="input" type="number" step="0.01" min="1.01" formControlName="coteDomicile"></div>
              <div class="field" [class.invalid]="inv(formMatch, 'coteNul')"><label for="cx">Cote X</label><input id="cx" class="input" type="number" step="0.01" min="1.01" formControlName="coteNul"></div>
              <div class="field" [class.invalid]="inv(formMatch, 'coteExterieur')"><label for="c2">Cote 2</label><input id="c2" class="input" type="number" step="0.01" min="1.01" formControlName="coteExterieur"></div>
            </div>
            @if (cotesInvalides(formMatch)) { <span class="field-error">Chaque cote doit être strictement supérieure à 1.</span> }
            @if (erreurModal()) { <div class="alert error">{{ erreurModal() }}</div> }
            <div class="modal-actions">
              <button class="btn light" type="button" (click)="fermer()">Fermer</button>
              <button class="btn" type="submit" [disabled]="envoi()">@if (envoi()) { <span class="spinner"></span> } Enregistrer</button>
            </div>
          </form>
        </div>
      </div>
    }

    @if (modal() === 'cotes' && cible(); as m) {
      <div class="modal-back" (click)="fermer()">
        <div class="modal" (click)="$event.stopPropagation()" role="dialog" aria-label="Cotes">
          <h2>Modifier les cotes</h2>
          <p class="muted small">{{ m.equipeDomicile.nom }} – {{ m.equipeExterieur.nom }}. Les paris déjà placés gardent leur cote figée.</p>
          <form [formGroup]="formCotes" (ngSubmit)="enregistrerCotes()" novalidate>
            <div class="trio">
              <div class="field"><label for="k1">Cote 1</label><input id="k1" class="input" type="number" step="0.01" min="1.01" formControlName="coteDomicile"></div>
              <div class="field"><label for="kx">Cote X</label><input id="kx" class="input" type="number" step="0.01" min="1.01" formControlName="coteNul"></div>
              <div class="field"><label for="k2">Cote 2</label><input id="k2" class="input" type="number" step="0.01" min="1.01" formControlName="coteExterieur"></div>
            </div>
            @if (cotesInvalides(formCotes)) { <span class="field-error">Chaque cote doit être strictement supérieure à 1.</span> }
            @if (erreurModal()) { <div class="alert error">{{ erreurModal() }}</div> }
            <div class="modal-actions">
              <button class="btn light" type="button" (click)="fermer()">Fermer</button>
              <button class="btn" type="submit" [disabled]="envoi()">@if (envoi()) { <span class="spinner"></span> } Enregistrer</button>
            </div>
          </form>
        </div>
      </div>
    }

    @if (modal() === 'resultat' && cible(); as m) {
      <div class="modal-back" (click)="fermer()">
        <div class="modal" (click)="$event.stopPropagation()" role="dialog" aria-label="Résultat">
          <h2>Saisir le résultat</h2>
          <p class="muted small">Les paris seront réglés et les gains crédités immédiatement.</p>
          <form [formGroup]="formResultat" (ngSubmit)="enregistrerResultat()" novalidate>
            <div class="duo">
              <div class="field"><label for="sd">{{ m.equipeDomicile.nom }}</label><input id="sd" class="input" type="number" min="0" step="1" formControlName="scoreDomicile"></div>
              <div class="field"><label for="se">{{ m.equipeExterieur.nom }}</label><input id="se" class="input" type="number" min="0" step="1" formControlName="scoreExterieur"></div>
            </div>
            @if (formResultat.invalid && formResultat.touched) { <span class="field-error">Les scores doivent être des entiers positifs ou nuls.</span> }
            @if (erreurModal()) { <div class="alert error">{{ erreurModal() }}</div> }
            <div class="modal-actions">
              <button class="btn light" type="button" (click)="fermer()">Fermer</button>
              <button class="btn" type="submit" [disabled]="envoi()">@if (envoi()) { <span class="spinner"></span> } Valider le résultat</button>
            </div>
          </form>
        </div>
      </div>
    }

    @if (modal() === 'confirm' && confirmation(); as c) {
      <div class="modal-back" (click)="fermer()">
        <div class="modal" (click)="$event.stopPropagation()" role="alertdialog" aria-label="Confirmation">
          <h2>{{ c.action === 'supprimer' ? 'Supprimer ce match ?' : 'Annuler ce match ?' }}</h2>
          <p>
            {{ c.match.equipeDomicile.nom }} – {{ c.match.equipeExterieur.nom }}<br>
            @if (c.action === 'annuler') { <span class="muted">Toutes les mises seront remboursées.</span> }
            @else { <span class="muted">Impossible si des paris existent déjà sur ce match.</span> }
          </p>
          @if (erreurModal()) { <div class="alert error">{{ erreurModal() }}</div> }
          <div class="modal-actions">
            <button class="btn light" type="button" (click)="fermer()">Retour</button>
            <button class="btn danger" type="button" [disabled]="envoi()" (click)="executerConfirmation()">
              @if (envoi()) { <span class="spinner"></span> } Confirmer
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .actions { display: flex; gap: 6px; flex-wrap: wrap; }
    .duo { display: grid; gap: 0 12px; } .trio { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0 10px; }
    @media (min-width: 560px) { .duo { grid-template-columns: 1fr 1fr; } }
    h1 { margin: 0; }
  `]
})
export class AdminMatchesComponent implements OnInit {
  private readonly api = inject(AdminApi);
  private readonly catalogue = inject(CatalogueApi);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly matchs = signal<Match[]>([]);
  readonly filtre = signal<StatutMatch | null>(null);
  readonly page = signal(0);
  readonly totalPages = signal(0);
  readonly chargement = signal(true);
  readonly erreur = signal('');

  readonly competitions = signal<Competition[]>([]);
  readonly equipes = signal<Equipe[]>([]);

  readonly modal = signal<Modal>(null);
  readonly cible = signal<Match | null>(null);
  readonly edition = signal(false);
  readonly confirmation = signal<Confirmation>(null);
  readonly envoi = signal(false);
  readonly erreurModal = signal('');

  readonly statuts: StatutMatch[] = ['PROGRAMME', 'TERMINE', 'ANNULE'];
  readonly label = STATUT_MATCH_LABEL;
  readonly classe = STATUT_MATCH_CLASS;

  readonly formMatch = this.fb.group({
    competitionId: this.fb.control<number | null>(null, Validators.required),
    equipeDomicileId: this.fb.control<number | null>(null, Validators.required),
    equipeExterieurId: this.fb.control<number | null>(null, Validators.required),
    coupEnvoi: this.fb.nonNullable.control('', Validators.required),
    coteDomicile: this.fb.nonNullable.control(2, COTE),
    coteNul: this.fb.nonNullable.control(3, COTE),
    coteExterieur: this.fb.nonNullable.control(2.5, COTE)
  });
  readonly formCotes = this.fb.nonNullable.group({
    coteDomicile: [2, COTE], coteNul: [3, COTE], coteExterieur: [2.5, COTE]
  });
  readonly formResultat = this.fb.nonNullable.group({
    scoreDomicile: [0, [Validators.required, Validators.min(0)]],
    scoreExterieur: [0, [Validators.required, Validators.min(0)]]
  });

  private readonly compSel = signal<number | null>(null);
  /** Seules les équipes du sport de la compétition choisie sont proposées. */
  readonly equipesDuSport = computed(() => {
    const comp = this.competitions().find((c) => c.id === this.compSel());
    return comp ? this.equipes().filter((e) => e.sportId === comp.sportId) : this.equipes();
  });

  constructor() {
    this.formMatch.controls.competitionId.valueChanges.subscribe((v) => this.compSel.set(v));
  }

  ngOnInit(): void {
    this.charger();
    this.catalogue.competitions().subscribe({ next: (c) => this.competitions.set(c), error: () => undefined });
    this.catalogue.equipes().subscribe({ next: (e) => this.equipes.set(e), error: () => undefined });
  }

  cote(m: Match, i: 'VICTOIRE_DOMICILE' | 'NUL' | 'VICTOIRE_EXTERIEUR'): string {
    return coteDe(m.cotes, i)?.toFixed(2) ?? '–';
  }

  filtrer(s: StatutMatch | null): void { this.filtre.set(s); this.page.set(0); this.charger(); }
  aller(p: number): void { this.page.set(p); this.charger(); }

  charger(): void {
    this.chargement.set(true);
    this.erreur.set('');
    this.api.matchs(this.filtre(), this.page()).subscribe({
      next: (p) => {
        this.matchs.set(p.contenu);
        this.totalPages.set(p.totalPages);
        this.chargement.set(false);
      },
      error: (e: unknown) => { this.erreur.set(errorMessage(e)); this.chargement.set(false); }
    });
  }

  inv(g: FormGroup, n: string): boolean {
    const c = g.get(n);
    return !!c && c.invalid && (c.touched || c.dirty);
  }
  cotesInvalides(g: FormGroup): boolean {
    return ['coteDomicile', 'coteNul', 'coteExterieur'].some((k) => !!g.get(k)?.invalid && !!g.get(k)?.touched);
  }
  memesEquipes(): boolean {
    const v = this.formMatch.getRawValue();
    return v.equipeDomicileId !== null && v.equipeDomicileId === v.equipeExterieurId;
  }

  /* ---- ouverture des fenêtres ---- */
  private ouvrir(m: Modal, cible: Match | null = null): void {
    this.erreurModal.set('');
    this.envoi.set(false);
    this.cible.set(cible);
    this.modal.set(m);
  }
  fermer(): void { this.modal.set(null); this.cible.set(null); this.confirmation.set(null); }

  ouvrirCreation(): void {
    this.edition.set(false);
    this.formMatch.reset({ competitionId: null, equipeDomicileId: null, equipeExterieurId: null, coupEnvoi: '', coteDomicile: 2, coteNul: 3, coteExterieur: 2.5 });
    this.compSel.set(null);
    this.ouvrir('form');
  }
  ouvrirEdition(m: Match): void {
    this.edition.set(true);
    this.formMatch.reset({
      competitionId: m.competitionId, equipeDomicileId: m.equipeDomicile.id, equipeExterieurId: m.equipeExterieur.id,
      coupEnvoi: toInputDateTime(m.coupEnvoi),
      coteDomicile: coteDe(m.cotes, 'VICTOIRE_DOMICILE') ?? 2, coteNul: coteDe(m.cotes, 'NUL') ?? 3, coteExterieur: coteDe(m.cotes, 'VICTOIRE_EXTERIEUR') ?? 2.5
    });
    this.compSel.set(m.competitionId);
    this.ouvrir('form', m);
  }
  ouvrirCotes(m: Match): void {
    this.formCotes.reset({
      coteDomicile: coteDe(m.cotes, 'VICTOIRE_DOMICILE') ?? 2, coteNul: coteDe(m.cotes, 'NUL') ?? 3, coteExterieur: coteDe(m.cotes, 'VICTOIRE_EXTERIEUR') ?? 2.5
    });
    this.ouvrir('cotes', m);
  }
  ouvrirResultat(m: Match): void {
    this.formResultat.reset({ scoreDomicile: 0, scoreExterieur: 0 });
    this.ouvrir('resultat', m);
  }
  confirmer(action: 'supprimer' | 'annuler', m: Match): void {
    this.confirmation.set({ action, match: m });
    this.ouvrir('confirm', m);
  }

  /* ---- actions ---- */
  private fin(message: string): void {
    this.envoi.set(false);
    this.fermer();
    this.toast.success(message);
    this.charger();
  }
  private echec(e: unknown): void { this.envoi.set(false); this.erreurModal.set(errorMessage(e)); }

  enregistrerMatch(): void {
    this.formMatch.markAllAsTouched();
    if (this.formMatch.invalid || this.memesEquipes() || this.envoi()) return;
    const v = this.formMatch.getRawValue();
    const req = {
      competitionId: v.competitionId!, equipeDomicileId: v.equipeDomicileId!, equipeExterieurId: v.equipeExterieurId!,
      coupEnvoi: toLocalIso(v.coupEnvoi),
      coteDomicile: Number(v.coteDomicile), coteNul: Number(v.coteNul), coteExterieur: Number(v.coteExterieur)
    };
    this.envoi.set(true);
    this.erreurModal.set('');
    const cible = this.cible();
    const appel = this.edition() && cible ? this.api.modifierMatch(cible.id, req) : this.api.creerMatch(req);
    appel.subscribe({ next: () => this.fin(this.edition() ? 'Match modifié.' : 'Match créé.'), error: (e: unknown) => this.echec(e) });
  }

  enregistrerCotes(): void {
    this.formCotes.markAllAsTouched();
    const m = this.cible();
    if (this.formCotes.invalid || !m || this.envoi()) return;
    const v = this.formCotes.getRawValue();
    this.envoi.set(true);
    this.api.modifierCotes(m.id, { coteDomicile: Number(v.coteDomicile), coteNul: Number(v.coteNul), coteExterieur: Number(v.coteExterieur) })
      .subscribe({ next: () => this.fin('Cotes mises à jour.'), error: (e: unknown) => this.echec(e) });
  }

  enregistrerResultat(): void {
    this.formResultat.markAllAsTouched();
    const m = this.cible();
    if (this.formResultat.invalid || !m || this.envoi()) return;
    const v = this.formResultat.getRawValue();
    this.envoi.set(true);
    this.api.saisirResultat(m.id, { scoreDomicile: Math.trunc(Number(v.scoreDomicile)), scoreExterieur: Math.trunc(Number(v.scoreExterieur)) })
      .subscribe({ next: () => this.fin('Résultat enregistré, paris réglés.'), error: (e: unknown) => this.echec(e) });
  }

  executerConfirmation(): void {
    const c = this.confirmation();
    if (!c || this.envoi()) return;
    this.envoi.set(true);
    this.erreurModal.set('');
    if (c.action === 'supprimer') {
      this.api.supprimerMatch(c.match.id).subscribe({ next: () => this.fin('Match supprimé.'), error: (e: unknown) => this.echec(e) });
    } else {
      this.api.annulerMatch(c.match.id).subscribe({ next: () => this.fin('Match annulé, mises remboursées.'), error: (e: unknown) => this.echec(e) });
    }
  }
}
