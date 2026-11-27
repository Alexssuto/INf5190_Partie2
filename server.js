// Point d'entrée du serveur Express.
//  - "/"      : sert la page unique (SPA React compilée dans frontend/dist)
//  - "/api/…" : API REST branchée sur PostgreSQL
import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import formatsRouter from './routes/formats.js';
import garnituresRouter from './routes/garnitures.js';
import commandesRouter from './routes/commandes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dossierFrontend = path.join(__dirname, 'frontend', 'dist');

const app = express();
const port = process.env.PORT || 3000;

// Parseurs du corps des requêtes :
//  - JSON pour les appels fetch() du frontend
//  - urlencoded pour les formulaires HTML classiques (/api/login, /api/gestion)
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ---------------------------------------------------------------------
// API REST
// ---------------------------------------------------------------------
app.use('/api/formats', formatsRouter);
app.use('/api/garnitures', garnituresRouter);
app.use('/api/commandes', commandesRouter);

// (Sections 4 et 5 : brancher ici les routes /api/login et /api/gestion,
//  AVANT le 404 ci-dessous.)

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

app.listen(port, () => {
    console.log(`Serveur démarré sur http://localhost:${port}`);
});
