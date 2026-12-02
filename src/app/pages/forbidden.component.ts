import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-forbidden',
  standalone: true,
  imports: [IconComponent, RouterLink],
  template: `
    <section class="container page">
      <div class="card center" style="max-width:520px;margin:30px auto;padding:34px 20px">
        <div class="big-ic danger"><app-icon name="ban" [size]="52" /></div>
        <h1>403 — Accès refusé</h1>
        <p class="muted">Vous n'avez pas les droits nécessaires pour consulter cette page.</p>
        <a class="btn" [routerLink]="auth.isAdmin() ? '/admin' : '/'">Retour à l'accueil</a>
      </div>
    </section>
  `
})
export class ForbiddenComponent {
  readonly auth = inject(AuthService);
}
