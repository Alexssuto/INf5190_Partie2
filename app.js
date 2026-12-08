// Application Express (sans app.listen).
//  - "/"      : sert la page unique (SPA React compilée dans frontend/dist)
//  - "/api/…" : API REST branchée sur PostgreSQL
//  - "/api/login" et "/api/gestion" : pages HTML d'administration
//
// L'app est exportée séparément de server.js pour pouvoir être importée
// dans les tests (ex. supertest) sans démarrer de serveur :
//     import app from '../app.js';
//     await request(app).get('/api/formats');
import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import { middlewareSession } from './middleware/session.js';
import formatsRouter from './routes/formats.js';
import garnituresRouter from './routes/garnitures.js';
import commandesRouter from './routes/commandes.js';
import authRouter from './routes/auth.js';
import gestionRouter from './routes/gestion.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dossierFrontend = path.join(__dirname, 'frontend', 'dist');
const dossierPublic = path.join(__dirname, 'public');

const app = express();

// En production, l'app tourne derrière le proxy HTTPS de l'hébergeur :
// nécessaire pour que les cookies "secure" de session soient envoyés.
if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
}

// Parseurs du corps des requêtes :
//  - JSON pour les appels fetch() du frontend
//  - urlencoded pour les formulaires HTML classiques (/api/login, /api/gestion)
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// CSS des pages /api/login et /api/gestion. Servi sous /api pour passer
// aussi par le proxy de Vite en développement (qui ne redirige que /api).
app.use('/api/static', express.static(dossierPublic));

// Sessions : uniquement sur /api (inutile pour les fichiers de la SPA)
app.use('/api', middlewareSession);

// ---------------------------------------------------------------------
// API REST
// ---------------------------------------------------------------------
app.use('/api/formats', formatsRouter);
app.use('/api/garnitures', garnituresRouter);
app.use('/api/commandes', commandesRouter);

// ---------------------------------------------------------------------
// Sections 4 et 5 – Authentification et administration
// ---------------------------------------------------------------------
app.use('/api', authRouter);              // /api/login, /api/logout
app.use('/api/gestion', gestionRouter);   // protégé par exigerConnexion

// Toute autre route /api inconnue -> 404 en JSON
app.use('/api', (req, res) => {
    res.status(404).json({ message: 'Route introuvable' });
});

// ---------------------------------------------------------------------
// Section 2.2 – Point d'entrée "/" : la SPA
// ---------------------------------------------------------------------
app.use(express.static(dossierFrontend));

app.get('/', (req, res) => {
    const indexHtml = path.join(dossierFrontend, 'index.html');
    if (!fs.existsSync(indexHtml)) {
        return res
            .status(503)
            .send('Frontend non compilé : exécutez "npm run build" à la racine du projet.');
    }
    res.sendFile(indexHtml);
});

// ---------------------------------------------------------------------
// Gestion centralisée des erreurs.
// Express 5 transmet automatiquement ici les erreurs levées dans les
// routes async (pas besoin de try/catch partout).
// ---------------------------------------------------------------------
app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ message: 'Erreur interne du serveur' });
});

export default app;
