import { useState, useEffect } from "react";
import useFetch from "./hooks/useFetch";
import Entete from "./components/Entete";
import ListePrix from "./components/ListePrix";
import Pizza from "./components/Pizza";
import Commandes from "./components/Commandes";

function App() {
  // Variables constantes qui recupèrent les formats et les garnitures
  const { data: formats, error: errFormats } = useFetch("/api/formats");
  const { data: viandes, error: errViandes } = useFetch("/api/garnitures/viandes");
  const { data: legumes, error: errLegumes } = useFetch("/api/garnitures/legumes");


  const [commandes, setCommandes] = useState([]);

  // Récupère les commandes des pizzas depuis la base de données avec le fichier commandes.js
  const chargerCommandes = async () => {
    try {
      const response = await fetch("/api/commandes");
      if (!response.ok) {
        throw new Error("Erreur lors du chargement des commandes");
      }
      const result = await response.json();
      setCommandes(result);
    } catch (e) {
      console.error(e.message);
    }
  };

  // Lancement de chargerCommandes();.
  useEffect(() => {
    chargerCommandes();
  }, []);

  // Affiche ce message d'erreur et rien d'autres, si les formats ou garnitures ne se chargent pas.
  const erreur = errFormats || errViandes || errLegumes;
  if (erreur) {
    return (<p>Erreur : impossible de contacter le serveur.</p>);
  }

  return (
    <div className="app">
      <Entete />

      <div className="contenu">
        <ListePrix formats={formats} viandes={viandes} legumes={legumes} />

        <div className="droite">
          <Pizza
            formats={formats}
            viandes={viandes}
            legumes={legumes}
            actualiserCommandes={chargerCommandes}
          />

          <Commandes commandes={commandes} />
        </div>
      </div>
    </div>
  );
}

export default App;