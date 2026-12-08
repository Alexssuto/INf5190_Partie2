// API des garnitures (viandes et légumes).
//
//   GET    /api/garnitures/viandes       liste des viandes
//   POST   /api/garnitures/viandes       ajouter une viande   (admin)
//   DELETE /api/garnitures/viandes/:id   supprimer une viande (admin)
//   … et la même chose avec /legumes
//
// Les deux catégories partagent le même code : le paramètre ":categorie"
// de l'URL est traduit en valeur de la colonne "type" de la table.
// Les requêtes SQL et la validation sont dans models/garnitures.js.
import { Router } from 'express';
import { exigerAdmin } from '../middleware/auth.js';
import {
    CATEGORIES,
    validerGarniture,
    listerGarnitures,
    ajouterGarniture,
    supprimerGarniture,
    GarnitureExisteDejaError,
} from '../models/garnitures.js';

const router = Router();

// Vérifie la catégorie une seule fois pour toutes les routes ci-dessous.
// Si elle est valide, on la range dans req.categorie.
router.param('categorie', (req, res, next, valeur) => {
    const categorie = Object.hasOwn(CATEGORIES, valeur) ? CATEGORIES[valeur] : null;
    if (!categorie) {
        return res.status(404).json({ message: 'Catégorie inconnue (viandes ou legumes)' });
    }
    req.categorie = categorie;
    next();
});

// GET /api/garnitures/:categorie
router.get('/:categorie', async (req, res) => {
    res.json(await listerGarnitures(req.categorie.type));
});

// POST /api/garnitures/:categorie   corps JSON : { "nom": "Bacon", "prix": 3 }
router.post('/:categorie', exigerAdmin, async (req, res) => {
    const donnees = validerGarniture(req.body ?? {}, req.categorie.prixParDefaut);
    if (donnees.erreur) {
        return res.status(400).json({ message: donnees.erreur });
    }

    try {
        const garniture = await ajouterGarniture({ ...donnees, type: req.categorie.type });
        res.status(201).json(garniture);
    } catch (err) {
        if (err instanceof GarnitureExisteDejaError) {
            return res.status(409).json({ message: err.message });
        }
        throw err;
    }
});

// DELETE /api/garnitures/:categorie/:id
router.delete('/:categorie/:id', exigerAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Identifiant invalide' });
    }

    if (!(await supprimerGarniture(id, req.categorie.type))) {
        return res.status(404).json({ message: 'Garniture introuvable' });
    }
    res.status(204).end(); // 204 = succès, sans contenu
});

export default router;
