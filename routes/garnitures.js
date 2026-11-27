// API des garnitures (viandes et légumes).
//
//   GET    /api/garnitures/viandes       liste des viandes
//   POST   /api/garnitures/viandes       ajouter une viande   (admin)
//   DELETE /api/garnitures/viandes/:id   supprimer une viande (admin)
//   … et la même chose avec /legumes
//
// Les deux catégories partagent le même code : le paramètre ":categorie"
// de l'URL est traduit en valeur de la colonne "type" de la table.
import { Router } from 'express';
import pool from '../db/pool.js';
import { exigerAdmin } from '../middleware/auth.js';

const router = Router();

// Catégorie dans l'URL -> type dans la BD, avec le prix par défaut (menu du TP1)
const CATEGORIES = {
    viandes: { type: 'viande', prixParDefaut: 3.0 },
    legumes: { type: 'legume', prixParDefaut: 1.0 },
};

// Vérifie la catégorie une seule fois pour toutes les routes ci-dessous.
// Si elle est valide, on la range dans req.categorie.
router.param('categorie', (req, res, next, valeur) => {
    const categorie = CATEGORIES[valeur];
    if (!categorie) {
        return res.status(404).json({ message: 'Catégorie inconnue (viandes ou legumes)' });
    }
    req.categorie = categorie;
    next();
});

// GET /api/garnitures/:categorie
router.get('/:categorie', async (req, res) => {
    const { rows } = await pool.query(
        'SELECT id, nom, prix::float AS prix FROM garnitures WHERE type = $1 ORDER BY id',
        [req.categorie.type]
    );
    res.json(rows);
});

// POST /api/garnitures/:categorie   corps JSON : { "nom": "Bacon", "prix": 3 }
router.post('/:categorie', exigerAdmin, async (req, res) => {
    const nom = typeof req.body?.nom === 'string' ? req.body.nom.trim() : '';
    const prix = req.body?.prix ?? req.categorie.prixParDefaut;

    if (!nom || nom.length > 50) {
        return res.status(400).json({ message: 'Le champ "nom" est requis (50 caractères max)' });
    }
    if (typeof prix !== 'number' || !Number.isFinite(prix) || prix < 0) {
        return res.status(400).json({ message: 'Le champ "prix" doit être un nombre positif' });
    }

    try {
        // $1, $2, $3 = requête paramétrée : protège contre l'injection SQL
        const { rows } = await pool.query(
            `INSERT INTO garnitures (nom, type, prix) VALUES ($1, $2, $3)
             RETURNING id, nom, prix::float AS prix`,
            [nom, req.categorie.type, prix]
        );
        res.status(201).json(rows[0]);
    } catch (err) {
        // 23505 = violation de contrainte d'unicité dans PostgreSQL
        if (err.code === '23505') {
            return res.status(409).json({ message: `La garniture "${nom}" existe déjà` });
        }
        throw err;
    }
});

// DELETE /api/garnitures/:categorie/:id
router.delete('/:categorie/:id', exigerAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Identifiant invalide' });
    }

    // Le "AND type = $2" empêche de supprimer un légume via /viandes/:id
    const { rowCount } = await pool.query(
        'DELETE FROM garnitures WHERE id = $1 AND type = $2',
        [id, req.categorie.type]
    );
    if (rowCount === 0) {
        return res.status(404).json({ message: 'Garniture introuvable' });
    }
    res.status(204).end(); // 204 = succès, sans contenu
});

export default router;
