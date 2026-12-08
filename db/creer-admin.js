// Crée un compte administrateur (ou change son mot de passe s'il existe).
// Le mot de passe est haché avec bcrypt avant d'être enregistré.
//
// Utilisation :
//     npm run admin:create -- <nom_utilisateur> <mot_de_passe>
// ou, sans arguments, avec les variables ADMIN_USER et ADMIN_PASSWORD
// (pratique sur un hébergeur) :
//     ADMIN_USER=admin ADMIN_PASSWORD=... npm run admin:create
import pool from './pool.js';
import { creerOuMettreAJourAdmin } from '../models/administrateurs.js';

const LONGUEUR_MIN = 8;

const [argNom, argMotDePasse] = process.argv.slice(2);
const nomUtilisateur = (argNom ?? process.env.ADMIN_USER ?? '').trim();
const motDePasse = argMotDePasse ?? process.env.ADMIN_PASSWORD ?? '';

try {
    if (!nomUtilisateur || nomUtilisateur.length > 50) {
        throw new Error("Nom d'utilisateur requis (50 caractères max).\n"
            + 'Utilisation : npm run admin:create -- <nom_utilisateur> <mot_de_passe>');
    }
    if (motDePasse.length < LONGUEUR_MIN) {
        throw new Error(`Le mot de passe doit contenir au moins ${LONGUEUR_MIN} caractères.`);
    }

    const admin = await creerOuMettreAJourAdmin(nomUtilisateur, motDePasse);
    console.log(admin.mis_a_jour
        ? `Mot de passe de l'administrateur "${admin.nom_utilisateur}" mis à jour.`
        : `Administrateur "${admin.nom_utilisateur}" créé (id ${admin.id}).`);
} catch (err) {
    console.error('Échec :', err.message);
    process.exitCode = 1;
} finally {
    await pool.end();
}
