// Accès aux garnitures dans la BD, partagé par :
//   - l'API REST            (routes/garnitures.js)
//   - la page de gestion    (routes/gestion.js)
// Ainsi les règles de validation et les requêtes SQL ne sont écrites
// qu'une seule fois.
import pool from '../db/pool.js';

// Catégorie dans l'URL -> type dans la BD, avec le prix par défaut (menu du TP1)
export const CATEGORIES = {
    viandes: { type: 'viande', prixParDefaut: 3.0 },
    legumes: { type: 'legume', prixParDefaut: 1.0 },
};

// Limites imposées par le schéma (VARCHAR(50), NUMERIC(6, 2))
const NOM_MAX = 50;
const PRIX_MAX = 9999.99;

// Levée par ajouterGarniture() quand le nom existe déjà pour ce type.
export class GarnitureExisteDejaError extends Error {
    constructor(nom) {
        super(`La garniture "${nom}" existe déjà`);
        this.name = 'GarnitureExisteDejaError';
    }
}

// Vérifie les données d'une nouvelle garniture.
// Renvoie { erreur: '...' } si invalide, sinon { nom, prix } nettoyés.
// "prix" doit déjà être un nombre (ou undefined/null -> prix par défaut).
export function validerGarniture({ nom, prix }, prixParDefaut) {
    const nomNettoye = typeof nom === 'string' ? nom.trim() : '';
    const prixFinal = prix ?? prixParDefaut;

    if (!nomNettoye || nomNettoye.length > NOM_MAX) {
        return { erreur: `Le champ "nom" est requis (${NOM_MAX} caractères max)` };
    }
    if (typeof prixFinal !== 'number' || !Number.isFinite(prixFinal)
        || prixFinal < 0 || prixFinal > PRIX_MAX) {
        return { erreur: `Le champ "prix" doit être un nombre entre 0 et ${PRIX_MAX}` };
    }
    return { nom: nomNettoye, prix: prixFinal };
}

// Liste des garnitures d'un type ('viande' ou 'legume')
export async function listerGarnitures(type) {
    // NUMERIC est renvoyé en texte par "pg" : ::float le convertit en nombre JSON
    const { rows } = await pool.query(
        'SELECT id, nom, prix::float AS prix FROM garnitures WHERE type = $1 ORDER BY id',
        [type]
    );
    return rows;
}

// Ajoute une garniture déjà validée. Renvoie la ligne créée.
export async function ajouterGarniture({ nom, type, prix }) {
    try {
        // $1, $2, $3 = requête paramétrée : protège contre l'injection SQL
        const { rows } = await pool.query(
            `INSERT INTO garnitures (nom, type, prix) VALUES ($1, $2, $3)
             RETURNING id, nom, prix::float AS prix`,
            [nom, type, prix]
        );
        return rows[0];
    } catch (err) {
        // 23505 = violation de contrainte d'unicité dans PostgreSQL
        if (err.code === '23505') throw new GarnitureExisteDejaError(nom);
        throw err;
    }
}

// Supprime une garniture. Renvoie true si une ligne a été supprimée.
// Le "AND type = $2" empêche de supprimer un légume via /viandes/:id
export async function supprimerGarniture(id, type) {
    const { rowCount } = await pool.query(
        'DELETE FROM garnitures WHERE id = $1 AND type = $2',
        [id, type]
    );
    return rowCount > 0;
}
