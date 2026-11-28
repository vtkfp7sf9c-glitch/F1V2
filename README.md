# F1 Tracker 🏁

Application web de suivi de la **Formule 1**, 100 % client (aucun backend) : le
navigateur appelle directement l'API gratuite **[Jolpica-F1](https://api.jolpi.ca/docs/)**,
successeur d'Ergast, sans clé API (données depuis 1950).

## Fonctionnalités

- **Calendrier de la saison** : Grands Prix avec date, circuit, pays (drapeau) et
  statut (terminé / à venir / en cours). Le prochain GP est mis en avant avec un
  **compte à rebours** en direct.
- **Classements** pilotes et écuries (onglets) : points, victoires, podiums et
  **évolution de position** par rapport au Grand Prix précédent (▲▼).
- **Résultats par course** : résultat final, grille de départ, qualifications,
  meilleur tour (badge MT) et arrêts au stand.
- **Fiche pilote** : numéro, écurie (couleur), nationalité (drapeau), photo
  (Wikipédia, avec repli sur un avatar à initiales), statistiques de la saison
  (points, victoires, podiums, pole positions) et derniers résultats.
- **Favoris** : étoile ★ sur chaque pilote (stockage local `localStorage`),
  épinglés en haut des classements et de la liste des pilotes.
- **Filtre par saison** : menu déroulant de 1950 à la saison en cours.
- **Résilience réseau** : cache des réponses (mémoire + `localStorage`, TTL 5 min
  pour la saison en cours, 30 jours pour les saisons passées), throttle des appels,
  retries avec respect de l'en-tête `Retry-After` (HTTP 429), **écran de retry**
  et affichage des **dernières données connues** en cas de panne.
- Interface en **français**, thème sombre « racing » (noir / rouge `#e10600`),
  responsive : onglets en haut sur desktop, **navigation fixe en bas sur mobile**,
  squelettes de chargement et animations légères.

## Lancer l'application

Prérequis : Node.js ≥ 18.

```bash
cd f1-tracker
npm install
npm run dev        # serveur de développement → http://localhost:5173
```

Build de production :

```bash
npm run build      # génère dist/ (tsc + vite build)
npm run preview    # sert dist/ localement → http://localhost:4173
```

Hébergement statique : tout le contenu de `dist/` peut être déployé tel quel
(GitHub Pages, Netlify, Vercel...). Les appels API se font directement depuis le
navigateur, aucune configuration serveur n'est nécessaire.

## Structure du projet

```
f1-tracker/
├── index.html
├── package.json
├── vite.config.ts
└── src/
    ├── main.tsx                  # point d'entrée React
    ├── App.tsx                   # assemblage : onglets + vues de détail
    ├── styles.css                # thème sombre F1, responsive, animations
    ├── api/                      # ← toute la logique d'appels API est ici
    │   ├── client.ts             #   fetch + timeout + retries (Retry-After) +
    │   │                         #   throttle + cache mémoire/localStorage
    │   ├── jolpica.ts            #   endpoints Jolpica-F1 typés + pagination
    │   ├── photos.ts             #   photos pilotes via l'API Wikipédia (cache)
    │   ├── openf1.ts             #   point d'entrée futur pour la couche live
    │   └── index.ts
    ├── hooks/
    │   └── useApi.ts             # hook chargement/erreur/cache + reload()
    ├── state/
    │   └── AppContext.tsx        # état global léger : saison + favoris (localStorage)
    ├── utils/                    # formatage FR, drapeaux, couleurs d'écuries, statut GP
    └── components/               # composants réutilisables
        ├── navigation.tsx        #   header, sélecteur de saison, onglets haut/bas
        ├── CalendarView.tsx      #   calendrier + compte à rebours
        ├── StandingsView.tsx     #   classements pilotes/écuries + favoris
        ├── ResultsView.tsx       #   sélecteur de course
        ├── RaceDetail.tsx        #   résultat, grille, qualifs, pit stops
        ├── DriversView.tsx       #   grille des pilotes
        ├── DriverDetail.tsx      #   fiche pilote + stats saison
        ├── Countdown.tsx, RaceCard.tsx, badges.tsx, Skeleton.tsx,
        ├── ErrorState.tsx, icons.tsx
```

## Ajouter plus tard une couche « live » (OpenF1)

La logique réseau est isolée dans `src/api/` : chaque source de données
renvoie le même contrat `ApiResult<T>` (`{ data, fromCache }`) via `fetchCached`.
Pour activer les données live :

1. implémenter dans `src/api/openf1.ts` des fonctions qui appellent
   `fetchCached(OPENF1_BASE, ...)` avec un **TTL très court** (ex. 5 s) ;
2. exposer un hook `useApi` dédié dans `src/hooks/` ;
3. consommer ces données dans les composants (ex. bannière « live » sur le
   calendrier) — **aucune refonte** des vues existantes n'est nécessaire.

## Sources de données

- [Jolpica-F1](https://api.jolpi.ca/docs/) (Ergast-compatible) : calendriers,
  résultats, classements, qualifications, tours rapides, pit stops — sans clé API.
- [Wikipédia](https://en.wikipedia.org/w/api.php) : photos des pilotes (CORS ouvert).

Les favoris et la saison sélectionnée sont stockés localement dans le navigateur
(`localStorage`) ; aucune donnée personnelle n'est transmise à un serveur.
