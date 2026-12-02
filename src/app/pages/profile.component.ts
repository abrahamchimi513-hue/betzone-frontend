import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { errorMessage } from '../core/util';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [IconComponent, ReactiveFormsModule, DatePipe],
  template: `
    <section class="container page stack">
      <h1 class="title"><app-icon name="user" [size]="24" /> Mon profil</h1>
      <div class="card" style="max-width:560px">
        <dl class="infos">
          <dt>Email</dt><dd>{{ auth.user()?.email }}</dd>
          <dt>Connexion</dt><dd>{{ auth.user()?.fournisseur === 'GOOGLE' ? 'Compte Google' : 'Email et mot de passe' }}</dd>
          <dt>Inscrit le</dt><dd>{{ auth.user()?.dateInscription | date: 'dd/MM/yyyy' }}</dd>
        </dl>

        <form [formGroup]="form" (ngSubmit)="enregistrer()" novalidate>
          <div class="field" [class.invalid]="inv('prenom')">
            <label for="prenom">Prénom</label>
            <input id="prenom" class="input" formControlName="prenom">
            @if (inv('prenom')) { <span class="field-error">Le prénom est obligatoire (80 caractères max).</span> }
          </div>
          <div class="field" [class.invalid]="inv('nom')">
            <label for="nom">Nom</label>
            <input id="nom" class="input" formControlName="nom">
            @if (inv('nom')) { <span class="field-error">Le nom est obligatoire (80 caractères max).</span> }
          </div>
          @if (erreur()) { <div class="alert error">{{ erreur() }}</div> }
          <button class="btn" type="submit" [disabled]="envoi()">
            @if (envoi()) { <span class="spinner"></span> Enregistrement… } @else { Enregistrer }
          </button>
        </form>
      </div>
    </section>
  `,
  styles: [`
    .infos { display: grid; grid-template-columns: auto 1fr; gap: 6px 14px; margin: 0 0 18px; }
    .infos dt { color: var(--muted); } .infos dd { margin: 0; font-weight: 600; overflow-wrap: anywhere; }
  `]
})
export class ProfileComponent {
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly envoi = signal(false);
  readonly erreur = signal('');
  readonly form = this.fb.nonNullable.group({
    prenom: [this.auth.user()?.prenom ?? '', [Validators.required, Validators.maxLength(80)]],
    nom: [this.auth.user()?.nom ?? '', [Validators.required, Validators.maxLength(80)]]
  });

  inv(n: 'prenom' | 'nom'): boolean {
    const c = this.form.controls[n];
    return c.invalid && (c.touched || c.dirty);
  }

  enregistrer(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.envoi()) return;
    this.envoi.set(true);
    this.erreur.set('');
    this.auth.updateProfile(this.form.getRawValue()).subscribe({
      next: () => { this.envoi.set(false); this.toast.success('Profil mis à jour.'); },
      error: (e: unknown) => { this.envoi.set(false); this.erreur.set(errorMessage(e)); }
    });
  }
}
