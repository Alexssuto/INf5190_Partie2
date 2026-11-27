// Connexion partagée à PostgreSQL.
// Un "pool" garde quelques connexions ouvertes et les réutilise :
// plus rapide que d'ouvrir une connexion à chaque requête HTTP.
import 'dotenv/config'; // charge les variables du fichier .env dans process.env
import pg from 'pg';

const { Pool } = pg;

const pool = new Pool({
    // Ex. : postgresql://postgres:motdepasse@localhost:5432/pizzeria
    connectionString: process.env.DATABASE_URL,
    // Certains hébergeurs (Render, Neon…) exigent une connexion SSL.
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

export default pool;
