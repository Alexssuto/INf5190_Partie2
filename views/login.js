// Page de connexion (section 4) : GET et POST /api/login
import { page, alerte, echapperHtml } from './gabarit.js';

export function pageLogin({ erreur = '', nomUtilisateur = '' } = {}) {
    return page({
        titre: 'Connexion',
        contenu: `
        <h1>Connexion administrateur</h1>
        ${alerte('erreur', erreur)}
        <form method="post" action="/api/login" class="formulaire">
            <label for="nom_utilisateur">Nom d'utilisateur</label>
            <input type="text" id="nom_utilisateur" name="nom_utilisateur"
                   value="${echapperHtml(nomUtilisateur)}"
                   autocomplete="username" maxlength="50" required autofocus>

            <label for="mot_de_passe">Mot de passe</label>
            <input type="password" id="mot_de_passe" name="mot_de_passe"
                   autocomplete="current-password" required>

            <button type="submit">Se connecter</button>
        </form>
        <p class="lien-retour"><a href="/">← Retour à la pizzeria</a></p>`,
    });
}
