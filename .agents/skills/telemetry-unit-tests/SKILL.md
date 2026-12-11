---
name: telemetry-unit-tests
description: >-
  À utiliser pour concevoir, exécuter ou maintenir les tests unitaires Node.js (node --test)
  dans tests/unit/ ou pour faire évoluer les fonctions métier de src/telemetry.js (parseTelemetryFrame,
  evaluatePassWindow).
---

# Tests Unitaires Node.js (`node --test`) et Télémétrie

## Outils et conventions
- Runner natif : `node --test tests/unit/*.test.js` (via `npm run test:unit`).
- Imports ES Modules (`"type": "module"`) :
  ```js
  import test from "node:test";
  import assert from "node:assert/strict";
  ```
- Cible principale : `src/telemetry.js` (fonctions pures, sans dépendance DOM).

## Spécifications actuelles de `src/telemetry.js`
- `parseTelemetryFrame(rawLine)` :
  - Format `v1` : `SAT1|BAT:85|TEMP:21|MODE:NOMINAL`
  - Format `v2` : `V2|SAT1|BAT:64|TEMP:28|SOLAR:1|MODE:PAYLOAD` (`solarActive: fields.SOLAR === "1"`)
  - Retourne `{ valid: false, error }` pour une trame vide, sans identifiant satellite, sans champs ou avec un champ mal formé (sans `:`).
  - Seuil d'alerte : `alert: true` si `BAT < 20` ou `TEMP > 45` (ou valeur `NaN`).
- `evaluatePassWindow(elevationDeg, minElevationDeg = 15)` :
  - Lève `Error("Élévation invalide")` si `elevationDeg` n'est pas un nombre valide.
  - Retourne `{ visible: elevationDeg >= minElevationDeg, elevationDeg, minElevationDeg }`.

## Procédure
1. Ajouter les cas de test dans `tests/unit/telemetry.test.js` (cas nominaux, bornes `BAT = 20` / `BAT = 19`, `TEMP = 45` / `TEMP = 46`, `elevationDeg = 15`, trames tronquées ou mal formées).
2. Exécuter les tests unitaires :
   ```bash
   npm run test:unit
   ```
3. Pour cibler un seul fichier ou filtrer par nom :
   ```bash
   node --test tests/unit/telemetry.test.js
   node --test --test-name-pattern="trame v2" tests/unit/*.test.js
   ```

## Validation
- Vérifier que tous les tests passent avec `assert/strict` sans désactiver d'assertions existantes.
