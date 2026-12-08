// Section 5 – Administration : ajout de garnitures légumes
//
//   GET  /api/gestion   page avec le formulaire d'ajout d'un légume
//   POST /api/gestion   ajoute le légume (champs : nom, prix)
//
// Toutes les requêtes passent par exigerConnexion : un utilisateur non
// connecté est redirigé vers /api/login (GET comme POST).
//
// Après un ajout réussi, on applique le patron POST/Redirect/GET :
// le message de succès est rangé dans la session, puis on redirige vers
// GET /api/gestion. Rafraîchir la page ne renvoie donc pas le formulaire.
import { Router } from 'express';
import { exigerConnexion } from '../middleware/auth.js';
import {
    CATEGORIES,
    validerGarniture,
    listerGarnitures,
    ajouterGarniture,
    GarnitureExisteDejaError,
} from '../models/garnitures.js';
import { pageGestion } from '../views/gestion.js';

const router = Router();
const { type, prixParDefaut } = CATEGORIES.legumes;

router.use(exigerConnexion);

// Affiche la page avec les légumes à jour
async function afficherPage(req, res, { statut = 200, ...options } = {}) {
    const legumes = await listerGarnitures(type);
    res.status(statut).send(pageGestion({
        nomUtilisateur: req.session.admin.nomUtilisateur,
        legumes,
        prixParDefaut,
        ...options,
    }));
}

// Le champ "prix" d'un formulaire HTML arrive en texte : "1.50", "1,50" ou "".
function lirePrix(valeur) {
    if (typeof valeur !== 'string' || valeur.trim() === '') return undefined; // -> prix par défaut
    return Number(valeur.trim().replace(',', '.')); // NaN si invalide -> refusé par la validation
}

// GET /api/gestion
router.get('/', async (req, res) => {
    const succes = req.session.messageSucces;
    delete req.session.messageSucces; // message affiché une seule fois
    await afficherPage(req, res, { succes });
});

// POST /api/gestion
router.post('/', async (req, res) => {
    const valeurs = { nom: req.body?.nom, prix: req.body?.prix };
    const donnees = validerGarniture({ nom: valeurs.nom, prix: lirePrix(valeurs.prix) }, prixParDefaut);

    if (donnees.erreur) {
        return afficherPage(req, res, { statut: 400, erreur: donnees.erreur, valeurs });
    }

    try {
        const legume = await ajouterGarniture({ ...donnees, type });
        req.session.messageSucces = `Le légume « ${legume.nom} » a été ajouté.`;
        res.redirect(303, '/api/gestion');
    } catch (err) {
        if (err instanceof GarnitureExisteDejaError) {
            return afficherPage(req, res, { statut: 409, erreur: err.message, valeurs });
        }
        throw err;
    }
});

export default router;
