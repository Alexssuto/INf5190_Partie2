-- =====================================================================
-- Schéma de la base de données de la pizzeria (INF5190 – Partie 2)
-- Exécution : npm run db:init   (ou : psql -d pizzeria -f db/schema.sql)
-- Le script est ré-exécutable : il supprime puis recrée les tables.
-- =====================================================================

DROP TABLE IF EXISTS commande_legumes;
DROP TABLE IF EXISTS commandes;
DROP TABLE IF EXISTS garnitures;
DROP TABLE IF EXISTS formats;
DROP TABLE IF EXISTS administrateurs;
DROP TABLE IF EXISTS session;

-- ---------------------------------------------------------------------
-- Formats de pizza (Petite, Moyenne, Grande)
-- ---------------------------------------------------------------------
CREATE TABLE formats (
    id    SERIAL PRIMARY KEY,
    nom   VARCHAR(50)   NOT NULL UNIQUE,
    prix  NUMERIC(6, 2) NOT NULL CHECK (prix >= 0)
);

-- ---------------------------------------------------------------------
-- Garnitures : une seule table, la colonne "type" distingue
-- les viandes des légumes.
-- ---------------------------------------------------------------------
CREATE TABLE garnitures (
    id    SERIAL PRIMARY KEY,
    nom   VARCHAR(50)   NOT NULL,
    type  VARCHAR(10)   NOT NULL CHECK (type IN ('viande', 'legume')),
    prix  NUMERIC(6, 2) NOT NULL CHECK (prix >= 0)
);
-- Empêche deux garnitures du même type avec le même nom (insensible à la casse)
CREATE UNIQUE INDEX garnitures_type_nom_unique ON garnitures (type, LOWER(nom));

-- ---------------------------------------------------------------------
-- Commandes
-- On enregistre les NOMS (format, viande, légumes) au moment de la
-- commande : si une garniture est supprimée plus tard, l'historique
-- des commandes reste intact.
-- ---------------------------------------------------------------------
CREATE TABLE commandes (
    id             SERIAL PRIMARY KEY,
    date_commande  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    format         VARCHAR(50)   NOT NULL,
    viande         VARCHAR(50),              -- NULL = aucune viande
    total          NUMERIC(8, 2) NOT NULL CHECK (total >= 0)
);

-- Une commande peut avoir plusieurs légumes (relation 1 -> N)
CREATE TABLE commande_legumes (
    id           SERIAL PRIMARY KEY,
    commande_id  INTEGER     NOT NULL REFERENCES commandes (id) ON DELETE CASCADE,
    legume       VARCHAR(50) NOT NULL
);

-- ---------------------------------------------------------------------
-- Administrateurs (authentification – section 4)
-- Le mot de passe est stocké sous forme de hachage bcrypt, jamais en clair.
-- Le compte initial est créé par un script Node.js (pas d'INSERT ici).
-- ---------------------------------------------------------------------
CREATE TABLE administrateurs (
    id                 SERIAL PRIMARY KEY,
    nom_utilisateur    VARCHAR(50)  NOT NULL UNIQUE,
    mot_de_passe_hash  VARCHAR(100) NOT NULL
);

-- ---------------------------------------------------------------------
-- Sessions de connexion (express-session + connect-pg-simple).
-- Le serveur la crée aussi automatiquement si elle manque.
-- ---------------------------------------------------------------------
CREATE TABLE session (
    sid     VARCHAR      NOT NULL PRIMARY KEY,
    sess    JSON         NOT NULL,
    expire  TIMESTAMP(6) NOT NULL
);
CREATE INDEX "IDX_session_expire" ON session (expire);

-- =====================================================================
-- Données initiales (reprises du frontend du TP1)
-- =====================================================================
INSERT INTO formats (nom, prix) VALUES
    ('Petite',  8.00),
    ('Moyenne', 12.00),
    ('Grande',  15.00);

INSERT INTO garnitures (nom, type, prix) VALUES
    ('Pepperoni',  'viande', 3.00),
    ('Poulet',     'viande', 3.00),
    ('Viande',     'viande', 3.00),
    ('Crevette',   'viande', 3.00),
    ('Oignon',     'legume', 1.00),
    ('Poivron',    'legume', 1.00),
    ('Olives',     'legume', 1.00),
    ('Champignon', 'legume', 1.00);
