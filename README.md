# Pizzeria – INF5190, Partie 2

Application monopage (SPA) de commande de pizzas.

- **Frontend** : React + Vite (`frontend/`)
- **Backend** : Node.js + Express 5 (`server.js`, `routes/`)
- **Base de données** : PostgreSQL (`db/`)

> Les sections Authentification, Tests et Déploiement seront complétées par l'équipe.

---

## Structure du projet

```
.
├── server.js              Point d'entrée Express : "/" (SPA) + "/api/..."
├── package.json           Dépendances et scripts du backend
├── .env.example           Modèle des variables d'environnement (copier en .env)
├── db/
│   ├── schema.sql         Création des tables + données initiales
│   ├── init.js            Exécute schema.sql (npm run db:init)
│   └── pool.js            Connexion partagée à PostgreSQL
├── routes/
│   ├── formats.js         /api/formats
│   ├── garnitures.js      /api/garnitures/viandes et /api/garnitures/legumes
│   └── commandes.js       /api/commandes
├── middleware/
│   └── auth.js            exigerAdmin : protège POST/DELETE des garnitures (à compléter)
└── frontend/              SPA React (TP1)
```

---

## Installation et exécution locale

Prérequis : **Node.js 20+** et **PostgreSQL** (installé localement ou via Docker).

```bash
# 1. Dépendances du backend
npm install

# 2. Variables d'environnement
cp .env.example .env        # puis modifier DATABASE_URL dans .env

# 3. Créer la base (une seule fois), puis les tables + données initiales
createdb pizzeria           # ou via pgAdmin
npm run db:init

# 4. Compiler le frontend (génère frontend/dist, servi par Express sur "/")
npm run build

# 5. Démarrer le serveur
npm start                   # http://localhost:3000
```

**PostgreSQL avec Docker (option rapide)** :

```bash
docker run -d --name pizzeria-pg -e POSTGRES_PASSWORD=motdepasse -e POSTGRES_DB=pizzeria -p 5432:5432 postgres:16-alpine
```

**Développement du frontend avec rechargement à chaud** : lancer `npm run dev` à la racine (API sur le port 3000), puis `npm run dev` dans `frontend/` (port 5173). Vite redirige automatiquement les appels `/api` vers le port 3000 (voir `frontend/vite.config.js`).

### Variables d'environnement

| Variable       | Description                                              | Exemple                                              |
| -------------- | -------------------------------------------------------- | ---------------------------------------------------- |
| `PORT`         | Port du serveur Express                                  | `3000`                                               |
| `DATABASE_URL` | Chaîne de connexion PostgreSQL                           | `postgresql://postgres:motdepasse@localhost:5432/pizzeria` |
| `DB_SSL`       | `true` si l'hébergeur exige SSL (production)             | `false`                                              |

---

## Base de données

Le script [`db/schema.sql`](db/schema.sql) crée les tables et insère les données du TP1. Il est **ré-exécutable** : il supprime puis recrée tout.

| Table              | Rôle                                                                          |
| ------------------ | ----------------------------------------------------------------------------- |
| `formats`          | Petite / Moyenne / Grande et leur prix                                        |
| `garnitures`       | Viandes et légumes (colonne `type` = `viande` ou `legume`) et leur prix       |
| `commandes`        | Une ligne par commande : date, format, viande, total                          |
| `commande_legumes` | Les légumes d'une commande (une commande → plusieurs légumes)                 |
| `administrateurs`  | Comptes admin : `nom_utilisateur` + `mot_de_passe_hash` (bcrypt)               |

**Choix de conception** : une commande enregistre les *noms* du format, de la viande et des légumes au moment où elle est passée. Ainsi, supprimer une garniture plus tard ne modifie pas l'historique des commandes.

---

## Contrat d'API

Toutes les réponses sont en JSON. En cas d'erreur, le corps est `{ "message": "..." }`.

### Formats

| Méthode | URL            | Réponse                                             |
| ------- | -------------- | --------------------------------------------------- |
| GET     | `/api/formats` | `200` – `[{ "id": 1, "nom": "Petite", "prix": 8 }, ...]` |

### Garnitures

`{categorie}` = `viandes` ou `legumes`.

| Méthode | URL                                | Corps                                | Réponses                                                         |
| ------- | ---------------------------------- | ------------------------------------ | ---------------------------------------------------------------- |
| GET     | `/api/garnitures/{categorie}`      | –                                    | `200` – `[{ "id": 1, "nom": "Pepperoni", "prix": 3 }, ...]`      |
| POST    | `/api/garnitures/{categorie}`      | `{ "nom": "Bacon", "prix": 3 }`      | `201` – garniture créée · `400` données invalides · `409` existe déjà |
| DELETE  | `/api/garnitures/{categorie}/{id}` | –                                    | `204` – supprimée · `400` id invalide · `404` introuvable        |

- `prix` est facultatif : 3 $ par défaut pour une viande, 1 $ pour un légume.
- POST et DELETE passent par le middleware `exigerAdmin` (protégés une fois l'authentification en place).

### Commandes

| Méthode | URL              | Corps                                                    | Réponses                                       |
| ------- | ---------------- | -------------------------------------------------------- | ---------------------------------------------- |
| GET     | `/api/commandes` | –                                                        | `200` – liste, plus récentes en premier        |
| POST    | `/api/commandes` | `{ "formatId": 2, "viandeId": 1, "legumeIds": [5, 7] }` | `201` – commande créée · `400` données invalides |

- `formatId` : obligatoire.
- `viandeId` : facultatif (`null` ou absent = pas de viande).
- `legumeIds` : facultatif (tableau, vide par défaut).
- Le **total est calculé par le serveur** à partir des prix de la BD.

Exemple de commande renvoyée :

```json
{
  "id": 1,
  "date": "2026-11-27T19:41:35.828Z",
  "format": "Moyenne",
  "viande": "Pepperoni",
  "legumes": ["Oignon", "Olives"],
  "total": 17
}
```

### Exemple d'appel depuis le frontend

```js
// Charger les viandes
const viandes = await fetch('/api/garnitures/viandes').then((r) => r.json());

// Passer une commande
const reponse = await fetch('/api/commandes', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ formatId: 2, viandeId: 1, legumeIds: [5, 7] }),
});
const commande = await reponse.json();
```
