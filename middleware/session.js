// Configuration des sessions (cookie "pizzeria.sid").
//
// Le navigateur ne garde que l'identifiant de session dans un cookie ;
// les données (ex. req.session.admin) restent côté serveur, dans la
// table "session" de PostgreSQL. Avantage : les sessions survivent à un
// redémarrage du serveur, ce qui est nécessaire en production.
// En test (NODE_ENV=test), on garde les sessions en mémoire.
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import pool from '../db/pool.js';

const enProduction = process.env.NODE_ENV === 'production';

function obtenirSecret() {
    if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
    if (enProduction) {
        throw new Error('La variable SESSION_SECRET est obligatoire en production.');
    }
    console.warn('[session] SESSION_SECRET absent : secret de développement utilisé (à définir dans .env).');
    return 'secret-de-developpement-a-changer';
}

function creerStore() {
    if (process.env.NODE_ENV === 'test') return undefined; // MemoryStore par défaut
    const PgStore = connectPgSimple(session);
    return new PgStore({
        pool,
        tableName: 'session',
        createTableIfMissing: true, // crée la table au premier démarrage si besoin
    });
}

export const middlewareSession = session({
    name: 'pizzeria.sid',
    secret: obtenirSecret(),
    store: creerStore(),
    resave: false,
    saveUninitialized: false, // pas de session tant que personne ne se connecte
    cookie: {
        httpOnly: true,          // inaccessible au JavaScript du navigateur
        sameSite: 'lax',         // le cookie n'est pas envoyé par les formulaires d'autres sites (CSRF)
        secure: enProduction,    // HTTPS seulement en production
        maxAge: 2 * 60 * 60 * 1000, // 2 heures
    },
});
