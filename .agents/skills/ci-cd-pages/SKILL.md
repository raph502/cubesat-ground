---
name: ci-cd-pages
description: >-
  À utiliser lors de la modification du workflow GitHub Actions (.github/workflows/ci-cd.yml),
  de la préparation d'une pull request ou d'un push sur main, ou pour vérifier localement que
  l'application est prête pour le déploiement GitHub Pages.
---

# Vérification CI/CD et Déploiement GitHub Pages

## Structure du pipeline (`.github/workflows/ci-cd.yml`)
1. **Job `test-and-verify`** (déclenché sur `push` / `pull_request` vers `main`, et `workflow_dispatch`) :
   - Node.js `24` avec cache `npm`.
   - `npm ci`
   - `npm run test:coverage` (exécute `node --test --experimental-test-coverage` et produit `coverage/lcov.info`)
   - `npm run coverage:badge` (génère localement `coverage/site/badges/coverage.svg` et `coverage/site/index.html`, sans service tiers)
   - `npx playwright install --with-deps --only-shell chromium`
   - `npm run test:e2e` (publie `playwright-report/` en artefact pendant 7 jours en cas d'échec).
2. **Job `publish-coverage`** (`needs: test-and-verify`, sur `main` hors PR) :
   - Publie `coverage/site` (`badges/coverage.svg` et `index.html`) sur la branche dédiée `gh-pages` via `JamesIves/github-pages-deploy-action@v4`.
3. **Job `deploy-pages`** (`needs: test-and-verify`) :
   - Prépare `_site/` avec `src/` à la racine et `coverage/site/` sous `_site/coverage/`, puis déploie sur `github-pages` (`actions/deploy-pages@v5`).

## Checklist pré-push / pré-PR
1. Vérifier que tous les fichiers nécessaires à l'exécution navigateur résident bien dans `src/` et utilisent des chemins relatifs (`./styles.css`, `./app.js`, `./telemetry.js`).
2. Vérifier que `package-lock.json` est à jour si `package.json` a été modifié (requis par `npm ci` en CI).
3. Rejouer localement la séquence de vérification de la CI :
   ```bash
   npm run test:unit
   npm run test:e2e
   ```
4. Contrôler l'état Git (`git status`, `git diff`) pour s'assurer qu'aucun fichier temporaire (`playwright-report/`, `test-results/`) n'est suivi à tort.
