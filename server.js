// Point d'entrée : démarre le serveur HTTP.
// Toute la configuration Express est dans app.js.
import app from './app.js';

const port = process.env.PORT || 3000;

app.listen(port, () => {
    console.log(`Serveur démarré sur http://localhost:${port}`);
});
