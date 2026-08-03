import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  CheckCircle2,
  ExternalLink,
  MessageSquareText,
  Send,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import "./styles.css";

const defaultForm = {
  traceId: "",
  observationId: "",
  scoreName: "user_feedback",
  comment: "",
  prompt: "",
  response: "",
};

function App() {
  const [form, setForm] = useState(defaultForm);
  const [selectedRating, setSelectedRating] = useState(null);
  const [status, setStatus] = useState({ type: "idle", message: "" });
  const [history, setHistory] = useState([]);

  const canSubmit = useMemo(
    () => form.traceId.trim().length > 0 && Boolean(selectedRating),
    [form.traceId, selectedRating],
  );

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const submitFeedback = async () => {
    if (!canSubmit) return;

    setStatus({ type: "loading", message: "Enviando feedback para o Langfuse..." });

    const payload = {
      traceId: form.traceId.trim(),
      observationId: form.observationId.trim() || undefined,
      scoreName: form.scoreName.trim() || "user_feedback",
      rating: selectedRating,
      comment: form.comment.trim() || undefined,
      context: {
        prompt: form.prompt.trim() || undefined,
        response: form.response.trim() || undefined,
      },
    };

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Nao foi possivel registrar o feedback.");
      }

      const entry = {
        id: data.score?.id || crypto.randomUUID(),
        rating: selectedRating,
        scoreName: payload.scoreName,
        traceId: payload.traceId,
        createdAt: new Date().toLocaleString("pt-BR"),
      };

      setHistory((current) => [entry, ...current].slice(0, 5));
      setStatus({ type: "success", message: "Feedback registrado como score no Langfuse." });
      setSelectedRating(null);
      setForm((current) => ({ ...current, comment: "" }));
    } catch (error) {
      console.log(error);
      setStatus({ type: "error", message: "Ocorreu um erro no servidor." });
    }
  };

  return (
    <main className="app-shell">
      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Human feedback</p>
            <h1>LLM Feedback</h1>
          </div>
          <a className="langfuse-link" href="http://localhost:3000" target="_blank" rel="noreferrer">
            Langfuse
            <ExternalLink size={16} aria-hidden="true" />
          </a>
        </header>

        <section className="main-grid">
          <form className="feedback-panel" onSubmit={(event) => event.preventDefault()}>
            <div className="panel-heading">
              <MessageSquareText size={22} aria-hidden="true" />
              <div>
                <h2>Registrar score</h2>
                <p>Envie like ou dislike para um trace existente da sua LLM.</p>
              </div>
            </div>

            <label>
              Trace ID
              <input
                value={form.traceId}
                onChange={(event) => updateField("traceId", event.target.value)}
                placeholder="trace_..."
                autoComplete="off"
              />
            </label>

            <div className="two-columns">
              <label>
                Observation ID
                <input
                  value={form.observationId}
                  onChange={(event) => updateField("observationId", event.target.value)}
                  placeholder="Opcional"
                  autoComplete="off"
                />
              </label>

              <label>
                Nome do score
                <input
                  value={form.scoreName}
                  onChange={(event) => updateField("scoreName", event.target.value)}
                  placeholder="user_feedback"
                  autoComplete="off"
                />
              </label>
            </div>

            <label>
              Prompt
              <textarea
                value={form.prompt}
                onChange={(event) => updateField("prompt", event.target.value)}
                placeholder="Opcional, apenas para contexto visual nesta tela"
                rows={4}
              />
            </label>

            <label>
              Resposta da LLM
              <textarea
                value={form.response}
                onChange={(event) => updateField("response", event.target.value)}
                placeholder="Cole a resposta avaliada, se quiser revisar antes de votar"
                rows={5}
              />
            </label>

            <label>
              Comentario
              <textarea
                value={form.comment}
                onChange={(event) => updateField("comment", event.target.value)}
                placeholder="Explique rapidamente o motivo do feedback"
                rows={3}
              />
            </label>

            <div className="rating-row" aria-label="Escolha o feedback">
              <button
                type="button"
                className={selectedRating === "like" ? "rating active positive" : "rating positive"}
                onClick={() => setSelectedRating("like")}
              >
                <ThumbsUp size={20} aria-hidden="true" />
                Like
              </button>
              <button
                type="button"
                className={selectedRating === "dislike" ? "rating active negative" : "rating negative"}
                onClick={() => setSelectedRating("dislike")}
              >
                <ThumbsDown size={20} aria-hidden="true" />
                Dislike
              </button>
            </div>

            <button className="submit-button" type="button" disabled={!canSubmit} onClick={submitFeedback}>
              <Send size={18} aria-hidden="true" />
              Enviar feedback
            </button>

            {status.message ? (
              <div className={`status ${status.type}`} role="status">
                {status.type === "success" ? <CheckCircle2 size={18} aria-hidden="true" /> : null}
                <span>{status.message}</span>
              </div>
            ) : null}
          </form>

          <aside className="side-panel">
            <div className="side-section">
              <p className="eyebrow">Mapeamento</p>
              <h2>Score enviado</h2>
              <div className="mapping">
                <span>Like</span>
                <strong>1</strong>
                <span>Dislike</span>
                <strong>0</strong>
              </div>
              <p>
                O backend transforma o voto em um score numerico no Langfuse usando autenticacao Basic
                com as chaves do projeto local.
              </p>
            </div>

            <div className="side-section">
              <p className="eyebrow">Recentes</p>
              <h2>Ultimos envios</h2>
              {history.length === 0 ? (
                <p>Nenhum feedback enviado nesta sessao.</p>
              ) : (
                <ul className="history-list">
                  {history.map((entry) => (
                    <li key={entry.id}>
                      <span className={entry.rating === "like" ? "dot positive-dot" : "dot negative-dot"} />
                      <div>
                        <strong>{entry.rating === "like" ? "Like" : "Dislike"}</strong>
                        <small>
                          {entry.scoreName} / {entry.createdAt}
                        </small>
                        <code>{entry.traceId}</code>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </section>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
