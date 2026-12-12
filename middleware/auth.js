// Middlewares d'authentification et d'autorisation.
//
// Après une connexion réussie sur /api/login, la session contient :
//     req.session.admin = { id, nomUtilisateur }
//
// Deux middlewares selon le type de route à protéger :
//   - exigerAdmin     : routes de l'API REST (JSON)  -> 401 en JSON
//   - exigerConnexion : pages HTML (/api/gestion)    -> redirection vers /api/login
//
// Exemple pour protéger une nouvelle route :
//     import { exigerAdmin } from '../middleware/auth.js';
//     router.post('/', exigerAdmin, async (req, res) => { ... });

// Vrai si un administrateur est connecté dans la session courante.
export function estConnecte(req) {
    return Boolean(req.session?.admin);
}

// Pour l'API REST : un client non connecté reçoit 401 en JSON.
// (Dans Postman : faire d'abord POST /api/login, Postman garde le cookie.)
export function exigerAdmin(req, res, next) {
    if (estConnecte(req)) return next();
    res.status(401).json({ message: 'Authentification requise (POST /api/login)' });
}

// Pour les pages HTML : toute requête (GET, POST, …) d'un utilisateur
// non connecté est redirigée vers la page de connexion.
// 303 force le navigateur à suivre la redirection avec un GET,
// même si la requête d'origine était un POST.
export function exigerConnexion(req, res, next) {
    if (estConnecte(req)) return next();
    res.redirect(303, '/api/login');
}
