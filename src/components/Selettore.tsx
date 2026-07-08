import { useState, useEffect } from "react";
import type { ChangeEvent } from "react";

// Interface for the data the API returns
interface Utente {
  id: number;
  name: string;
  username: string;
  email: string;
}

function SelectConApiTsx() {
  const [utenti, setUtenti] = useState<Utente[]>([]);
  const [utenteScelto, setUtenteScelto] = useState<string>("");
  const [caricamento, setCaricamento] = useState<boolean>(true);

  useEffect(() => {
    fetch("https://jsonplaceholder.typicode.com/users")
      .then((risposta) => {
        if (!risposta.ok) {
          throw new Error(`Errore HTTP: ${risposta.status}`);
        }
        return risposta.json();
      })
      .then((dati: Utente[]) => {
        console.log("Dati ricevuti:", dati);
        setUtenti(Array.isArray(dati) ? dati : []);
        setCaricamento(false);
      })
      .catch((errore) => {
        console.error("Errore nel caricamento dei dati:", errore);
        setCaricamento(false);
      });
  }, []);

  const gestisciCambio = (e: ChangeEvent<HTMLSelectElement>) => {
    setUtenteScelto(e.target.value);
  };

  if (caricamento) {
    return <p>Caricamento utenti in corso...</p>;
  }

  return (
    <div style={{ padding: "20px" }}>
      <label htmlFor="select-utenti">Scegli un utente: </label>

      <select id="select-utenti" value={utenteScelto} onChange={gestisciCambio}>
        <option value="">-- Seleziona un nome --</option>
        {utenti.map((utente) => (
          <option key={utente.id} value={utente.name}>
            {utente.name}
          </option>
        ))}
      </select>

      {utenteScelto && (
        <p>
          Hai selezionato l'utente: <strong>{utenteScelto}</strong>
        </p>
      )}
    </div>
  );
}

export default SelectConApiTsx;
