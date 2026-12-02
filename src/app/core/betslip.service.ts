import { Injectable, computed, signal } from '@angular/core';
import { Issue, Match } from './models';
import { coteDe } from './util';

export interface Selection { match: Match; issue: Issue; cote: number; }

/** Coupon de paris : une seule sélection à la fois (un seul pari par match côté backend). */
@Injectable({ providedIn: 'root' })
export class BetslipService {
  readonly selection = signal<Selection | null>(null);
  /** Sur mobile, le coupon s'ouvre en feuille modale. */
  readonly sheetOpen = signal(false);
  readonly count = computed(() => (this.selection() ? 1 : 0));

  /** Sélectionne (ou désélectionne si déjà choisie) une issue d'un match. */
  toggle(match: Match, issue: Issue): void {
    const cur = this.selection();
    if (cur && cur.match.id === match.id && cur.issue === issue) {
      this.clear();
      return;
    }
    const cote = coteDe(match.cotes, issue);
    if (cote === null) return;
    this.selection.set({ match, issue, cote });
  }

  isSelected(matchId: number, issue: Issue): boolean {
    const s = this.selection();
    return !!s && s.match.id === matchId && s.issue === issue;
  }

  clear(): void { this.selection.set(null); this.sheetOpen.set(false); }
  openSheet(): void { this.sheetOpen.set(true); }
  closeSheet(): void { this.sheetOpen.set(false); }
}
