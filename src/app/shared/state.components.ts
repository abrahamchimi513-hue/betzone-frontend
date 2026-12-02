import { Component, input } from '@angular/core';
import { IconComponent } from './icon.component';

/** Spinner de bloc (chargement d'une zone). */
@Component({
  selector: 'app-loader',
  standalone: true,
  template: `<div class="block-loader" role="status"><span class="spinner dark lg"></span><span>{{ texte() }}</span></div>`
})
export class LoaderComponent {
  readonly texte = input('Chargement…');
}

/** Squelettes de lignes pendant le chargement. */
@Component({
  selector: 'app-skeleton',
  standalone: true,
  template: `@for (n of lignes(); track n) { <div class="skeleton" style="height:64px;margin-bottom:10px"></div> }`
})
export class SkeletonComponent {
  readonly nb = input(4);
  lignes(): number[] { return Array.from({ length: this.nb() }, (_, i) => i); }
}

/** État vide. */
@Component({
  selector: 'app-empty',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="empty">
      <span class="big" aria-hidden="true"><app-icon [name]="icone()" [size]="54" /></span>
      <h3>{{ titre() }}</h3>
      <p>{{ texte() }}</p>
      <ng-content />
    </div>
  `
})
export class EmptyComponent {
  readonly icone = input('ball');
  readonly titre = input('Rien à afficher');
  readonly texte = input('');
}
