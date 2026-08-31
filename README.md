# Twitch Folders

Extension Chrome (Manifest V3) qui permet de classer les chaînes Twitch
suivies en dossiers, directement dans la barre latérale de Twitch.

## Fonctionnalités

- Créer, renommer et supprimer des dossiers depuis le popup de l'extension.
- Assigner une chaîne à un dossier via un clic droit dans la sidebar.
- Dossiers repliables/dépliables, avec tri des chaînes par nombre de viewers
  (décroissant) ou par nom — chaînes live toujours affichées en premier.
- Bouton pour basculer entre la vue par dossiers et la liste native de Twitch.
- Interface disponible en français, anglais, allemand, italien et espagnol.
- Aucune modification de la liste native n'est appliquée si la structure de
  la page Twitch n'est pas reconnue : la sidebar d'origine reste intacte.

## Installation en local (mode développeur)

```bash
npm install
npm run build
```

Puis dans Chrome :

1. Ouvrir `chrome://extensions`.
2. Activer le **Mode développeur** (en haut à droite).
3. Cliquer sur **Charger l'extension non empaquetée** et sélectionner le
   dossier `dist/` généré par `npm run build`.

## Développement

```bash
npm run dev        # build en mode watch (Vite)
npm test           # suite de tests (Vitest)
npm run typecheck  # vérification TypeScript
npm run build      # build de production dans dist/
```

## Stack technique

- **Content script** (injecté dans `twitch.tv`) : TypeScript vanilla, sans
  framework — la sidebar Twitch est scannée et reconstruite avec des API DOM
  natives pour rester légère et éviter tout conflit avec React (utilisé par
  Twitch lui-même).
- **Popup** : React + Tailwind CSS + composants shadcn/ui.
- **Build** : Vite + `@crxjs/vite-plugin` (packaging Manifest V3).
- **Tests** : Vitest + Testing Library (jsdom).

## Structure du projet

```
src/
  content/    # scan de la sidebar, regroupement, rendu, injection
  popup/      # UI React de gestion des dossiers
  storage/    # accès à chrome.storage (sync + local)
  i18n/       # traductions (fr, en, de, it, es)
  components/ui/  # composants shadcn/ui
  styles/     # CSS injecté dans la page Twitch
```

## Licence

MIT — voir [LICENSE](./LICENSE).
