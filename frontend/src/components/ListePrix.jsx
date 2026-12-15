function ListePrix({ formats, viandes, legumes }) {
  return (
    <section className="listePrix">
      <h2>Menu</h2>

      {formats.map((format) => (
        <p key={format.id}>
          {format.nom} pizza ........ {format.prix.toFixed(2)}$
        </p>
      ))}

      {viandes.map((viande) => (
        <p key={viande.id}>
          Garniture {viande.nom} .... {viande.prix.toFixed(2)}$
        </p>
      ))}

      {legumes.map((legume) => (
        <p key={legume.id}>
          Garniture {legume.nom} .... {legume.prix.toFixed(2)}$
        </p>
      ))}
    </section>
  );
}

export default ListePrix;
