function Commandes({ commandes, supprimerCommande }) {
  return (
    <section className="commandes">
      <h2>Commandes</h2>

      {commandes.map((commande) => (
        <div key={commande.id}>
          {commande.date} - "{commande.format}" Pizza - {commande.viande}
          {commande.legumes.length > 0 &&
            ` - ${commande.legumes.join(" - ")}`}

          <button onClick={() => supprimerCommande(commande.id)}>
            Supprimer
          </button>
        </div>
      ))}
    </section>
  );
}

export default Commandes;