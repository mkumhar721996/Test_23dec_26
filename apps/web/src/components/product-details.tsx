interface ProductDetailsProps {
  description: string;
  specifications: { name: string; value: string }[];
}

export function ProductDetails({ description, specifications }: ProductDetailsProps) {
  return (
    <>
      <section className="stack" aria-labelledby="description-heading">
        <h2 id="description-heading">Description</h2>
        <p>{description}</p>
      </section>
      <section className="stack" aria-labelledby="specifications-heading">
        <h2 id="specifications-heading">Specifications</h2>
        <table className="specs">
          <tbody>
            {specifications.map((spec) => (
              <tr key={spec.name}>
                <th scope="row">{spec.name}</th>
                <td>{spec.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
