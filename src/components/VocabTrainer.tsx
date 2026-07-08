import { useEffect, useMemo, useState } from "react";
import type { Parole } from "../tyoes";
import { supabase } from "../lib/supabase";

type Direzione = "it2en" | "en2it" | "mixed";
type Valutazione = "known" | "review";

type Progressi = Record<
  string,
  {
    known: number;
    review: number;
    lastResult: Valutazione;
    updatedAt: string;
  }
>;

type RisultatoRound = {
  total: number;
  known: number;
  review: number;
  skipped: number;
};

const STORAGE_KEY = "holi:vocab-progress:v1";

type StudyProgressRow = {
  user_id: string;
  vocabulary_entry_id: string;
  known_count: number;
  review_count: number;
  last_result: Valutazione;
  last_studied_at: string;
};

function mescola<T>(elementi: T[]) {
  const copia = [...elementi];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function leggiProgressi(): Progressi {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Progressi) : {};
  } catch {
    return {};
  }
}

function salvaProgressi(progressi: Progressi) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progressi));
}

function etichettaLezione(parola: Parole) {
  return parola.lesson_id.slice(0, 8);
}

interface VocabTrainerProps {
  parole: Parole[];
}

export default function VocabTrainer({ parole }: VocabTrainerProps) {
  const [direzione, setDirezione] = useState<Direzione>("it2en");
  const [lezione, setLezione] = useState("all");
  const [ordine, setOrdine] = useState<string[]>([]);
  const [indice, setIndice] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [cardDirection, setCardDirection] = useState<Exclude<Direzione, "mixed">>("it2en");
  const [risposteRound, setRisposteRound] = useState<Record<string, Valutazione>>({});
  const [progressi, setProgressi] = useState<Progressi>(() => leggiProgressi());
  const [ultimoRound, setUltimoRound] = useState<RisultatoRound | null>(null);
  const [syncStatus, setSyncStatus] = useState("Progressi locali pronti");

  const lezioni = useMemo(() => {
    const gruppi = new Map<string, number>();
    parole.forEach((parola) => {
      gruppi.set(parola.lesson_id, (gruppi.get(parola.lesson_id) ?? 0) + 1);
    });
    return [...gruppi.entries()];
  }, [parole]);

  const pool = useMemo(() => {
    return lezione === "all"
      ? parole
      : parole.filter((parola) => parola.lesson_id === lezione);
  }, [lezione, parole]);

  const parolaCorrente = pool.find((parola) => parola.id === ordine[indice]);
  const totaleRound = ordine.length;
  const knownRound = Object.values(risposteRound).filter((voto) => voto === "known").length;
  const reviewRound = Object.values(risposteRound).filter((voto) => voto === "review").length;
  const totaleConosciute = Object.values(progressi).filter(
    (progresso) => progresso.lastResult === "known",
  ).length;
  const totaleDaRivedere = Object.values(progressi).filter(
    (progresso) => progresso.lastResult === "review",
  ).length;

  const creaRound = (ids = mescola(pool.map((parola) => parola.id))) => {
    setOrdine(ids);
    setIndice(0);
    setFlipped(false);
    setRisposteRound({});
    setUltimoRound(null);
  };

  useEffect(() => {
    creaRound();
  }, [pool]);

  useEffect(() => {
    salvaProgressi(progressi);
  }, [progressi]);

  useEffect(() => {
    async function caricaProgressiRemoti() {
      if (parole.length === 0) return;

      const { data, error } = await supabase
        .from("study_progress")
        .select("vocabulary_entry_id, known_count, review_count, last_result, last_studied_at")
        .in(
          "vocabulary_entry_id",
          parole.map((parola) => parola.id),
        );

      if (error) {
        console.warn("Progressi Supabase non disponibili:", error.message);
        setSyncStatus("Progressi salvati in locale");
        return;
      }

      const progressiRemoti = (data ?? []).reduce<Progressi>((acc, row) => {
        const progresso = row as StudyProgressRow;
        acc[progresso.vocabulary_entry_id] = {
          known: progresso.known_count,
          review: progresso.review_count,
          lastResult: progresso.last_result,
          updatedAt: progresso.last_studied_at,
        };
        return acc;
      }, {});

      setProgressi((attuali) => ({ ...attuali, ...progressiRemoti }));
      setSyncStatus("Progressi sincronizzati con Supabase");
    }

    void caricaProgressiRemoti();
  }, [parole]);

  useEffect(() => {
    if (!parolaCorrente || flipped) return;
    setCardDirection(direzione === "mixed" ? (Math.random() > 0.5 ? "it2en" : "en2it") : direzione);
  }, [direzione, flipped, parolaCorrente]);

  useEffect(() => {
    const gestisciTastiera = (event: KeyboardEvent) => {
      if (!parolaCorrente && !ultimoRound) return;
      if (event.key === " ") {
        event.preventDefault();
        setFlipped((valore) => !valore);
      }
      if (event.key === "ArrowRight") avanti();
      if (event.key === "ArrowLeft") indietro();
      if (flipped && (event.key === "k" || event.key === "K")) valuta("known");
      if (flipped && (event.key === "j" || event.key === "J")) valuta("review");
    };

    document.addEventListener("keydown", gestisciTastiera);
    return () => document.removeEventListener("keydown", gestisciTastiera);
  });

  const chiudiRound = (risposteFinali = risposteRound) => {
    const known = Object.values(risposteFinali).filter((voto) => voto === "known").length;
    const review = Object.values(risposteFinali).filter((voto) => voto === "review").length;
    setUltimoRound({
      total: totaleRound,
      known,
      review,
      skipped: Math.max(totaleRound - known - review, 0),
    });
  };

  const avanti = () => {
    if (indice >= totaleRound - 1) {
      chiudiRound();
      return;
    }
    setIndice((valore) => valore + 1);
    setFlipped(false);
  };

  const indietro = () => {
    if (indice === 0) return;
    setIndice((valore) => valore - 1);
    setFlipped(false);
  };

  const salvaProgressiRemoti = async (parola: Parole, progresso: Progressi[string]) => {
    const { error } = await supabase.from("study_progress").upsert(
      {
        user_id: parola.user_id,
        vocabulary_entry_id: parola.id,
        known_count: progresso.known,
        review_count: progresso.review,
        last_result: progresso.lastResult,
        last_studied_at: progresso.updatedAt,
      },
      { onConflict: "user_id,vocabulary_entry_id" },
    );

    if (error) {
      console.warn("Salvataggio Supabase non riuscito:", error.message);
      setSyncStatus("Progressi salvati in locale");
      return;
    }

    setSyncStatus("Progressi salvati su Supabase");
  };

  const valuta = (voto: Valutazione) => {
    if (!parolaCorrente) return;

    const risposteFinali = { ...risposteRound, [parolaCorrente.id]: voto };
    const precedente = progressi[parolaCorrente.id];
    const progressoAggiornato = {
      known: (precedente?.known ?? 0) + (voto === "known" ? 1 : 0),
      review: (precedente?.review ?? 0) + (voto === "review" ? 1 : 0),
      lastResult: voto,
      updatedAt: new Date().toISOString(),
    };

    setRisposteRound(risposteFinali);
    setProgressi((attuali) => ({
      ...attuali,
      [parolaCorrente.id]: progressoAggiornato,
    }));
    void salvaProgressiRemoti(parolaCorrente, progressoAggiornato);

    if (indice >= totaleRound - 1) {
      chiudiRound(risposteFinali);
      return;
    }

    setIndice((valore) => valore + 1);
    setFlipped(false);
  };

  const ripassaErrori = () => {
    const daRivedere = Object.entries(risposteRound)
      .filter(([, voto]) => voto === "review")
      .map(([id]) => id);

    if (daRivedere.length > 0) creaRound(mescola(daRivedere));
  };

  const resetProgressi = async () => {
    setProgressi({});
    localStorage.removeItem(STORAGE_KEY);

    const ids = parole.map((parola) => parola.id);
    if (ids.length === 0) return;

    const { error } = await supabase.from("study_progress").delete().in("vocabulary_entry_id", ids);
    setSyncStatus(error ? "Progressi locali resettati" : "Progressi resettati su Supabase");
  };

  const prompt = parolaCorrente
    ? cardDirection === "it2en"
      ? parolaCorrente.italian
      : parolaCorrente.english
    : "";
  const risposta = parolaCorrente
    ? cardDirection === "it2en"
      ? parolaCorrente.english
      : parolaCorrente.italian
    : "";

  return (
    <main className="trainer-shell">
      <section className="trainer-wrap">
        <header className="trainer-header">
          <div className="trainer-kicker">
            <span>English Trainer</span>
            <span>{new Date().toLocaleDateString("it-IT")}</span>
          </div>
          <h1>Vocab on the clock</h1>
          <p>Ripassa, gira la card e salva cosa sai gia.</p>
        </header>

        <div className="trainer-controls" aria-label="Controlli del round">
          <div className="segment-control">
            <button
              type="button"
              aria-pressed={direzione === "it2en"}
              onClick={() => setDirezione("it2en")}
            >
              IT - EN
            </button>
            <button
              type="button"
              aria-pressed={direzione === "en2it"}
              onClick={() => setDirezione("en2it")}
            >
              EN - IT
            </button>
            <button
              type="button"
              aria-pressed={direzione === "mixed"}
              onClick={() => setDirezione("mixed")}
            >
              Mixed
            </button>
          </div>

          <select
            aria-label="Filtra per lezione"
            value={lezione}
            onChange={(event) => setLezione(event.target.value)}
          >
            <option value="all">Tutte le lezioni ({parole.length})</option>
            {lezioni.map(([lessonId, count]) => (
              <option key={lessonId} value={lessonId}>
                Lezione {lessonId.slice(0, 8)} ({count})
              </option>
            ))}
          </select>

          <span className="control-spacer" />

          <button type="button" className="button-ghost" onClick={() => creaRound()}>
            Shuffle
          </button>
          <button type="button" className="button-ghost" onClick={() => creaRound(pool.map((p) => p.id))}>
            Restart
          </button>
        </div>

        <div className="trainer-meta">
          <span>
            {ultimoRound ? "Round finito" : `${Math.min(indice + 1, totaleRound)} / ${totaleRound}`}
          </span>
          <span className="tally">
            <span>
              So <b className="good">{knownRound}</b>
            </span>
            <span>
              Rivedere <b className="bad">{reviewRound}</b>
            </span>
          </span>
        </div>

        {ultimoRound ? (
          <section className="trainer-card done-card">
            <span className="card-tag">Round</span>
            <h2>Allenamento completato</h2>
            <p>
              {ultimoRound.known} corrette, {ultimoRound.review} da rivedere,{" "}
              {ultimoRound.skipped} saltate.
            </p>
            <div className="done-actions">
              {ultimoRound.review > 0 && (
                <button type="button" className="button-ghost" onClick={ripassaErrori}>
                  Ripassa errori
                </button>
              )}
              <button type="button" className="button-ghost" onClick={() => creaRound()}>
                Nuovo round
              </button>
            </div>
          </section>
        ) : parolaCorrente ? (
          <>
            <button
              type="button"
              className="trainer-card"
              onClick={() => setFlipped((valore) => !valore)}
            >
              <span className="card-tag">Lezione {etichettaLezione(parolaCorrente)}</span>
              <span className="card-lang">{cardDirection === "it2en" ? "Italiano" : "English"}</span>
              <span className="prompt">{prompt}</span>
              {flipped ? (
                <span className="answer">
                  <strong>{risposta}</strong>
                  {parolaCorrente.notes && <em>{parolaCorrente.notes}</em>}
                </span>
              ) : (
                <span className="flip-hint">Tocca per rivelare</span>
              )}
            </button>

            {flipped && (
              <div className="grade-actions">
                <button type="button" className="miss" onClick={() => valuta("review")}>
                  Non la so
                </button>
                <button type="button" className="know" onClick={() => valuta("known")}>
                  La so
                </button>
              </div>
            )}

            <div className="trainer-nav">
              <button type="button" onClick={indietro} disabled={indice === 0}>
                Prev
              </button>
              <button type="button" onClick={avanti}>
                Skip
              </button>
            </div>
          </>
        ) : (
          <section className="trainer-card done-card">
            <h2>Nessuna parola trovata</h2>
            <p>Prova a cambiare filtro o a ricaricare i dati.</p>
          </section>
        )}

        <footer className="trainer-footer">
          <span>{parole.length} parole dal database</span>
          <span>{totaleConosciute} memorizzate</span>
          <span>{totaleDaRivedere} da ripassare</span>
          <span>{syncStatus}</span>
          <button type="button" onClick={resetProgressi}>
            Reset progressi
          </button>
        </footer>
      </section>
    </main>
  );
}
