import { HttpErrorResponse } from '@angular/common/http';
import { ApiError, Issue, StatutMatch, StatutPari, TypeTransaction } from './models';

/** Transforme n'importe quelle erreur en message lisible (format d'erreur uniforme du backend). */
export function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'Serveur injoignable. Vérifiez votre connexion ou réessayez dans un instant.';
    }
    const body = err.error as Partial<ApiError> | null;
    if (body && typeof body === 'object' && body.message) {
      return body.message;
    }
    if (err.status === 401) return 'Session expirée ou identifiants invalides.';
    if (err.status === 403) return 'Accès refusé.';
    if (err.status === 404) return 'Ressource introuvable.';
    if (err.status >= 500) return 'Erreur du serveur. Réessayez plus tard.';
  }
  return 'Une erreur est survenue.';
}

/** Erreurs de validation champ par champ renvoyées par le backend (si présentes). */
export function fieldErrors(err: unknown): Record<string, string> {
  if (err instanceof HttpErrorResponse) {
    const e = (err.error as Partial<ApiError> | null)?.errors;
    if (e && !Array.isArray(e)) return e;
    if (Array.isArray(e)) {
      return Object.fromEntries(e.map((x) => [x.champ, x.message]));
    }
  }
  return {};
}

export const ISSUE_SHORT: Record<Issue, string> = { VICTOIRE_DOMICILE: '1', NUL: 'X', VICTOIRE_EXTERIEUR: '2' };
export const ISSUE_LABEL: Record<Issue, string> = {
  VICTOIRE_DOMICILE: 'Victoire domicile', NUL: 'Match nul', VICTOIRE_EXTERIEUR: 'Victoire extérieur'
};
export const ISSUES: Issue[] = ['VICTOIRE_DOMICILE', 'NUL', 'VICTOIRE_EXTERIEUR'];

export const STATUT_PARI_LABEL: Record<StatutPari, string> = {
  EN_ATTENTE: 'En attente', GAGNE: 'Gagné', PERDU: 'Perdu', ANNULE: 'Remboursé'
};
export const STATUT_PARI_CLASS: Record<StatutPari, string> = {
  EN_ATTENTE: 'yellow', GAGNE: 'green', PERDU: 'red', ANNULE: 'gray'
};
export const STATUT_MATCH_LABEL: Record<StatutMatch, string> = {
  PROGRAMME: 'Programmé', TERMINE: 'Terminé', ANNULE: 'Annulé'
};
export const STATUT_MATCH_CLASS: Record<StatutMatch, string> = {
  PROGRAMME: 'blue', TERMINE: 'green', ANNULE: 'gray'
};
export const TYPE_TX_LABEL: Record<TypeTransaction, string> = {
  DEPOT: 'Dépôt', MISE: 'Mise', GAIN: 'Gain', REMBOURSEMENT: 'Remboursement'
};

export function initiales(prenom: string, nom: string): string {
  return ((prenom?.[0] ?? '') + (nom?.[0] ?? '')).toUpperCase() || '?';
}

/** Valeur d'une cote pour une issue donnée (ou null). */
export function coteDe(cotes: { issue: Issue; valeur: number }[], issue: Issue): number | null {
  return cotes.find((c) => c.issue === issue)?.valeur ?? null;
}

/** Convertit une date locale (input datetime-local) en LocalDateTime ISO sans fuseau. */
export function toLocalIso(value: string): string {
  return value.length === 16 ? value + ':00' : value;
}

/** Format attendu par <input type="datetime-local">. */
export function toInputDateTime(iso: string): string {
  return iso.substring(0, 16);
}
