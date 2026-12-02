import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [IconComponent, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <section class="container page">
      <div class="admin">
        <nav class="side" aria-label="Administration">
          <a routerLink="tableau-de-bord" routerLinkActive="on"><app-icon name="dashboard" [size]="18" /> Tableau de bord</a>
          <a routerLink="matchs" routerLinkActive="on"><app-icon name="ball" [size]="18" /> Matchs</a>
          <a routerLink="catalogue" routerLinkActive="on"><app-icon name="folder" [size]="18" /> Catalogue</a>
          <a routerLink="utilisateurs" routerLinkActive="on"><app-icon name="users" [size]="18" /> Utilisateurs</a>
          <a routerLink="paris" routerLinkActive="on"><app-icon name="ticket" [size]="18" /> Paris</a>
        </nav>
        <div class="content"><router-outlet /></div>
      </div>
    </section>
  `,
  styles: [`
    .admin { display: grid; gap: 14px; }
    .side { display: none; background: #fff; border-radius: var(--radius); box-shadow: var(--shadow); padding: 8px; align-self: start; }
    .side a { display: flex; align-items: center; gap: 10px; padding: 11px 12px; border-radius: 8px; color: var(--text); font-weight: 600; }
    .side a:hover { background: #f4f7f5; text-decoration: none; }
    .side a.on { background: var(--green-800); color: #fff; }
    .content { min-width: 0; }
    @media (min-width: 900px) { .admin { grid-template-columns: 230px 1fr; } .side { display: block; position: sticky; top: calc(var(--header-h) + 14px); } }
  `]
})
export class AdminShellComponent {}
