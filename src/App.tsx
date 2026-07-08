import "./App.css";
import { useState, useEffect } from "react";
import Sidebar from "./components/SidebarSemplice";
import type { Parole } from "./tyoes";
import { supabase } from "./lib/supabase";
import VocabTrainer from "./components/VocabTrainer";

function App() {
  const [data, setData] = useState<Parole[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDati() {
      const { data: ParoleDalDB } = await supabase
        .from("vocabulary_entries")
        .select("id, lesson_id, user_id, italian, english, notes, created_at, updated_at")
        .order("created_at", { ascending: true });

      if (ParoleDalDB) setData(ParoleDalDB);
      setLoading(false);
    }
    fetchDati();
  }, []);
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="app-main">
        {loading ? (
          <p className="loading-message">Caricamento dati...</p>
        ) : (
          <VocabTrainer parole={data} />
        )}
      </div>
    </div>
  );
}

export default App;
