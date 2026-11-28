// Middleware d'autorisation des routes d'administration.
//
// Il est déjà branché sur les routes POST et DELETE des garnitures.
// Pour l'instant il laisse tout passer : la personne responsable de
// l'authentification (sections 4 et 5) n'a qu'à remplacer le corps
// de cette fonction, par exemple :
//
//     if (req.session?.admin) return next();
//     return res.status(401).json({ message: 'Authentification requise' });
//
export function exigerAdmin(req, res, next) {
    next();
}
