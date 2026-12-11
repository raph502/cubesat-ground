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
   - `npm run test:unit`
   - `npx playwright install --with-deps --only-shell chromium`
   - `npm run test:e2e` (publie `playwright-report/` en artefact pendant 7 jours en cas d'échec).
2. **Job `deploy-pages`** (`needs: test-and-verify`) :
   - Empaquette uniquement le dossier `src/` (`actions/upload-pages-artifact@v5` avec `path: "src"`).
   - Déploie sur `github-pages` (`actions/deploy-pages@v5`).

## Checklist pré-push / pré-PR
1. Vérifier que tous les fichiers nécessaires à l'exécution navigateur résident bien dans `src/` et utilisent des chemins relatifs (`./styles.css`, `./app.js`, `./telemetry.js`).
2. Vérifier que `package-lock.json` est à jour si `package.json` a été modifié (requis par `npm ci` en CI).
3. Rejouer localement la séquence de vérification de la CI :
   ```bash
   npm run test:unit
   npm run test:e2e
   ```
4. Contrôler l'état Git (`git status`, `git diff`) pour s'assurer qu'aucun fichier temporaire (`playwright-report/`, `test-results/`) n'est suivi à tort.
