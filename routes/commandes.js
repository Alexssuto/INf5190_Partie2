// API des commandes.
//
//   GET  /api/commandes   liste des commandes (plus récentes d'abord)
//   POST /api/commandes   ajouter une commande
//
// Le client envoie seulement des identifiants ; le serveur va chercher
// les noms et les prix dans la BD et calcule le total lui-même
// (on ne fait jamais confiance à un prix envoyé par le navigateur).
import { Router } from 'express';
import pool from '../db/pool.js';

const router = Router();

// Requête qui renvoie les commandes au format attendu par le frontend :
// { id, date, format, viande, legumes: [...], total }
// json_agg regroupe les légumes de chaque commande dans un tableau.
const SELECT_COMMANDES = `
    SELECT c.id,
           c.date_commande AS date,
           c.format,
           c.viande,
           COALESCE(json_agg(cl.legume ORDER BY cl.id)
                    FILTER (WHERE cl.id IS NOT NULL), '[]') AS legumes,
           c.total::float AS total
    FROM commandes c
    LEFT JOIN commande_legumes cl ON cl.commande_id = c.id
`;

const estIdValide = (v) => Number.isInteger(v) && v > 0;

// GET /api/commandes
router.get('/', async (req, res) => {
    const { rows } = await pool.query(
        `${SELECT_COMMANDES} GROUP BY c.id ORDER BY c.date_commande DESC, c.id DESC`
    );
    res.json(rows);
});

// POST /api/commandes
// corps JSON : { "formatId": 2, "viandeId": 1, "legumeIds": [5, 7] }
//   - formatId  : obligatoire
//   - viandeId  : facultatif (null ou absent = pas de viande)
//   - legumeIds : facultatif (tableau, vide par défaut)
router.post('/', async (req, res) => {
    const { formatId, viandeId = null, legumeIds = [] } = req.body ?? {};

    // --- Validation de la forme des données ---
    if (!estIdValide(formatId)) {
        return res.status(400).json({ message: '"formatId" est requis (entier positif)' });
    }
    if (viandeId !== null && !estIdValide(viandeId)) {
        return res.status(400).json({ message: '"viandeId" doit être un entier positif ou null' });
    }
    if (!Array.isArray(legumeIds) || !legumeIds.every(estIdValide)) {
        return res.status(400).json({ message: '"legumeIds" doit être un tableau d\'entiers positifs' });
    }
    const idsLegumes = [...new Set(legumeIds)]; // retire les doublons

    // --- Transaction : la commande et ses légumes sont enregistrés
    //     ensemble, ou pas du tout s'il y a une erreur. ---
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const format = (await client.query(
            'SELECT nom, prix FROM formats WHERE id = $1', [formatId]
        )).rows[0];
        if (!format) {
            await client.query('ROLLBACK');
            return res.status(400).json({ message: 'Format introuvable' });
        }

        let viande = null;
        if (viandeId !== null) {
            viande = (await client.query(
                "SELECT nom, prix FROM garnitures WHERE id = $1 AND type = 'viande'", [viandeId]
            )).rows[0];
            if (!viande) {
                await client.query('ROLLBACK');
                return res.status(400).json({ message: 'Viande introuvable' });
            }
        }

        const legumes = (await client.query(
            "SELECT nom, prix FROM garnitures WHERE id = ANY($1::int[]) AND type = 'legume' ORDER BY id",
            [idsLegumes]
        )).rows;
        if (legumes.length !== idsLegumes.length) {
            await client.query('ROLLBACK');
            return res.status(400).json({ message: 'Un ou plusieurs légumes sont introuvables' });
        }

        // Total calculé côté serveur à partir des prix de la BD
        const total = [format, viande, ...legumes]
            .filter(Boolean)
            .reduce((somme, item) => somme + Number(item.prix), 0);

        const { id } = (await client.query(
            'INSERT INTO commandes (format, viande, total) VALUES ($1, $2, $3) RETURNING id',
            [format.nom, viande?.nom ?? null, total]
        )).rows[0];

        for (const legume of legumes) {
            await client.query(
                'INSERT INTO commande_legumes (commande_id, legume) VALUES ($1, $2)',
                [id, legume.nom]
            );
        }

        await client.query('COMMIT');

        // On renvoie la commande telle qu'elle est maintenant enregistrée
        const commande = (await pool.query(
            `${SELECT_COMMANDES} WHERE c.id = $1 GROUP BY c.id`, [id]
        )).rows[0];
        res.status(201).json(commande);
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release(); // rend la connexion au pool
    }
});

export default router;
