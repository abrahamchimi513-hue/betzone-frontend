import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [IconComponent, RouterLink],
  template: `
    <section class="container page">
      <div class="card center" style="max-width:520px;margin:30px auto;padding:34px 20px">
        <div class="big-ic"><app-icon name="search-x" [size]="52" /></div>
        <h1>404 — Page introuvable</h1>
        <p class="muted">Cette page n'existe pas ou a été déplacée. Le ballon est sorti du terrain !</p>
        <a class="btn" routerLink="/">Retour aux matchs</a>
      </div>
    </section>
  `
})
export class NotFoundComponent {}
