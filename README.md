# Eirval

PWA de worldbuilding personnel dédiée à Eirval, un unique monde médiéval-fantastique aux touches
steampunk. Mono-utilisateur, mono-univers, 100 % locale, mobile-first.

Un atelier d'écriture pour cet unique univers de fiction, pensé pour créer le soir en mode détendu :
aucune planification, aucune dette narrative, aucun rangement. Tout se crée au fil de l'écriture,
à partir d'une page blanche totale.

## Démarrer

```bash
npm install
npm run dev
```

Puis ouvrir l'URL affichée (par défaut `http://localhost:5173`).

Autres commandes :

```bash
npm run build      # build de production + service worker PWA
npm run preview    # sert le build de production
npm run typecheck  # vérification des types
```

## Principes non négociables

- L'app ne **bloque que l'impossible dur** (liste fermée de 4 cas). Tout le reste est un
  avertissement doux, ignorable définitivement.
- **Un refus n'efface jamais rien** : il explique, donne le lien vers la cause et ramène au champ
  à corriger.
- **Tout champ vide est valide.** Une entité peut n'être qu'un nom pendant des mois.
- **Aucune saisie n'est demandée deux fois** : position, Maintenant, points de synchronisation,
  backlinks et habitants sont déduits, jamais saisis.
- **Le passé et le présent existent, jamais le futur.**
- **Rien ne se supprime, tout s'archive.**
- **Zéro réseau, zéro IA, zéro compte, zéro analytics.** Tous les contrôles sont déterministes.

## Ce que contient l'app

- **Hiérarchie spatiale** galaxie → système → planète → région → ville → lieu, tous les niveaux
  optionnels et insérables a posteriori.
- **Entités** (lieux, personnages, factions, pouvoirs, objets, espèces, axiomes) avec des champs
  à **révisions datées** : une entité reste unique toute sa vie, ce sont ses champs qui évoluent.
- **Stats à paliers descriptifs**, nommés librement, avec correspondance chiffrée bidirectionnelle
  et création de nouveaux paliers à la demande quand une valeur sort du barème.
- **Scènes découpées en segments**, chacun ancré à un lieu et une date ; éditeur plein écran avec
  autocomplete `[[ ]]` et création d'entité en ligne.
- **États définis par l'utilisateur** (mort, rasée, borgne, épuisé…) avec propagation, expiration
  et modificateurs de stats — le seul mécanisme de saisie que l'app demande.
- **Horloges locales par planète**, sans temps universel ; les points de synchronisation entre
  frises émergent des scènes.
- **Roue de probabilités** accessible partout, en mode libre ou en comparaison de stats, avec des
  poids en décimal exact (jamais de flottant binaire).
- **Vues de lecture** : chronologie, carte spatiale générée, Codex contemplatif avec ambiances
  héritées par lieu.
- **Export / import JSON** complet et versionné, backups automatiques locaux.

## Stack

React · Vite · TypeScript · Dexie (IndexedDB) · CodeMirror 6 · SVG custom · vite-plugin-pwa.

Zéro backend, zéro compte, zéro appel réseau.
