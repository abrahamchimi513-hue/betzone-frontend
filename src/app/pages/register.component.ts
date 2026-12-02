import { AfterViewInit, Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { AuthResponse } from '../core/models';
import { ToastService } from '../core/toast.service';
import { errorMessage, fieldErrors } from '../core/util';
import { IconComponent } from '../shared/icon.component';

function memeMotDePasse(g: AbstractControl): ValidationErrors | null {
  return g.get('motDePasse')?.value === g.get('confirmation')?.value ? null : { different: true };
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [IconComponent, ReactiveFormsModule, RouterLink],
  template: `
    <section class="container page auth">
      <div class="card">
        <h1>Créer un compte</h1>
        <p class="muted"><app-icon name="gift" [size]="18" /> Recevez <b>1 000 crédits virtuels</b> de bienvenue. Aucun argent réel n'est utilisé.</p>

        @if (erreur()) { <div class="alert error" role="alert">{{ erreur() }}</div> }

        <form [formGroup]="form" (ngSubmit)="valider()" novalidate>
          <div class="two">
            <div class="field" [class.invalid]="inv('prenom')">
              <label for="prenom">Prénom</label>
              <input id="prenom" class="input" formControlName="prenom" autocomplete="given-name">
              @if (inv('prenom')) { <span class="field-error">{{ serveur()['prenom'] || 'Le prénom est obligatoire.' }}</span> }
            </div>
            <div class="field" [class.invalid]="inv('nom')">
              <label for="nom">Nom</label>
              <input id="nom" class="input" formControlName="nom" autocomplete="family-name">
              @if (inv('nom')) { <span class="field-error">{{ serveur()['nom'] || 'Le nom est obligatoire.' }}</span> }
            </div>
          </div>
          <div class="field" [class.invalid]="inv('email')">
            <label for="email">Email</label>
            <input id="email" class="input" type="email" formControlName="email" autocomplete="email">
            @if (inv('email')) { <span class="field-error">{{ serveur()['email'] || 'Saisissez un email valide.' }}</span> }
          </div>
          <div class="field" [class.invalid]="inv('motDePasse')">
            <label for="mdp">Mot de passe (8 caractères minimum)</label>
            <input id="mdp" class="input" type="password" formControlName="motDePasse" autocomplete="new-password">
            @if (inv('motDePasse')) { <span class="field-error">Le mot de passe doit contenir au moins 8 caractères.</span> }
          </div>
          <div class="field" [class.invalid]="form.hasError('different') && form.controls.confirmation.touched">
            <label for="conf">Confirmer le mot de passe</label>
            <input id="conf" class="input" type="password" formControlName="confirmation" autocomplete="new-password">
            @if (form.hasError('different') && form.controls.confirmation.touched) { <span class="field-error">Les mots de passe ne correspondent pas.</span> }
          </div>
          <button class="btn block" type="submit" [disabled]="envoi()">
            @if (envoi()) { <span class="spinner"></span> Création… } @else { Créer mon compte }
          </button>
        </form>

        @if (auth.googleEnabled) {
          <div class="sep"><span>ou</span></div>
          <div #google class="google"></div>
        }

        <p class="center small" style="margin-top:16px">Déjà inscrit ? <a routerLink="/connexion">Connectez-vous</a></p>
      </div>
    </section>
  `,
  styles: [`
    .auth { display: flex; justify-content: center; }
    .auth .card { width: 100%; max-width: 480px; margin-top: 10px; }
    .two { display: grid; gap: 0 12px; }
    .sep { display: flex; align-items: center; gap: 10px; margin: 16px 0; color: var(--muted); font-size: .85rem; }
    .sep::before, .sep::after { content: ''; flex: 1; height: 1px; background: var(--line); }
    .google { display: flex; justify-content: center; min-height: 44px; }
    @media (min-width: 520px) { .two { grid-template-columns: 1fr 1fr; } }
  `]
})
export class RegisterComponent implements AfterViewInit {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  @ViewChild('google') googleHost?: ElementRef<HTMLElement>;

  readonly envoi = signal(false);
  readonly erreur = signal('');
  readonly serveur = signal<Record<string, string>>({});

  readonly form = this.fb.nonNullable.group({
    prenom: ['', [Validators.required, Validators.maxLength(80)]],
    nom: ['', [Validators.required, Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    motDePasse: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100)]],
    confirmation: ['', [Validators.required]]
  }, { validators: memeMotDePasse });

  inv(name: 'prenom' | 'nom' | 'email' | 'motDePasse'): boolean {
    const c = this.form.controls[name];
    return (c.invalid || !!this.serveur()[name]) && (c.touched || c.dirty);
  }

  ngAfterViewInit(): void {
    if (this.googleHost) {
      this.auth.renderGoogleButton(this.googleHost.nativeElement, (token) => {
        this.envoi.set(true);
        this.erreur.set('');
        this.auth.loginGoogle(token).subscribe(this.observer());
      });
    }
  }

  valider(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.envoi()) return;
    this.envoi.set(true);
    this.erreur.set('');
    this.serveur.set({});
    const { prenom, nom, email, motDePasse } = this.form.getRawValue();
    this.auth.register({ prenom, nom, email, motDePasse }).subscribe(this.observer());
  }

  private observer() {
    return {
      next: (r: AuthResponse) => {
        this.envoi.set(false);
        this.toast.success(`Bienvenue ${r.utilisateur.prenom} ! Votre bonus de 1 000 crédits est sur votre portefeuille.`);
        void this.router.navigateByUrl('/');
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.serveur.set(fieldErrors(e));
        this.erreur.set(errorMessage(e));
      }
    };
  }
}
