import { useState } from "react";

function Pizza({ ajouterCommande }) {
  const [viande, setViande] = useState("");
  const [legumes, setLegumes] = useState([]);
  const [format, setFormat] = useState("");

  const changerLegume = (legume) => {
    if (legumes.includes(legume)) {
      setLegumes(legumes.filter((item) => item !== legume));
    } else {
      setLegumes([...legumes, legume]);
    }
  };

  const commander = () => {
  const nouvelleCommande = {
    id: Date.now(),
    date: new Date().toLocaleString("fr-CA"),
    viande: viande,
    legumes: legumes,
    format: format,
  };

  ajouterCommande(nouvelleCommande);
};

  return (
    <section className="pizza">
      <h2>Garniture</h2>

      <div className="garnitures">
        <div>
          <label>
            <input
              type="radio"
              name="viande"
              value="Pepperoni"
              checked={viande === "Pepperoni"}
              onChange={(e) => setViande(e.target.value)}
            />
            Pepperoni
          </label>

          <label>
            <input
              type="radio"
              name="viande"
              value="Poulet"
              checked={viande === "Poulet"}
              onChange={(e) => setViande(e.target.value)}
            />
            Poulet
          </label>

          <label>
            <input
              type="radio"
              name="viande"
              value="Viande"
              checked={viande === "Viande"}
              onChange={(e) => setViande(e.target.value)}
            />
            Viande
          </label>

          <label>
            <input
              type="radio"
              name="viande"
              value="Crevette"
              checked={viande === "Crevette"}
              onChange={(e) => setViande(e.target.value)}
            />
            Crevette
          </label>
        </div>

        <div>
          <label>
            <input
              type="checkbox"
              checked={legumes.includes("Oignon")}
              onChange={() => changerLegume("Oignon")}
            />
            Oignon
          </label>

          <label>
            <input
              type="checkbox"
              checked={legumes.includes("Poivron")}
              onChange={() => changerLegume("Poivron")}
            />
            Poivron
          </label>

          <label>
            <input
              type="checkbox"
              checked={legumes.includes("Olives")}
              onChange={() => changerLegume("Olives")}
            />
            Olives
          </label>

          <label>
            <input
              type="checkbox"
              checked={legumes.includes("Champignon")}
              onChange={() => changerLegume("Champignon")}
            />
            Champignon
          </label>
        </div>
      </div>

      <h2>Format</h2>

      <div className="formats">
        <label>
          <input
            type="radio"
            name="format"
            value="Petite"
            checked={format === "Petite"}
            onChange={(e) => setFormat(e.target.value)}
          />
          Petite
        </label>

        <label>
          <input
            type="radio"
            name="format"
            value="Moyenne"
            checked={format === "Moyenne"}
            onChange={(e) => setFormat(e.target.value)}
          />
          Moyenne
        </label>

        <label>
          <input
            type="radio"
            name="format"
            value="Grande"
            checked={format === "Grande"}
            onChange={(e) => setFormat(e.target.value)}
          />
          Grande
        </label>
      </div>

      <button onClick={commander}>Commander</button>
    </section>
  );
}

export default Pizza;