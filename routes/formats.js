// API des formats de pizza (lecture seule).
import { Router } from 'express';
import pool from '../db/pool.js';

const router = Router();

// GET /api/formats -> liste des formats
router.get('/', async (req, res) => {
    // NUMERIC est renvoyé en texte par "pg" : ::float le convertit en nombre JSON
    const { rows } = await pool.query(
        'SELECT id, nom, prix::float AS prix FROM formats ORDER BY prix'
    );
    res.json(rows);
});

export default router;
