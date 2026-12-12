// Section 4 – Authentification
//
//   GET  /api/login    page avec le formulaire de connexion
//   POST /api/login    vérifie les identifiants (formulaire HTML ou JSON)
//                        - invalides -> on réaffiche la page avec un message d'erreur
//                        - valides   -> redirection vers /api/gestion
//   POST /api/logout   termine la session et revient à /api/login
import { Router } from 'express';
import { verifierIdentifiants } from '../models/administrateurs.js';
import { estConnecte } from '../middleware/auth.js';
import { pageLogin } from '../views/login.js';

const router = Router();

// GET /api/login
router.get('/login', (req, res) => {
    // Déjà connecté : inutile de redemander les identifiants
    if (estConnecte(req)) return res.redirect(303, '/api/gestion');
    res.send(pageLogin());
});

// POST /api/login   champs : nom_utilisateur, mot_de_passe
router.post('/login', async (req, res) => {
    const nomUtilisateur = typeof req.body?.nom_utilisateur === 'string'
        ? req.body.nom_utilisateur.trim() : '';
    const motDePasse = typeof req.body?.mot_de_passe === 'string'
        ? req.body.mot_de_passe : '';

    if (!nomUtilisateur || !motDePasse) {
        return res.status(400).send(pageLogin({
            erreur: "Veuillez entrer un nom d'utilisateur et un mot de passe.",
            nomUtilisateur,
        }));
    }

    const admin = await verifierIdentifiants(nomUtilisateur, motDePasse);
    if (!admin) {
        // Même message dans les deux cas : on ne révèle pas lequel est faux
        return res.status(401).send(pageLogin({
            erreur: "Nom d'utilisateur ou mot de passe incorrect.",
            nomUtilisateur,
        }));
    }

    // Nouvel identifiant de session après la connexion
    // (protège contre la fixation de session).
    await new Promise((resolve, reject) =>
        req.session.regenerate((err) => (err ? reject(err) : resolve())));
    req.session.admin = admin;
    await new Promise((resolve, reject) =>
        req.session.save((err) => (err ? reject(err) : resolve())));

    // 303 : le navigateur suit la redirection avec un GET
    res.redirect(303, '/api/gestion');
});

// POST /api/logout
router.post('/logout', async (req, res) => {
    await new Promise((resolve, reject) =>
        req.session.destroy((err) => (err ? reject(err) : resolve())));
    res.clearCookie('pizzeria.sid');
    res.redirect(303, '/api/login');
});

export default router;
