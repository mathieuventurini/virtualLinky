# Compteur Linky virtuel

Web-app de simulation UI (non connectee a un vrai compteur) pour formation et assistance client.

## Lancer le projet

```bash
npm install
npm run dev
```

## Utilisation rapide

- `+` (bouton ou fleche droite): ecran suivant
- `-` (bouton ou fleche gauche): ecran precedent
- `Home` ou bouton `REPOS`: retour ecran REPOS
- Appuis `+` et `-` a moins de 1 seconde: retour REPOS
- Veille automatique configurable (60s par defaut)
- Toggle `Grille 16ch` pour afficher les 16 colonnes LCD

## Tests

```bash
npm test
```

Couvre:
- navigation `+/-`
- `fit16` (truncate/pad/normalisation)
- generation de sequence (BASE, HP/HC, TEMPO + index inactifs)

## Adapter ou ajouter un cadran

1. Ouvrir `src/lib/screenLibrary.ts`.
2. Ajouter un `ScreenDefinition` dans `generateScreenLibrary` (id, title, render).
3. Si besoin, ajouter des champs dans `src/types/meter.ts` et initialiser les valeurs dans `src/lib/defaultConfig.ts`.
4. Ajouter un test dans `src/lib/screenLibrary.test.ts`.
