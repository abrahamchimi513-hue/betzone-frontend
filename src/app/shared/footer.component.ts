import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import { AuthService } from '../core/auth.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink, IconComponent],
  template: `
    <footer class="footer">
      <div class="container">
        <div class="grid-f">
          <section class="brand">
            <a class="logo" routerLink="/" aria-label="BetZone, accueil">Bet<span>Zone</span></a>
            <p>La plateforme de paris sportifs en <b>crédits virtuels</b>. Football, basketball et plus encore, sans aucun argent réel.</p>
            <span class="age"><app-icon name="shield" [size]="16" /> Projet pédagogique · Aucune mise réelle</span>
          </section>

          <nav aria-label="Navigation du pied de page">
            <h4>Navigation</h4>
            <ul>
              @if (!auth.isAdmin()) { <li><a routerLink="/">Matchs à venir</a></li> }
              @if (auth.isParieur()) {
                <li><a routerLink="/mes-paris">Mes paris</a></li>
                <li><a routerLink="/favoris">Mes favoris</a></li>
                <li><a routerLink="/portefeuille">Portefeuille</a></li>
              }
              @if (auth.isAdmin()) { <li><a routerLink="/admin">Administration</a></li> }
              @if (!auth.isLoggedIn()) {
                <li><a routerLink="/connexion">Connexion</a></li>
                <li><a routerLink="/inscription">Créer un compte</a></li>
              }
            </ul>
          </nav>

          <section>
            <h4>Développeurs</h4>
            <ul>
              <li><a [href]="swaggerUrl" target="_blank" rel="noopener"><app-icon name="book" [size]="15" /> Documentation API (Swagger)</a></li>
              <li><span class="muted-f"><app-icon name="code" [size]="15" /> Spring Boot · Angular · MySQL</span></li>
            </ul>
          </section>

          <section>
            <h4>Jeu responsable</h4>
            <ul class="info">
              <li><app-icon name="info" [size]="15" /> Les crédits n'ont aucune valeur réelle.</li>
              <li><app-icon name="lock" [size]="15" /> Ils ne peuvent être ni achetés ni retirés.</li>
              <li><app-icon name="shield" [size]="15" /> Vos données restent privées.</li>
            </ul>
          </section>
        </div>

        <div class="bar">
          <span>© {{ annee }} BetZone. Tous droits réservés.</span>
          <span>Fait avec Spring Boot et Angular</span>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    .footer { background: var(--green-900); color: #b9d3c6; margin-top: 24px; padding: 34px 0 calc(var(--bottom-h) + 78px + env(safe-area-inset-bottom)); border-top: 4px solid var(--yellow); }
    .grid-f { display: grid; gap: 26px; grid-template-columns: 1fr; }
    .logo { font-size: 1.6rem; font-weight: 900; color: #fff; letter-spacing: .5px; }
    .logo span { color: var(--yellow); }
    .logo:hover { text-decoration: none; }
    .brand p { margin: 10px 0 14px; max-width: 380px; line-height: 1.55; }
    .brand b { color: #fff; }
    .age { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border: 1px solid var(--green-600); border-radius: 999px; font-size: .8rem; color: var(--yellow); }
    h4 { color: #fff; font-size: .95rem; margin: 0 0 12px; text-transform: uppercase; letter-spacing: .06em; }
    ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 9px; }
    li { display: flex; align-items: center; gap: 8px; }
    a { color: #b9d3c6; display: inline-flex; align-items: center; gap: 8px; }
    a:hover { color: var(--yellow); text-decoration: none; }
    .muted-f { display: inline-flex; align-items: center; gap: 8px; }
    .info li { align-items: flex-start; line-height: 1.4; }
    .info app-icon { margin-top: 2px; color: var(--yellow); }
    .bar { margin-top: 28px; padding-top: 16px; border-top: 1px solid rgba(255, 255, 255, .12); display: flex; justify-content: space-between; gap: 8px 16px; flex-wrap: wrap; font-size: .82rem; color: #8fb2a1; }
    @media (min-width: 640px) { .grid-f { grid-template-columns: 1fr 1fr; } }
    @media (min-width: 900px) {
      .footer { padding-bottom: 26px; }
      .grid-f { grid-template-columns: 1.6fr 1fr 1.2fr 1.3fr; gap: 34px; }
    }
  `]
})
export class FooterComponent {
  readonly auth = inject(AuthService);
  readonly annee = new Date().getFullYear();
  readonly swaggerUrl = environment.apiUrl.replace(/\/api\/?$/, '') + '/swagger-ui.html';
}
