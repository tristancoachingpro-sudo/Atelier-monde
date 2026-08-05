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

- **Un monde unique, Eirval**, avec une hiérarchie spatiale région → ville → lieu, tous les niveaux
  optionnels et insérables a posteriori. Une fiche fixe pour Eirval elle-même (calendrier, notes du
  monde, journal du monde).
- **Entités** (lieux, personnages, factions, pouvoirs, objets, espèces, axiomes, et tout type
  personnalisé) avec des champs à **révisions datées** : une entité reste unique toute sa vie, ce
  sont ses champs qui évoluent. Alias, tags transversaux et image (redimensionnée avant stockage)
  sur chaque fiche.
- **`SelecteurEntite`** unique et partagé partout dans l'app : recherche insensible aux accents,
  filtres par type, entités récentes ou épinglées en premier, création en ligne sans quitter
  l'écran en cours.
- **Types de champs** sur les sections de fiche : texte, date, nombre (avec unité), choix (unique
  ou multiple), booléen, couleur, liste — au-delà du texte libre, avec la même mécanique de
  révisions datées et d'affichage à une date passée pour tous.
- **Stats à paliers descriptifs**, nommés librement, avec correspondance chiffrée bidirectionnelle,
  création de nouveaux paliers à la demande, et **modificateurs** éditables sur toute entité.
- **Scènes découpées en segments**, chacun ancré à un lieu et une date ; éditeur plein écran avec
  autocomplete `[[ ]]`, barre d'outils tactile pour insérer une entité, et création d'entité en
  ligne.
- **Arcs narratifs** (route `/arcs`) : renommer, décrire, clore, archiver, réordonner leurs scènes.
- **États définis par l'utilisateur** (mort, rasée, borgne, épuisé…) avec propagation, expiration,
  modificateurs de stats, note et date de fin, et une gestion complète (actifs et passés) sur
  chaque fiche.
- **Relations** modifiables et supprimables, avec note, et **types de relation** définis par
  l'utilisateur portant des champs typés (route commerciale, lien de vassalité…) sans avoir besoin
  de créer un type d'entité artificiel.
- **Horloges locales**, sans temps universel ; les points de synchronisation entre frises émergent
  des scènes.
- **Roue de probabilités** accessible partout, en mode libre ou en comparaison de stats, avec des
  poids en décimal exact (jamais de flottant binaire).
- **Recherche** dans les noms, alias, tags, le texte de toutes les révisions de tous les champs et
  les notes en vrac, avec extrait de contexte et tri par pertinence.
- **Vue tableau** par type d'entité : colonnes sélectionnables (champs typés, stats, habitants,
  nombre de scènes), tri, totaux, export CSV.
- **Écran de cohérence**, en lecture seule : liens introuvables, relations orphelines, doublons de
  nom, entités isolées, scènes en suspens… présentés comme des chantiers ouverts, jamais corrigés
  automatiquement.
- **Vues de lecture** : chronologie, carte spatiale générée, Codex contemplatif avec ambiances
  héritées par lieu et filtre par tag.
- **Export / import JSON** complet et versionné (parcourt dynamiquement toutes les tables, y
  compris les futures), backups automatiques locaux, stockage persistant.

## Stack

React · Vite · TypeScript · Dexie (IndexedDB) · CodeMirror 6 · SVG custom · vite-plugin-pwa.

Zéro backend, zéro compte, zéro appel réseau.
