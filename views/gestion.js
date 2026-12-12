// Page d'administration (section 5) : GET et POST /api/gestion
// Formulaire d'ajout d'une garniture légume + liste des légumes existants.
import { page, alerte, echapperHtml } from './gabarit.js';

const formaterPrix = (prix) => `${Number(prix).toFixed(2)} $`;

function tableauLegumes(legumes) {
    if (legumes.length === 0) {
        return '<p>Aucun légume pour le moment.</p>';
    }
    const lignes = legumes
        .map((l) => `
                <tr>
                    <td>${echapperHtml(l.nom)}</td>
                    <td class="prix">${formaterPrix(l.prix)}</td>
                </tr>`)
        .join('');
    return `
        <table>
            <caption>Légumes offerts (${legumes.length})</caption>
            <thead>
                <tr><th scope="col">Nom</th><th scope="col" class="prix">Prix</th></tr>
            </thead>
            <tbody>${lignes}
            </tbody>
        </table>`;
}

export function pageGestion({
    nomUtilisateur,
    legumes = [],
    erreur = '',
    succes = '',
    valeurs = {},
    prixParDefaut = 1,
}) {
    const nom = valeurs.nom ?? '';
    const prix = valeurs.prix ?? prixParDefaut.toFixed(2);

    return page({
        titre: 'Gestion',
        contenu: `
        <header class="entete">
            <h1>Gestion des garnitures</h1>
            <form method="post" action="/api/logout">
                <span>Connecté : <strong>${echapperHtml(nomUtilisateur)}</strong></span>
                <button type="submit" class="secondaire">Se déconnecter</button>
            </form>
        </header>

        <section aria-labelledby="titre-ajout">
            <h2 id="titre-ajout">Ajouter une garniture légume</h2>
            ${alerte('erreur', erreur)}
            ${alerte('succes', succes)}
            <form method="post" action="/api/gestion" class="formulaire">
                <label for="nom">Nom du légume</label>
                <input type="text" id="nom" name="nom" value="${echapperHtml(nom)}"
                       maxlength="50" required>

                <label for="prix">Prix ($)</label>
                <input type="number" id="prix" name="prix" value="${echapperHtml(prix)}"
                       min="0" max="9999.99" step="0.01" required>

                <button type="submit">Ajouter le légume</button>
            </form>
        </section>

        <section aria-label="Liste des légumes">
            ${tableauLegumes(legumes)}
        </section>

        <p class="lien-retour"><a href="/">← Retour à la pizzeria</a></p>`,
    });
}
