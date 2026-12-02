import { Component, EventEmitter, Output, input } from '@angular/core';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-pager',
  standalone: true,
  imports: [IconComponent],
  template: `
    @if (totalPages() > 1) {
      <div class="pager">
        <button class="btn light sm" type="button" [disabled]="page() <= 0" (click)="changer.emit(page() - 1)"><app-icon name="chevron-left" [size]="16" /> Précédent</button>
        <span class="small muted">Page {{ page() + 1 }} / {{ totalPages() }}</span>
        <button class="btn light sm" type="button" [disabled]="page() + 1 >= totalPages()" (click)="changer.emit(page() + 1)">Suivant <app-icon name="chevron-right" [size]="16" /></button>
      </div>
    }
  `
})
export class PagerComponent {
  readonly page = input.required<number>();
  readonly totalPages = input.required<number>();
  @Output() changer = new EventEmitter<number>();
}
