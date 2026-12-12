// Accès aux comptes administrateurs (table "administrateurs").
// Les mots de passe sont hachés avec bcrypt : on ne stocke ni ne
// compare jamais un mot de passe en clair.
import bcrypt from 'bcryptjs';
import pool from '../db/pool.js';

// Coût de bcrypt (2^10 itérations) : bon compromis sécurité / vitesse.
const COUT_BCRYPT = 10;

// Hachage factice utilisé quand le nom d'utilisateur n'existe pas :
// on fait quand même une comparaison bcrypt pour que le temps de réponse
// ne révèle pas si le nom d'utilisateur existe.
let hashFactice;
function obtenirHashFactice() {
    hashFactice ??= bcrypt.hashSync('mot-de-passe-factice', COUT_BCRYPT);
    return hashFactice;
}

// Vérifie un couple nom d'utilisateur / mot de passe.
// Renvoie { id, nomUtilisateur } si valide, sinon null.
export async function verifierIdentifiants(nomUtilisateur, motDePasse) {
    const { rows } = await pool.query(
        'SELECT id, nom_utilisateur, mot_de_passe_hash FROM administrateurs WHERE nom_utilisateur = $1',
        [nomUtilisateur]
    );
    const admin = rows[0];
    const valide = await bcrypt.compare(motDePasse, admin?.mot_de_passe_hash ?? obtenirHashFactice());

    if (!admin || !valide) return null;
    return { id: admin.id, nomUtilisateur: admin.nom_utilisateur };
}

// Crée un administrateur, ou change son mot de passe s'il existe déjà.
// Utilisé par le script db/creer-admin.js (et pratique pour les tests).
export async function creerOuMettreAJourAdmin(nomUtilisateur, motDePasse) {
    const hash = await bcrypt.hash(motDePasse, COUT_BCRYPT);
    const { rows } = await pool.query(
        `INSERT INTO administrateurs (nom_utilisateur, mot_de_passe_hash)
         VALUES ($1, $2)
         ON CONFLICT (nom_utilisateur) DO UPDATE SET mot_de_passe_hash = EXCLUDED.mot_de_passe_hash
         RETURNING id, nom_utilisateur, (xmax <> 0) AS mis_a_jour`,
        [nomUtilisateur, hash]
    );
    return rows[0];
}
