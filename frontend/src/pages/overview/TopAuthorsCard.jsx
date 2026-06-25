import { useState, useEffect } from "react";
import { apiFetch } from "../../api.js";
import { card } from "../../styles.js";
import { Spinner } from "../../components/Spinner.jsx";
import { ErrorMsg } from "../../components/ErrorMsg.jsx";
import { TopNSelector } from "../../components/TopNSelector.jsx";

function truncate(str, max = 36) {
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
}

export function TopAuthorsCard({ selectedId, onSelect }) {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [topN, setTopN]       = useState(10);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/api/metrics/top-authors?limit=${topN}`)
      .then(d  => { setData(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [topN]);

  if (loading) return <div style={{ ...card, padding: "20px 24px", flex: 1 }}><Spinner /></div>;
  if (error)   return <ErrorMsg message={error} />;

  const max = Math.max(...data.map(a => a.article_count), 1);

  return (
    <div style={{ ...card, padding: "22px 24px 18px", flex: 1, minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
        <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>
          Autores
        </div>
        <TopNSelector value={topN} onChange={setTopN} />
      </div>
      <div style={{ fontSize: 15, fontWeight: 600, color: "#1a2e1a", marginBottom: 16 }}>
        Top {topN} por citações
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {data.map((author, i) => {
          const isSelected = selectedId === author.author_id;
          const barPct     = (author.article_count / max) * 100;
          return (
            <div
              key={author.author_id}
              onClick={() => onSelect(isSelected ? null : author)}
              style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "9px 12px", borderRadius: 8, cursor: "pointer",
                background: isSelected ? "#f0fdf4" : "transparent",
                border: `1px solid ${isSelected ? "#86efac" : "transparent"}`,
                transition: "background 0.15s, border-color 0.15s",
              }}
            >
              {/* Rank */}
              <span style={{
                fontSize: 11, fontWeight: 700, color: "#94a3b8",
                width: 18, textAlign: "right", flexShrink: 0,
              }}>
                {i + 1}
              </span>

              {/* Name + bar */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: isSelected ? 600 : 500, color: "#1a2e1a", marginBottom: 4 }}>
                  {truncate(author.display_name)}
                </div>
                <div style={{ height: 4, borderRadius: 2, background: "#e8ecf0", overflow: "hidden" }}>
                  <div style={{
                    height: "100%", borderRadius: 2,
                    width: `${barPct}%`,
                    background: isSelected ? "#2ecc71" : "#a9dfbf",
                    transition: "width 0.3s",
                  }} />
                </div>
              </div>

              {/* Citation count */}
              <span style={{
                fontSize: 12, fontWeight: 700,
                color: isSelected ? "#2ecc71" : "#64748b",
                flexShrink: 0,
              }}>
                {author.article_count} art.
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
