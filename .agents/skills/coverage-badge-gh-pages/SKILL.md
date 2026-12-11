---
name: coverage-badge-gh-pages
description: >-
  À utiliser lorsque l'utilisateur demande d'ajouter une mesure de couverture de tests en CI et
  d'afficher un badge de couverture dans le README sans service tiers (ni Codecov/Coveralls, ni
  Shields.io), en publiant le badge SVG sur une branche dédiée gh-pages.
---

# Badge de Couverture Autonome via GitHub Actions et `gh-pages`

Ce runbook permet de mettre en place un badge de couverture de tests **100 % autonome** (aucun service tiers ni API externe de badge) tout en gardant l'historique de la branche principale (`main`) propre.

## Architecture cible

1. **Mesure de couverture** dans le job de test CI (ex. `node --test --experimental-test-coverage`, `pytest --cov`, JaCoCo).
2. **Génération locale du badge SVG** (`badges/coverage.svg`) et d'un rapport HTML (`index.html`) dans un dossier dédié ignoré par Git (ex. `coverage/site/`).
3. **Publication sur la branche `gh-pages`** (hors `pull_request`) via `JamesIves/github-pages-deploy-action@v4`, évitant tout commit automatisé sur `main`.
4. **Intégration dans `README.md`** avec un lien `raw` suffixé par `?raw=true` (compatible dépôts publics et privés), pointant vers le rapport HTML publié.

## Procédure d'implémentation

### 1. Configurer la collecte de couverture et le `.gitignore`
- Vérifier que le dossier de sortie (`coverage/`) est listé dans `.gitignore`.
- Configurer la commande de test pour produire un rapport exploitable sur les fichiers sources uniquement (exclure les fichiers de test) :
  - **Node.js `>=22` (`node:test`)** : créer `coverage/` avant exécution, puis lancer :
    ```bash
    node --test --experimental-test-coverage --test-coverage-include="src/**/*.js" \
      --test-reporter=spec --test-reporter-destination=stdout \
      --test-reporter=lcov --test-reporter-destination=coverage/lcov.info \
      tests/unit/*.test.js
    ```
  - **Autres stacks** : produire un rapport LCOV, JSON summary ou CSV (ex. `jacocoTestReport.csv` ou `coverage.xml`) dans `coverage/`.

### 2. Générer le badge SVG et le rapport HTML localement
- Produire `coverage/site/badges/coverage.svg` et `coverage/site/index.html` sans requête HTTP externe :
  - Calculer le pourcentage global (`linesHit / linesFound * 100`).
  - Attribuer une couleur selon le seuil (`>=90` `#4c1`, `>=80` `#97ca00`, `>=70` `#a4a61d`, `>=60` `#dfb317`, `>=50` `#fe7d37`, `<50` `#e05d44`).
  - Adapter dynamiquement la largeur du rectangle droit du SVG à la longueur du texte (`XX.X%` ou `100%`).
  - Écrire un résumé Markdown dans `$GITHUB_STEP_SUMMARY` si la variable d'environnement est définie.
- Sur un projet Node.js ESM sans dépendance externe, réutiliser le modèle de script autonome [scripts/coverage-badge.mjs](../../../scripts/coverage-badge.mjs).

### 3. Mettre à jour le workflow GitHub Actions
Dans `.github/workflows/*.yml` :
1. **Job de test (`test-and-verify`)** :
   - Exécuter les tests avec couverture puis le générateur de badge.
   - Publier `coverage/site/` en artefact (`actions/upload-artifact@v7`, `name: coverage-site`).
2. **Job de publication du badge (`publish-coverage`)** :
   - Dépendre du job de test (`needs: test-and-verify`).
   - Restreindre à la branche principale hors PR : `if: github.ref == 'refs/heads/main' && github.event_name != 'pull_request'`.
   - Accorder `permissions: contents: write`.
   - Télécharger l'artefact (`actions/download-artifact@v8`) et déployer sur `gh-pages` :
     ```yaml
     - uses: JamesIves/github-pages-deploy-action@v4
       with:
         branch: gh-pages
         folder: coverage/site
     ```
3. **Si le dépôt déploie déjà une app statique sur GitHub Pages (`actions/deploy-pages`)** :
   - Télécharger aussi `coverage-site` dans le job `deploy-pages` et copier son contenu dans un sous-dossier `_site/coverage/` (à côté des fichiers de l'application à la racine `_site/`) afin de conserver l'application à `/` et le rapport à `/coverage/`.

### 4. Ajouter le badge dans `README.md`
Insérer le badge avec le paramètre `?raw=true` (indispensable si le dépôt est ou devient privé, afin d'éviter l'expiration des jetons temporaires de redirection) :

```markdown
[![Test Coverage](https://github.com/<owner>/<repo>/raw/gh-pages/badges/coverage.svg?raw=true)](https://<owner>.github.io/<repo>/coverage/)
```

*(Si GitHub Pages publie directement la branche `gh-pages` sans sous-dossier `/coverage/`, lier vers `https://<owner>.github.io/<repo>/`.)*

## Vérifications et pièges à éviter
- **Permissions Actions** : vérifier `permissions: contents: write` sur le job `publish-coverage` (et que les réglages du dépôt autorisent l'écriture par `GITHUB_TOKEN`).
- **PRs externes / branches** : ne jamais pousser sur `gh-pages` depuis une `pull_request` (risque d'écraser le badge de `main` ou d'échouer sur un token en lecture seule).
- **Validation locale** :
  - Exécuter la commande de couverture et le script de génération du badge, puis vérifier l'ouverture de `coverage/site/badges/coverage.svg` et `coverage/site/index.html`.
  - Valider la syntaxe de `package.json` et contrôler `git status` pour vérifier que `coverage/` reste ignoré.
