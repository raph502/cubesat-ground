---
name: atdd-workflow
description: >-
  À utiliser lorsque l'utilisateur demande d'ajouter une fonctionnalité, implémenter une user story,
  traduire un critère d'acceptation ou corriger un bug en suivant la démarche ATDD (Acceptance
  Test-Driven Development) avec Playwright et node:test sur ce projet.
---

# Workflow ATDD (Playwright + Node Test)

Ce guide décrit la procédure pas-à-pas pour développer en **ATDD** dans ce dépôt.

## Étapes du cycle ATDD

### 1. Formuler les critères d'acceptation
Décomposer la demande en scénarios **Étant donné / Quand / Alors** (Given / When / Then) portant sur le comportement observable par l'opérateur de la station sol (affichage, feedback, tableau `#telemetry-rows`, statut `#pass-status`, rejet d'erreur).

### 2. Écrire le test d'acceptation (Red — E2E)
1. Créer ou modifier un fichier `*.spec.js` dans `tests/e2e/` (par exemple `tests/e2e/station.spec.js`).
2. Utiliser les APIs `@playwright/test` (`test`, `expect`, `page.goto("/")`).
3. Exécuter le test ciblé pour vérifier qu'il échoue avant toute implémentation :
   ```bash
   npx playwright test tests/e2e/<fichier>.spec.js
   ```

### 3. Écrire les tests unitaires de domaine (Red — Unitaire)
Si le critère implique du décodage de trame, de la validation ou du calcul métier :
1. Ajouter les cas nominaux et limites dans `tests/unit/telemetry.test.js` (avec `node:test` et `node:assert/strict`).
2. Exécuter les tests unitaires pour confirmer l'échec initial :
   ```bash
   npm run test:unit
   ```

### 4. Implémenter le strict nécessaire (Green)
1. Placer la logique pure et testable hors navigateur dans `src/telemetry.js` (ou un module ES importé par chemin relatif `./...js`).
2. Mettre à jour `src/index.html`, `src/styles.css` et `src/app.js` uniquement pour le câblage UI/DOM.
3. Ne jamais introduire d'import depuis `node_modules` dans `src/` (le dossier `src/` est servi statiquement par `http-server` et GitHub Pages).
4. Vérifier que les tests unitaires puis E2E passent :
   ```bash
   npm run test:unit
   npm run test:e2e
   ```

### 5. Refactoriser et valider l'ensemble (Refactor)
1. Simplifier le code et supprimer les duplications sans modifier le comportement couvert.
2. Lancer la suite complète comme le fait la CI :
   ```bash
   npm test
   ```

## Critères de validation
- Le test d'acceptation Playwright a d'abord échoué (phase Red), puis passé après implémentation (phase Green).
- `npm test` se termine avec un code de sortie `0` sans tests ignorés ni assertions assouplies.
