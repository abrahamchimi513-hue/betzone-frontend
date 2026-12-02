# BetZone — Frontend (Angular 19)

Interface mobile-first inspirée des applications de paris modernes : en-tête vert foncé, cotes jaunes 1 / X / 2, coupon latéral (bureau) ou feuille modale (mobile), navigation basse sur téléphone. **Crédits virtuels uniquement.**

- Backend / Swagger : voir le README du backend
- Application déployée : `https://VOTRE-FRONTEND.vercel.app`

## Lancer en local
```bash
npm install
npm start          # http://localhost:4200
```
Le backend doit tourner sur http://localhost:8080 (voir `src/environments/environment.ts`).

## Configuration (aucun secret)
- `src/environments/environment.ts` (dev) et `environment.prod.ts` (prod) : `apiUrl` et `googleClientId` (l'ID client Google est public).

## Comptes de test
`admin@betzone.com` / `Admin@1234` · `parieur@betzone.com` / `Parieur@1234`

## Fonctionnalités
- Routing + guards (`authGuard`, `guestGuard`, `parieurGuard`, `adminGuard`), pages 404 et 403
- Signaux Angular (session, solde, coupon, favoris, chargement), intercepteurs fonctionnels (JWT, spinner, session expirée)
- **Spinner global** sur tous les appels API (barre de progression + voile après 350 ms), spinners dans chaque bouton d'action, squelettes et états vides
- Formulaires réactifs validés (inscription, connexion, pari 1–500, dépôt, profil, admin)
- Menu selon le rôle, **responsive** téléphone / tablette / bureau
- Admin : tableau de bord, matchs (création, cotes, résultat, annulation), catalogue, utilisateurs, paris

## Déploiement (Vercel)
1. Importer le dépôt, framework Angular ; `vercel.json` gère la sortie `dist/betzone-web/browser` et la réécriture SPA.
2. Avant le build, renseigner `apiUrl` (URL Render + `/api`) et `googleClientId` dans `environment.prod.ts`.
3. Ajouter l'URL Vercel dans `CORS_ALLOWED_ORIGINS` (Render) et dans les origines autorisées Google.
