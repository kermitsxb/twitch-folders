# Twitch Folders — extension Chrome pour classer les chaînes suivies en dossiers

Date: 2026-08-26
Statut: Approuvé

## Contexte et objectif

Twitch affiche les chaînes suivies dans une liste plate, sans organisation
possible. L'extension permet de regrouper ces chaînes en dossiers/catégories
personnalisés (ex. "Speedrun", "Musique"), affichés directement dans la
barre latérale gauche de Twitch, en remplaçant la liste native par des
groupes repliables.

## Périmètre V1

- Créer / renommer / supprimer un dossier.
- Assigner une chaîne à un dossier via clic droit (menu contextuel custom).
- Dossiers repliables/dépliables dans la sidebar.
- Tri "live d'abord" puis alphabétique à l'intérieur de chaque dossier.
- Groupe virtuel "Sans dossier" pour les chaînes non assignées.

Hors périmètre V1 : couleurs de dossier, sous-dossiers, glisser-déposer,
export/import manuel.

## Stockage

`chrome.storage.sync` — synchronisation automatique entre les navigateurs
Chrome connectés au même compte Google. Limite ~100 Ko / 512 clés, largement
suffisante pour ce cas d'usage.

Modèle de données :

```json
{
  "folders": [
    { "id": "f_abc123", "name": "Speedrun", "order": 0 },
    { "id": "f_def456", "name": "Musique", "order": 1 }
  ],
  "assignments": {
    "shroud": "f_abc123",
    "gamesdonequick": "f_abc123"
  }
}
```

- Clé d'assignation : `channelLogin` (identifiant stable extrait du lien
  `/username` de chaque item de la sidebar), pas le nom affiché.
- Une chaîne absente de `assignments` tombe dans le groupe virtuel
  "Sans dossier", affiché en dernier.
- L'état replié/déplié de chaque dossier est stocké dans
  `chrome.storage.local` (état d'UI transitoire, pas besoin de sync).

## Architecture

Extension Manifest V3, sans background/service worker (pas d'appel réseau
propre à l'extension).

- **`content-script`** — injecté sur `twitch.tv` :
  - `sidebar-scanner.ts` : détecte la sidebar native des chaînes suivies et
    en extrait les données (login, nom affiché, avatar, statut live,
    jeu/titre si affiché, lien).
  - `sidebar-renderer.ts` : masque la liste native, construit et injecte
    l'UI de dossiers repliables.
  - `context-menu.ts` : gère le clic droit sur une carte de chaîne
    (menu custom positionné au curseur).
  - `index.ts` : point d'entrée, orchestration + `MutationObserver`.
- **`storage`** — module partagé typé pour lire/écrire
  `chrome.storage.sync` et `chrome.storage.local`.
- **`popup`** — UI de gestion des dossiers (lister, renommer, supprimer).
  La création peut aussi se faire depuis le menu contextuel
  ("Nouveau dossier…").

### Approche technique pour la sidebar

Approche retenue : lecture des données depuis le DOM natif affiché
(nom, avatar, statut live, viewers) plutôt que par interception des
requêtes GraphQL internes de Twitch. Une fois les données extraites, la
liste native est masquée (`display:none`) et remplacée par une UI
entièrement contrôlée par l'extension (nœuds DOM propres, pas de
réutilisation/déplacement des nœuds React de Twitch).

Justification : éviter la manipulation directe des nœuds gérés par React
(fragile — React les re-render et peut annuler nos changements), tout en
restant moins dépendant du schéma interne GraphQL de Twitch (qui peut
changer sans préavis et casserait totalement l'extraction si elle en
dépendait).

### Composants UI dans la sidebar

- Un en-tête repliable par dossier : nom + compteur de chaînes live
  dedans (ex. "Speedrun (2)").
- Sous chaque en-tête : cartes de chaînes (avatar, nom, jeu, viewers),
  triées live d'abord puis alphabétique.
- Clic droit sur une carte → menu contextuel listant les dossiers
  existants + "Nouveau dossier…" + "Retirer du dossier".

## Résilience aux changements de Twitch

Risque principal du projet : Twitch peut changer sa structure DOM/classes
CSS à tout moment.

- Sélection par attributs sémantiques stables (`data-a-target`, `href` du
  lien de chaîne, structure `aside`/`nav`) plutôt que par classes CSS
  générées.
- Si le sélecteur ne trouve rien : l'extension logue une erreur en
  console et **laisse la sidebar native intacte** — jamais de masquage
  tant que l'extraction n'a pas réussi.
- `MutationObserver` avec debounce (~150ms) sur le conteneur de la
  sidebar pour capter les mises à jour (nouveaux streamers live,
  changement de viewers) sans reconstruire toute l'UI à chaque
  micro-mutation.

## Build & structure du projet

```
twitch-folders/
  manifest.json
  src/
    content/
      index.ts
      sidebar-scanner.ts
      sidebar-renderer.ts
      context-menu.ts
    popup/
      index.html
      index.ts
    storage/
      index.ts
    styles/
      sidebar.css
  vite.config.ts
  package.json
  tsconfig.json
```

TypeScript + Vite (`@crxjs/vite-plugin`) pour le packaging MV3 avec
hot-reload en dev. Pas de framework UI (React/Vue/etc.) — vanilla DOM,
périmètre trop réduit pour justifier une dépendance supplémentaire.

## Tests

Pas de DOM Twitch réel fiable en test automatisé (structure dynamique et
changeante) → tests unitaires sur la logique pure :

- Parsing des données depuis une fixture HTML statique de la sidebar.
- Logique de regroupement/tri des chaînes par dossier.
- Module storage (avec mock de `chrome.storage`).

Vérification manuelle en conditions réelles pour le rendu et les
interactions (clic droit, replier/déplier, masquage/restauration de la
liste native).
