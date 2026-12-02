// Interfaces TypeScript — une par DTO du backend.

export type Role = 'PARIEUR' | 'ADMIN';
export type Fournisseur = 'LOCAL' | 'GOOGLE';
export type Issue = 'VICTOIRE_DOMICILE' | 'NUL' | 'VICTOIRE_EXTERIEUR';
export type StatutMatch = 'PROGRAMME' | 'TERMINE' | 'ANNULE';
export type StatutPari = 'EN_ATTENTE' | 'GAGNE' | 'PERDU' | 'ANNULE';
export type TypeTransaction = 'DEPOT' | 'MISE' | 'GAIN' | 'REMBOURSEMENT';

export interface Page<T> {
  contenu: T[];
  page: number;
  taille: number;
  totalElements: number;
  totalPages: number;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  errors?: Record<string, string> | { champ: string; message: string }[] | null;
}

/* ---- Authentification ---- */
export interface RegisterRequest { nom: string; prenom: string; email: string; motDePasse: string; }
export interface LoginRequest { email: string; motDePasse: string; }
export interface ProfilRequest { nom: string; prenom: string; }
export interface Utilisateur {
  id: number; nom: string; prenom: string; email: string;
  role: Role; fournisseur: Fournisseur; actif: boolean; dateInscription: string;
}
export interface AuthResponse { token: string; utilisateur: Utilisateur; }

/* ---- Catalogue ---- */
export interface Sport { id: number; nom: string; }
export interface SportRequest { nom: string; }
export interface Competition { id: number; nom: string; pays: string | null; sportId: number; sportNom: string; }
export interface CompetitionRequest { nom: string; pays: string | null; sportId: number; }
export interface Equipe { id: number; nom: string; ville: string | null; logo: string | null; sportId: number; sportNom: string; }
export interface EquipeRequest { nom: string; ville: string | null; logo: string | null; sportId: number; }

/* ---- Matchs et cotes ---- */
export interface Cote { id: number; issue: Issue; valeur: number; }
export interface Match {
  id: number; coupEnvoi: string; statut: StatutMatch;
  scoreDomicile: number | null; scoreExterieur: number | null;
  competitionId: number; competition: string; sportId: number; sport: string;
  equipeDomicile: Equipe; equipeExterieur: Equipe; cotes: Cote[];
}
export interface MatchRequest {
  competitionId: number; equipeDomicileId: number; equipeExterieurId: number; coupEnvoi: string;
  coteDomicile: number; coteNul: number; coteExterieur: number;
}
export interface CotesRequest { coteDomicile: number; coteNul: number; coteExterieur: number; }
export interface ResultatRequest { scoreDomicile: number; scoreExterieur: number; }

/* ---- Paris ---- */
export interface PariRequest { matchId: number; issue: Issue; mise: number; }
export interface Pari {
  id: number; matchId: number; competition: string; equipeDomicile: string; equipeExterieur: string;
  coupEnvoi: string; scoreDomicile: number | null; scoreExterieur: number | null;
  issue: Issue; mise: number; coteFigee: number; gainPotentiel: number;
  statut: StatutPari; datePari: string; utilisateurEmail: string;
}

/* ---- Portefeuille ---- */
export interface Transaction { id: number; type: TypeTransaction; montant: number; date: string; }
export interface Portefeuille { solde: number; transactions: Transaction[]; }
export interface DepotRequest { montant: number; }
export interface Stats {
  nombreUtilisateurs: number; nombreParis: number; totalMises: number;
  totalGainsVerses: number; matchsAVenir: number;
}
