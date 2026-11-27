import { useState } from "react";
import Entete from "./components/Entete";
import ListePrix from "./components/ListePrix";
import Pizza from "./components/Pizza";
import Commandes from "./components/Commandes";

function App() {
  const [commandes, setCommandes] = useState([]);

  const ajouterCommande = (nouvelleCommande) => {
    setCommandes([nouvelleCommande, ...commandes]);
  };
  const supprimerCommande = (id) => {
  setCommandes(
    commandes.filter((commande) => commande.id !== id)
  );
};

  return (
  <div className="app">
    <Entete />

    <div className="contenu">
      <ListePrix />

      <div className="droite">
        <Pizza ajouterCommande={ajouterCommande} />

        <Commandes
          commandes={commandes}
          supprimerCommande={supprimerCommande}
        />
      </div>
    </div>
  </div>
);
}

export default App;