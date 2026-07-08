import { useState } from "react";

const VOCI = ["Trainer", "Progressi", "Impostazioni"];

function SidebarSemplice() {
  const [vocesAttiva, setVoceAttiva] = useState("Trainer");

  return (
    <aside
      style={{
        width: "180px",
        height: "100vh",
        background: "#f4f3ec",
        padding: "16px",
        boxSizing: "border-box",
      }}
    >
      <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {VOCI.map((voce) => (
          <li key={voce} style={{ marginBottom: "8px" }}>
            <button
              onClick={() => setVoceAttiva(voce)}
              style={{
                width: "100%",
                textAlign: "left",
                padding: "8px 12px",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                background: voce === vocesAttiva ? "#aa3bff" : "transparent",
                color: voce === vocesAttiva ? "#fff" : "#333",
              }}
            >
              {voce}
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}

export default SidebarSemplice;
