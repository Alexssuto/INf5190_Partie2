# Pizzeria – INF5190, Partie 2

Application monopage (SPA) de commande de pizzas.

- **Frontend** : React + Vite (`frontend/`)
- **Backend** : Node.js + Express 5 (`server.js`, `routes/`)
- **Base de données** : PostgreSQL (`db/`)

> Les sections Tests et Déploiement seront complétées par l'équipe.

---

## Structure du projet

```
.
├── server.js              Démarre le serveur (app.listen)
├── app.js                 App Express : "/" (SPA) + "/api/..." (exportée pour les tests)
├── package.json           Dépendances et scripts du backend
├── .env.example           Modèle des variables d'environnement (copier en .env)
├── db/
│   ├── schema.sql         Création des tables + données initiales
│   ├── init.js            Exécute schema.sql (npm run db:init)
│   ├── creer-admin.js     Crée un compte admin, mot de passe haché bcrypt (npm run admin:create)
│   └── pool.js            Connexion partagée à PostgreSQL
├── routes/
│   ├── formats.js         /api/formats
│   ├── garnitures.js      /api/garnitures/viandes et /api/garnitures/legumes
│   ├── commandes.js       /api/commandes
│   ├── auth.js            /api/login, /api/logout          (section 4)
│   └── gestion.js         /api/gestion                     (section 5)
├── models/
│   ├── garnitures.js      Validation + requêtes SQL des garnitures (partagé API / gestion)
│   └── administrateurs.js Vérification bcrypt des identifiants, création d'admin
├── middleware/
│   ├── auth.js            exigerAdmin (API -> 401) et exigerConnexion (pages -> /api/login)
│   └── session.js         Configuration express-session (sessions stockées dans PostgreSQL)
├── views/                 Pages HTML serveur de /api/login et /api/gestion
├── public/admin.css       Style de ces pages (servi sous /api/static/)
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

# 3b. Créer un compte administrateur (pour /api/login)
npm run admin:create -- admin unMotDePasseSolide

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
| `SESSION_SECRET` | Secret qui signe le cookie de session (**obligatoire en production**) | chaîne aléatoire de 64 caractères |
| `NODE_ENV`     | `production` sur l'hébergeur (cookie HTTPS seulement), `test` pour les tests (sessions en mémoire) | `development` |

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
| `session`          | Sessions de connexion (gérée par `connect-pg-simple`)                          |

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
- POST et DELETE sont **protégés** par `exigerAdmin` : sans session admin, la réponse est `401 { "message": "Authentification requise (POST /api/login)" }`. Voir [Authentification](#authentification-et-administration-sections-4-et-5) pour les appeler depuis Postman.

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

---

## Authentification et administration (sections 4 et 5)

L'authentification utilise une **session côté serveur** (`express-session`) : le navigateur ne reçoit qu'un cookie `pizzeria.sid` (httpOnly, SameSite=Lax, HTTPS en production). Les données de session sont stockées dans la table `session` de PostgreSQL.

| Méthode | URL            | Comportement                                                                                       |
| ------- | -------------- | -------------------------------------------------------------------------------------------------- |
| GET     | `/api/login`   | Page HTML avec le formulaire (`nom_utilisateur`, `mot_de_passe`). Déjà connecté → redirige vers `/api/gestion`. |
| POST    | `/api/login`   | Identifiants valides → `303` vers `/api/gestion`. Invalides → `401`, même page avec un message d'erreur. Champ vide → `400`. |
| POST    | `/api/logout`  | Termine la session → `303` vers `/api/login`.                                                       |
| GET     | `/api/gestion` | Formulaire d'ajout d'un légume + liste des légumes. **Non connecté → `303` vers `/api/login`.**      |
| POST    | `/api/gestion` | Ajoute le légume (`nom`, `prix`) puis `303` vers `/api/gestion` avec un message de succès. Erreur → `400`/`409` avec message. **Non connecté → `303` vers `/api/login`.** |

`POST /api/login` accepte un formulaire HTML (`application/x-www-form-urlencoded`) **ou** du JSON (`{ "nom_utilisateur": "...", "mot_de_passe": "..." }`).

### Créer un administrateur

```bash
npm run admin:create -- <nom_utilisateur> <mot_de_passe>   # 8 caractères minimum
# ou (hébergeur) : ADMIN_USER=admin ADMIN_PASSWORD=... npm run admin:create
```

Si le compte existe déjà, son mot de passe est remplacé. Le mot de passe est haché avec bcrypt (`bcryptjs`, coût 10).

### Appeler les routes protégées depuis Postman (section 2.7)

1. `POST http://localhost:3000/api/login` avec Body → `x-www-form-urlencoded` (`nom_utilisateur`, `mot_de_passe`).
   Postman suit la redirection et **garde automatiquement le cookie** `pizzeria.sid`.
2. Les requêtes `POST /api/garnitures/...` et `DELETE /api/garnitures/...` suivantes fonctionnent (sans le login : `401`).

### Protéger une nouvelle route

```js
import { exigerAdmin, exigerConnexion } from '../middleware/auth.js';

router.post('/', exigerAdmin, ...);      // API JSON : 401 si non connecté
router.get('/page', exigerConnexion, ...); // page HTML : redirection vers /api/login
```

L'admin connecté est disponible dans `req.session.admin` (`{ id, nomUtilisateur }`).

### Pour les tests (section 6)

`app.js` exporte l'application sans démarrer le serveur. Avec `NODE_ENV=test`, les sessions sont gardées en mémoire. Exemple avec `supertest` :

```js
import request from 'supertest';
import app from '../app.js';
import { creerOuMettreAJourAdmin } from '../models/administrateurs.js';

await creerOuMettreAJourAdmin('admin-test', 'motdepasse123');
const agent = request.agent(app); // garde le cookie entre les requêtes
await agent.post('/api/login').type('form')
    .send({ nom_utilisateur: 'admin-test', mot_de_passe: 'motdepasse123' })
    .expect(303).expect('Location', '/api/gestion');
await agent.get('/api/gestion').expect(200);
```
## Tests des interactions Frontend / Backend / PostgreSQL (Section 6.3)

### Scénario 1 : Création et persistance d'une commande depuis l'interface React
1. **Action :** Sur la page principale (`http://localhost:3000/`), sélection du format **Moyenne** (12,00 $), de la viande **Pepperoni** (3,00 $) et des légumes **Oignon** (1,00 $) et **Olives** (1,00 $), puis clic sur **Commander**.
2. **Résultat attendu :**
   - Une requête `POST /api/commandes` est envoyée au serveur Express avec `{ formatId: 2, viandeId: 1, legumeIds: [5, 7] }`.
   - Le serveur calcule le total (`17.00$`) à partir des tarifs en base de données et insère la commande dans `commandes` et `commande_legumes`.
   - La commande apparaît immédiatement dans la section **Commandes** du frontend et reste affichée après un rechargement complet de la page (`F5`).
3. **Preuves :**
   - Affichage frontend : `captures/01-commande-frontend.png`
   - Données persistées dans PostgreSQL : `captures/02-commande-postgres.png`

### Scénario 2 : Ajout d'une garniture par l'administrateur et mise à jour dynamique du menu
1. **Action :** Connexion via `/api/login`, puis ajout du légume **Ananas** au prix de **1.50 $** via le formulaire protégé `/api/gestion`.
2. **Résultat attendu :**
   - Le serveur enregistre la ligne dans la table `garnitures` (`type = 'legume'`).
   - En retournant sur la SPA (`/`), l'appel `GET /api/garnitures/legumes` retourne la liste mise à jour et le composant `ListePrix` affiche dynamiquement `Garniture Ananas .... 1.50$`.
3. **Preuve :**
   - Menu mis à jour : `captures/03-gestion-et-menu.png`

### Vérification automatisée associée (`tests/api.test.js`)
Les mêmes flux sont également validés automatiquement par la suite `6.3 – Persistance PostgreSQL et cohérence des données` dans `tests/api.test.js` (`npm test`), qui interroge directement PostgreSQL après les appels HTTP.

## Déploiement en production (Section 7)

### URL publique de l'application
- **Application en ligne :** `https://inf5190-pizzeria.onrender.com` *(vérifier que l'URL correspond exactement à celle affichée sur Render)*
- **Interface d'administration :** `https://inf5190-pizzeria.onrender.com/api/login`

> **Note :** L'application étant hébergée sur une instance gratuite Render, le service se met en veille après 15 minutes d'inactivité ; la première requête après une pause peut prendre environ 50 secondes pour démarrer le serveur.

### Plateforme d'hébergement
L'ensemble de l'application (frontend, backend et base de données) est hébergé sur **Render** (région Oregon) :
- **Service Web (Node.js) :** Héberge le serveur Express 5 qui sert à la fois les fichiers statiques compilés de l'interface React (`frontend/dist`) sur `/` et les routes de l'API REST ainsi que les pages d'administration (`/api/...`).
- **Base de données (PostgreSQL) :** Instance PostgreSQL managée sur Render, reliée au service web via la variable d'environnement `DATABASE_URL` avec connexion sécurisée (`DB_SSL=true`).

### Architecture de déploiement
1. **Build :** Lors du déploiement sur Render, la commande `npm install && npm --prefix frontend install --include=dev && npm --prefix frontend run build` installe les dépendances du backend et du frontend (incluant Vite), puis compile l'interface React dans `frontend/dist`.
2. **Initialisation :** Le schéma PostgreSQL (`npm run db:init`) et le compte administrateur (`npm run admin:create`) ont été initialisés sur l'instance PostgreSQL de production.
3. **Exécution :** Le serveur démarre avec `npm start` (`node server.js`). En production (`NODE_ENV=production`), Express active `trust proxy` afin de supporter le proxy inverse HTTPS de Render et sécuriser les cookies de session (`pizzeria.sid` avec `secure: true` et `httpOnly: true`).
4. **Persistance :** Les formats, garnitures, commandes, comptes administrateurs et sessions utilisateurs (`connect-pg-simple`) sont tous stockés de manière persistante dans la base de données PostgreSQL de Render.
