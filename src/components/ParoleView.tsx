import type { Parole } from "../tyoes";

interface ListaParoleProps {
  parole: Parole[];
  titolo: string;
}

export default function ListaParole({ parole, titolo }: ListaParoleProps) {
  return (
    <div
      style={{ border: "1px solid #ccc", padding: "15px", borderRadius: "8px" }}
    >
      <h2>{titolo}</h2>
      <p>Ci sono attualmente {parole.length} parole.</p>

      <ul>
        {parole.map((parole) => (
          <li key={parole.id}>
            {parole.italian} - ({parole.english})
          </li>
        ))}
      </ul>
    </div>
  );
}
