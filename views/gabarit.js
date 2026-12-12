// Gabarit HTML commun aux pages rendues par le serveur
// (/api/login et /api/gestion). Ces pages sont des formulaires HTML
// classiques, indépendants de la SPA React.

// Échappe les caractères spéciaux HTML. À utiliser pour TOUTE valeur
// insérée dans une page (saisie de l'utilisateur, données de la BD)
// afin d'éviter les injections de code (XSS).
export function echapperHtml(valeur) {
    return String(valeur ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

// Message d'alerte (erreur ou succès), ou chaîne vide s'il n'y en a pas.
export function alerte(type, message) {
    if (!message) return '';
    const role = type === 'erreur' ? 'alert' : 'status';
    return `<p class="alerte alerte-${type}" role="${role}">${echapperHtml(message)}</p>`;
}

// Page HTML complète. "contenu" est du HTML déjà échappé.
export function page({ titre, contenu }) {
    return `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${echapperHtml(titre)} – Pizzeria</title>
    <link rel="stylesheet" href="/api/static/admin.css">
</head>
<body>
    <main class="carte">
${contenu}
    </main>
</body>
</html>`;
}
