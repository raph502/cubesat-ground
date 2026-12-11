---
name: playwright-e2e
description: >-
  À utiliser pour écrire, exécuter ou déboguer les tests fonctionnels et d'acceptation Playwright
  dans tests/e2e/, inspecter le contrat DOM de l'interface station sol, ou diagnostiquer un échec E2E.
---

# Tests E2E et d'Acceptation avec Playwright

## Configuration du projet (`playwright.config.js`)
- Répertoire des tests : `./tests/e2e`
- `baseURL` : `http://127.0.0.1:4173`
- Mode par défaut : `headless: true`, timeout `30_000 ms`
- Serveur web géré automatiquement par Playwright : `npx http-server src -p 4173 -c-1` (`reuseExistingServer: !process.env.CI`).

## Contrat DOM de l'interface (`src/index.html` et `src/app.js`)
- `#elevation-input` : champ numérique d'élévation antenne (valeur initiale `22`).
- `#pass-status` (`role="status"`) : texte `"Passage actif (...)"` ou `"Hors fenêtre (...)"` et attribut `data-visible="true|false"`.
- `#telemetry-form` et `#telemetry-input` : saisie et soumission de trame brute.
- `#feedback` (`role="status"`) : classes `feedback ok`, `feedback alert` ou `feedback error`.
- `#telemetry-rows` : lignes `<tr>` du journal (Satellite, Format, Batterie, Température, Mode, État).

## Procédure d'exécution et de débogage
1. Exécuter toute la suite E2E :
   ```bash
   npm run test:e2e
   ```
2. Exécuter un fichier ou un test précis :
   ```bash
   npx playwright test tests/e2e/station.spec.js
   npx playwright test -g "nom du test"
   ```
3. Si le navigateur Chromium headless manque localement (même commande que la CI) :
   ```bash
   npx playwright install --with-deps --only-shell chromium
   ```
4. En cas d'échec :
   - Vérifier si un autre processus occupe déjà le port `4173`.
   - Consulter la sortie console et, s'il est généré, le rapport dans `playwright-report/`.

## Bonnes pratiques ATDD avec Playwright
- Privilégier les sélecteurs orientés utilisateur (`getByRole`, `getByLabel`) ou les IDs stables du contrat DOM.
- Vérifier à la fois le message utilisateur (`#feedback`) et l'état persistant de l'interface (`#telemetry-rows tr`).
- Chaque scénario doit rester indépendant (chaque test appelle `await page.goto("/")`, ce qui réinitialise `history` en mémoire).
