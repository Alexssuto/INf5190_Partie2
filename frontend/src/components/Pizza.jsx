import { useState } from "react";

function Pizza({ formats, viandes, legumes, actualiserCommandes }) {
  // On garde l'ID de chaque choix (c'est ce que le serveur attend)
  const [viandeId, setViandeId] = useState(null);
  const [legumeIds, setLegumeIds] = useState([]);
  const [formatId, setFormatId] = useState(null);
  const [message, setMessage] = useState("");

  const changerLegume = (id) => {
    if (legumeIds.includes(id)) {
      setLegumeIds(legumeIds.filter((item) => item !== id));
    } else {
      setLegumeIds([...legumeIds, id]);
    }
  };

  const commander = async () => {
    if (formatId === null) {
      setMessage("Veuillez choisir un format.");
      return;
    }

    try {
      const response = await fetch("/api/commandes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formatId, viandeId, legumeIds }),
      });

      if (!response.ok) {
        throw new Error("Erreur lors de l'envoi de la commande");
      }

      // La commande est enregistrée : on recharge la liste depuis le serveur
      await actualiserCommandes();

      // On remet le formulaire à zéro
      setViandeId(null);
      setLegumeIds([]);
      setFormatId(null);
      setMessage("");
    } catch (e) {
      setMessage(e.message);
    }
  };

  return (
    <section className="pizza">
      <h2>Garniture</h2>

      <div className="garnitures">
        <div>
          {viandes.map((viande) => (
            <label key={viande.id}>
              <input
                type="radio"
                name="viande"
                checked={viandeId === viande.id}
                onChange={() => setViandeId(viande.id)}
              />
              {viande.nom}
            </label>
          ))}
        </div>

        <div>
          {legumes.map((legume) => (
            <label key={legume.id}>
              <input
                type="checkbox"
                checked={legumeIds.includes(legume.id)}
                onChange={() => changerLegume(legume.id)}
              />
              {legume.nom}
            </label>
          ))}
        </div>
      </div>

      <h2>Format</h2>

      <div className="formats">
        {formats.map((format) => (
          <label key={format.id}>
            <input
              type="radio"
              name="format"
              checked={formatId === format.id}
              onChange={() => setFormatId(format.id)}
            />
            {format.nom}
          </label>
        ))}
      </div>

      <button onClick={commander}>Commander</button>

      {message && <p>{message}</p>}
    </section>
  );
}

export default Pizza;
