import { AfterViewInit, Component, ElementRef, ViewChild, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { AuthResponse } from '../core/models';
import { ToastService } from '../core/toast.service';
import { errorMessage } from '../core/util';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="container page auth">
      <div class="card">
        <h1>Connexion</h1>
        <p class="muted">Accédez à votre compte BetZone.</p>

        @if (erreur()) { <div class="alert error" role="alert">{{ erreur() }}</div> }

        <form [formGroup]="form" (ngSubmit)="valider()" novalidate>
          <div class="field" [class.invalid]="inv('email')">
            <label for="email">Email</label>
            <input id="email" class="input" type="email" formControlName="email" autocomplete="email" placeholder="vous@exemple.com">
            @if (inv('email')) { <span class="field-error">Saisissez un email valide.</span> }
          </div>
          <div class="field" [class.invalid]="inv('motDePasse')">
            <label for="mdp">Mot de passe</label>
            <input id="mdp" class="input" type="password" formControlName="motDePasse" autocomplete="current-password">
            @if (inv('motDePasse')) { <span class="field-error">Le mot de passe est obligatoire.</span> }
          </div>
          <button class="btn block" type="submit" [disabled]="envoi()">
            @if (envoi()) { <span class="spinner"></span> Connexion… } @else { Se connecter }
          </button>
        </form>

        @if (auth.googleEnabled) {
          <div class="sep"><span>ou</span></div>
          <div #google class="google"></div>
        }

        <p class="center small" style="margin-top:16px">Pas encore de compte ? <a routerLink="/inscription">Inscrivez-vous</a> et recevez 1 000 crédits.</p>
      </div>
    </section>
  `,
  styles: [`
    .auth { display: flex; justify-content: center; }
    .auth .card { width: 100%; max-width: 440px; margin-top: 10px; }
    .sep { display: flex; align-items: center; gap: 10px; margin: 16px 0; color: var(--muted); font-size: .85rem; }
    .sep::before, .sep::after { content: ''; flex: 1; height: 1px; background: var(--line); }
    .google { display: flex; justify-content: center; min-height: 44px; }
  `]
})
export class LoginComponent implements AfterViewInit {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  /** Paramètre de requête ?retour=… (page à rejoindre après connexion). */
  readonly retour = input<string>();
  @ViewChild('google') googleHost?: ElementRef<HTMLElement>;

  readonly envoi = signal(false);
  readonly erreur = signal('');
  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    motDePasse: ['', [Validators.required]]
  });

  inv(name: 'email' | 'motDePasse'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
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
    this.auth.login(this.form.getRawValue()).subscribe(this.observer());
  }

  private observer() {
    return {
      next: (r: AuthResponse) => {
        this.envoi.set(false);
        this.toast.success(`Bienvenue ${r.utilisateur.prenom} !`);
        const cible = r.utilisateur.role === 'ADMIN' ? '/admin' : this.retour()?.startsWith('/') ? this.retour()! : '/';
        void this.router.navigateByUrl(cible);
      },
      error: (e: unknown) => { this.envoi.set(false); this.erreur.set(errorMessage(e)); }
    };
  }
}
