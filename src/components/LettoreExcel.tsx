import { useState } from "react";
import type { ChangeEvent } from "react";
import * as XLSX from "xlsx";

// Ogni riga del foglio Excel diventa un oggetto con le intestazioni come chiavi
type RigaExcel = Record<string, string | number | boolean | null>;

function LettoreExcel() {
  const [righe, setRighe] = useState<RigaExcel[]>([]);
  const [colonne, setColonne] = useState<string[]>([]);
  const [nomeFile, setNomeFile] = useState<string>("");
  const [errore, setErrore] = useState<string>("");

  const gestisciFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; //Metadato che deve essere ancora letto
    if (!file) return;

    setErrore("");
    setNomeFile(file.name); // Il metadato

    const reader = new FileReader();
    console.log(reader);

    reader.onload = (evento) => {
      try {
        const dati = evento.target?.result;
        const workbook = XLSX.read(dati, { type: "array" });

        // Prende il primo foglio del file
        const primoFoglio = workbook.SheetNames[0];
        const foglio = workbook.Sheets[primoFoglio];

        // Converte il foglio in un array di oggetti (una riga = un oggetto)
        const json = XLSX.utils.sheet_to_json<RigaExcel>(foglio);
        console.log(json);
        setRighe(json);
        setColonne(json.length > 0 ? Object.keys(json[0]) : []);
      } catch {
        setErrore(
          "Impossibile leggere il file. Assicurati che sia un .xlsx valido.",
        );
        setRighe([]);
        setColonne([]);
      }
    };

    reader.readAsArrayBuffer(file);
  };

  return (
    <div style={{ padding: "20px" }}>
      <label htmlFor="input-excel">Carica un file .xlsx: </label>
      <input
        id="input-excel"
        type="file"
        accept=".xlsx,.xls"
        onChange={gestisciFile}
      />

      {nomeFile && (
        <p>
          File caricato: <strong>{nomeFile}</strong>
        </p>
      )}
      {errore && <p style={{ color: "red" }}>{errore}</p>}

      {righe.length > 0 && (
        <table
          border={1}
          cellPadding={6}
          style={{ marginTop: "10px", borderCollapse: "collapse" }}
        >
          <thead>
            <tr>
              {colonne.map((col) => (
                <th key={col}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {righe.map((riga, i) => (
              <tr key={i}>
                {colonne.map((col) => (
                  <td key={col}>{String(riga[col] ?? "")}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default LettoreExcel;
