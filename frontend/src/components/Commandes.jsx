function Commandes({ commandes }) {
  return (
    <section className="commandes">
      <h2>Commandes</h2>

      {commandes.map((commande) => (
        <div key={commande.id}>
          {new Date(commande.date).toLocaleString("fr-CA")} - "{commande.format}" Pizza
          {commande.viande && ` - ${commande.viande}`}
          {commande.legumes.length > 0 &&
            ` - ${commande.legumes.join(" - ")}`}
          {` - ${commande.total.toFixed(2)}$`}
        </div>
      ))}
    </section>
  );
}

export default Commandes;
