// Crée les tables et insère les données initiales en exécutant db/schema.sql.
// Utilisation : npm run db:init
// (Pratique quand psql n'est pas installé : seul Node.js est nécessaire.)
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from './pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

try {
    const sql = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
    await pool.query(sql);
    console.log('Base de données initialisée avec succès.');
} catch (err) {
    console.error("Échec de l'initialisation :", err.message);
    process.exitCode = 1;
} finally {
    await pool.end();
}
