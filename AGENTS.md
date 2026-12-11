# AGENTS.md — Station Sol CubeSat 3U (MVP)

Ce document définit les règles permanentes pour tout agent intervenant sur ce dépôt.

## Contexte et architecture du projet

Application web statique (**Vanilla JS**, **ES Modules** sans bundler) simulant la station sol d'un CubeSat 3U (réception, décodage, alertes et archivage de télémétrie, calcul de fenêtre de passage).

- `src/index.html` : interface opérateur (formulaire de trame, élévation antenne, journal).
- `src/styles.css` : styles de l'interface.
- `src/telemetry.js` : logique métier pure (décodage de trames `v1` / `v2`, calcul `evaluatePassWindow`).
- `src/app.js` : câblage DOM (`initApp`) et gestion de l'historique en mémoire.
- `tests/unit/*.test.js` : tests unitaires avec le runner natif Node.js (`node --test`, `node:assert/strict`).
- `tests/e2e/*.spec.js` : tests fonctionnels et d'acceptation avec **Playwright** (`@playwright/test`).
- `.github/workflows/ci-cd.yml` : pipeline CI/CD GitHub Actions (`test-and-verify` puis `deploy-pages` sur GitHub Pages).

## Outils et commandes de référence

- **Runtime** : Node.js `>= 22` (CI sur Node `24`), `"type": "module"` dans `package.json`.
- **Serveur local** : `npm start` (`http-server src -p 4173 -c-1`, URL `http://127.0.0.1:4173`).
- **Tests unitaires** : `npm run test:unit` (`node --test tests/unit/*.test.js`).
- **Couverture & badge** : `npm run test:coverage` puis `npm run coverage:badge` (`scripts/coverage-badge.mjs` génère `coverage/site/badges/coverage.svg` et `coverage/site/index.html` sans service externe).
- **Tests E2E / Acceptation** : `npm run test:e2e` (`playwright test`, démarre `http-server` via `playwright.config.js`).
- **Suite complète** : `npm test` (`npm run test:unit && npm run test:e2e`).

## Workflow ATDD (Acceptance Test-Driven Development)

Tout développement de fonctionnalité, évolution ou correction suit strictement le cycle **ATDD** :

1. **Spécifier par l'acceptation (Red — E2E)** :
   - Traduire le besoin en critères d'acceptation observables (Given / When / Then).
   - Écrire ou compléter d'abord un test d'acceptation Playwright dans `tests/e2e/`.
   - Exécuter `npm run test:e2e` pour vérifier que le nouveau test échoue pour la raison attendue.
2. **Boucle unitaire (Red — Unitaire, si logique métier)** :
   - Pour toute règle de parsing, validation ou calcul (`src/telemetry.js`), écrire d'abord les tests `node --test` dans `tests/unit/`.
   - Exécuter `npm run test:unit` et confirmer l'échec initial.
3. **Implémenter (Green)** :
   - Écrire le code minimal dans `src/` pour faire passer les tests unitaires puis les tests d'acceptation.
   - Isoler la logique métier pure (sans dépendance au DOM) dans `src/telemetry.js` (ou un module dédié dans `src/`), et limiter `src/app.js` au rendu et aux événements DOM.
4. **Refactoriser et valider (Refactor)** :
   - Nettoyer le code sans altérer le comportement, puis exécuter `npm test` (`test:unit` + `test:e2e`).
   - Ne jamais modifier ou affaiblir un test existant pour masquer un défaut d'implémentation.

## Contraintes techniques et conventions

- **Zéro build / zéro dépendance runtime** : le répertoire `src/` est déployé directement sur GitHub Pages. Tous les imports dans `src/` doivent être des chemins relatifs ES Modules valides côté navigateur (avec extension `.js`, sans package `node_modules`).
- **Contrat DOM** : préserver les identifiants et rôles utilisés par l'UI et Playwright (`#elevation-input`, `#pass-status`, `#telemetry-form`, `#telemetry-input`, `#feedback`, `#telemetry-rows`), sauf mise à jour explicite et coordonnée avec `tests/e2e/`.
- **Spécifications télémétrie** :
  - Format `v1` : `SAT1|BAT:85|TEMP:21|MODE:NOMINAL`
  - Format `v2` : `V2|SAT1|BAT:64|TEMP:28|SOLAR:1|MODE:PAYLOAD`
  - Alerte (`alert: true`) si `BAT < 20` ou `TEMP > 45` (ou valeur numérique invalide selon la spécification des tests).
  - Fenêtre de passage visible si `elevationDeg >= minElevationDeg` (défaut `15°`).
- **Définition de « Terminé »** : aucune modification dans `src/` ou `tests/` n'est considérée terminée sans exécution réussie de `npm test` (et vérification de compatibilité statique pour `deploy-pages`).
