import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';

import app from '../app.js';
import pool from '../db/pool.js';
import { creerOuMettreAJourAdmin } from '../models/administrateurs.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const ADMIN_USER = 'admin_test';
const ADMIN_PASS = 'MotDePasseTest123!';

before(async () => {
    const schemaSql = await fs.readFile(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
    await pool.query(schemaSql);
    await creerOuMettreAJourAdmin(ADMIN_USER, ADMIN_PASS);
});

after(async () => {
    await pool.end();
});

describe('6.1 – APIs REST (Formats, Garnitures, Commandes)', () => {
    it('GET /api/formats retourne les formats initiaux', async () => {
        const res = await request(app).get('/api/formats').expect(200);
        assert.ok(Array.isArray(res.body));
        assert.equal(res.body.length, 3);
        assert.deepEqual(
            res.body.map((f) => f.nom),
            ['Petite', 'Moyenne', 'Grande']
        );
    });

    it('GET /api/garnitures/viandes et /legumes retournent les listes initiales', async () => {
        const resViandes = await request(app).get('/api/garnitures/viandes').expect(200);
        assert.equal(resViandes.body.length, 4);
        assert.equal(resViandes.body[0].nom, 'Pepperoni');

        const resLegumes = await request(app).get('/api/garnitures/legumes').expect(200);
        assert.equal(resLegumes.body.length, 4);
        assert.equal(resLegumes.body[0].nom, 'Oignon');
    });

    it('POST et DELETE /api/garnitures (viandes et legumes) fonctionnent avec une session admin', async () => {
        const agent = request.agent(app);
        await agent
            .post('/api/login')
            .type('form')
            .send({ nom_utilisateur: ADMIN_USER, mot_de_passe: ADMIN_PASS })
            .expect(303);

        const ajoutViande = await agent
            .post('/api/garnitures/viandes')
            .send({ nom: 'Bacon', prix: 3.5 })
            .expect(201);
        assert.equal(ajoutViande.body.nom, 'Bacon');
        assert.equal(ajoutViande.body.prix, 3.5);

        await agent
            .delete(`/api/garnitures/viandes/${ajoutViande.body.id}`)
            .expect(204);

        const ajoutLegume = await agent
            .post('/api/garnitures/legumes')
            .send({ nom: 'Épinards', prix: 1.25 })
            .expect(201);
        assert.equal(ajoutLegume.body.nom, 'Épinards');

        await agent
            .delete(`/api/garnitures/legumes/${ajoutLegume.body.id}`)
            .expect(204);
    });

    it('POST /api/commandes crée une commande avec total calculé côté serveur et GET /api/commandes la retourne', async () => {
        const resPost = await request(app)
            .post('/api/commandes')
            .send({ formatId: 2, viandeId: 1, legumeIds: [5, 7] })
            .expect(201);

        assert.equal(resPost.body.format, 'Moyenne');
        assert.equal(resPost.body.viande, 'Pepperoni');
        assert.deepEqual(resPost.body.legumes, ['Oignon', 'Olives']);
        assert.equal(resPost.body.total, 17);

        const resGet = await request(app).get('/api/commandes').expect(200);
        assert.ok(resGet.body.some((c) => c.id === resPost.body.id));
    });
});

describe('6.2 – Authentification et autorisation', () => {
    it('Connexion avec des informations valides redirige vers /api/gestion', async () => {
        const agent = request.agent(app);
        await agent
            .post('/api/login')
            .type('form')
            .send({ nom_utilisateur: ADMIN_USER, mot_de_passe: ADMIN_PASS })
            .expect(303)
            .expect('Location', '/api/gestion');

        const resGestion = await agent.get('/api/gestion').expect(200);
        assert.match(resGestion.text, /Gestion des garnitures/);
    });

    it('Connexion avec un nom d’utilisateur ou mot de passe incorrect renvoie 401 avec message d’erreur', async () => {
        const resMauvaisPass = await request(app)
            .post('/api/login')
            .type('form')
            .send({ nom_utilisateur: ADMIN_USER, mot_de_passe: 'MauvaisMotDePasse' })
            .expect(401);
        assert.match(resMauvaisPass.text, /incorrect/i);

        const resMauvaisUser = await request(app)
            .post('/api/login')
            .type('form')
            .send({ nom_utilisateur: 'inconnu', mot_de_passe: ADMIN_PASS })
            .expect(401);
        assert.match(resMauvaisUser.text, /incorrect/i);
    });

    it('Accès à /api/gestion sans authentification (GET et POST) redirige vers /api/login', async () => {
        await request(app)
            .get('/api/gestion')
            .expect(303)
            .expect('Location', '/api/login');

        await request(app)
            .post('/api/gestion')
            .type('form')
            .send({ nom: 'Ananas', prix: '1.50' })
            .expect(303)
            .expect('Location', '/api/login');
    });

    it('Tentative d’ajout ou suppression d’une garniture sans authentification renvoie 401', async () => {
        await request(app)
            .post('/api/garnitures/viandes')
            .send({ nom: 'Saucisse', prix: 3 })
            .expect(401);

        await request(app)
            .delete('/api/garnitures/viandes/1')
            .expect(401);

        await request(app)
            .post('/api/garnitures/legumes')
            .send({ nom: 'Tomate', prix: 1 })
            .expect(401);

        await request(app)
            .delete('/api/garnitures/legumes/5')
            .expect(401);
    });
});

describe('6.3 – Persistance PostgreSQL et cohérence des données', () => {
    it('Un légume ajouté via POST /api/gestion est enregistré dans PostgreSQL et visible via GET /api/garnitures/legumes', async () => {
        const agent = request.agent(app);
        await agent
            .post('/api/login')
            .type('form')
            .send({ nom_utilisateur: ADMIN_USER, mot_de_passe: ADMIN_PASS })
            .expect(303);

        await agent
            .post('/api/gestion')
            .type('form')
            .send({ nom: 'Brocoli', prix: '1.75' })
            .expect(303)
            .expect('Location', '/api/gestion');

        const dbRes = await pool.query(
            "SELECT nom, type, prix::float AS prix FROM garnitures WHERE nom = 'Brocoli'"
        );
        assert.equal(dbRes.rows.length, 1);
        assert.deepEqual(dbRes.rows[0], { nom: 'Brocoli', type: 'legume', prix: 1.75 });

        const apiRes = await request(app).get('/api/garnitures/legumes').expect(200);
        assert.ok(apiRes.body.some((g) => g.nom === 'Brocoli' && g.prix === 1.75));
    });

    it('Une commande envoyée via POST /api/commandes correspond exactement aux tables commandes et commande_legumes', async () => {
        const res = await request(app)
            .post('/api/commandes')
            .send({ formatId: 3, viandeId: 4, legumeIds: [6, 8] })
            .expect(201);

        const commandeId = res.body.id;

        const dbCommande = await pool.query(
            'SELECT format, viande, total::float AS total FROM commandes WHERE id = $1',
            [commandeId]
        );
        assert.deepEqual(dbCommande.rows[0], {
            format: 'Grande',
            viande: 'Crevette',
            total: 20, // 15 + 3 + 1 + 1
        });

        const dbLegumes = await pool.query(
            'SELECT legume FROM commande_legumes WHERE commande_id = $1 ORDER BY id',
            [commandeId]
        );
        assert.deepEqual(
            dbLegumes.rows.map((r) => r.legume),
            ['Poivron', 'Champignon']
        );
    });
});