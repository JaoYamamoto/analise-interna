import { useState, useEffect, useMemo } from "react";
import { apiFetch } from "../../api.js";
import { Spinner } from "../../components/Spinner.jsx";

const TAG_COLORS = [
  "#d1fae5", "#dbeafe", "#fef3c7", "#fce7f3", "#ede9fe",
  "#e0f2fe", "#dcfce7", "#fef9c3", "#ffedd5", "#f3f4f6",
];
const TAG_TEXT = [
  "#065f46", "#1e40af", "#92400e", "#9d174d", "#4c1d95",
  "#0c4a6e", "#14532d", "#713f12", "#7c2d12", "#374151",
];

function journalTag(name, idx) {
  const i = idx % TAG_COLORS.length;
  return { bg: TAG_COLORS[i], text: TAG_TEXT[i] };
}

function articleUrl(doi) {
  if (!doi) return null;
  if (doi.startsWith("http")) return doi;
  return `https://doi.org/${doi}`;
}

function ArticleCard({ article, idx }) {
  const url    = articleUrl(article.doi);
  const colors = journalTag(article.source_name, idx);
  const snippet = article.abstract
    ? article.abstract.slice(0, 200) + (article.abstract.length > 200 ? "…" : "")
    : null;

  return (
    <div style={{
      background: "#fff",
      borderRadius: 12,
      border: "1px solid #e8ecf0",
      padding: "16px 18px",
      display: "flex",
      flexDirection: "column",
      gap: 6,
    }}>
      {/* Journal tag + year */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        {article.source_name ? (
          <span style={{
            background: colors.bg, color: colors.text,
            borderRadius: 6, padding: "3px 8px",
            fontSize: 11, fontWeight: 700, letterSpacing: "0.04em",
            textTransform: "uppercase",
            maxWidth: "75%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {article.source_name}
          </span>
        ) : (
          <span />
        )}
        {article.year && (
          <span style={{ fontSize: 12, color: "#94a3b8", fontWeight: 600, flexShrink: 0 }}>
            {article.year}
          </span>
        )}
      </div>

      {/* Título */}
      <div style={{ fontSize: 14, fontWeight: 700, color: "#1a2e1a", lineHeight: 1.4 }}>
        {article.title || "—"}
      </div>

      {/* Autores */}
      <div style={{ fontSize: 12, color: "#94a3b8", fontWeight: 500 }}>
        {article.authors_label}
      </div>

      {/* Snippet do abstract */}
      {snippet && (
        <div style={{ fontSize: 12, color: "#6b7280", lineHeight: 1.6 }}>
          {snippet}
        </div>
      )}

      {/* Botão */}
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            marginTop: 4, padding: "7px 14px",
            background: "#f0faf5", border: "1px solid #b7e5d4",
            borderRadius: 8, color: "#2d6a4f",
            fontSize: 12, fontWeight: 600,
            textDecoration: "none",
            alignSelf: "flex-start",
            transition: "background 0.15s",
          }}
          onMouseEnter={e => e.currentTarget.style.background = "#d1fae5"}
          onMouseLeave={e => e.currentTarget.style.background = "#f0faf5"}
        >
          Acessar artigo
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2 10L10 2M10 2H5M10 2V7" stroke="#2d6a4f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </a>
      )}
    </div>
  );
}

export function ArticleList() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [query, setQuery]       = useState("");

  useEffect(() => {
    apiFetch("/api/articles")
      .then(data => { setArticles(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (!query.trim()) return articles;
    const q = query.toLowerCase();
    return articles.filter(a =>
      (a.title || "").toLowerCase().includes(q) ||
      (a.authors_label || "").toLowerCase().includes(q) ||
      (a.source_name || "").toLowerCase().includes(q)
    );
  }, [articles, query]);

  return (
    <div style={{
      background: "#fff",
      borderRadius: 12,
      border: "1px solid #e8ecf0",
      boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
      display: "flex",
      flexDirection: "column",
      height: "100%",
      overflow: "hidden",
    }}>
      {/* Barra de busca */}
      <div style={{ padding: "14px 16px", borderBottom: "1px solid #f0f2f5" }}>
        <div style={{ position: "relative" }}>
          <svg
            width="15" height="15" viewBox="0 0 20 20" fill="none"
            style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}
          >
            <circle cx="8.5" cy="8.5" r="5.75" stroke="#94a3b8" strokeWidth="1.8"/>
            <path d="M13 13L17 17" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round"/>
          </svg>
          <input
            type="text"
            placeholder="Buscar por título, autores ou revista..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            style={{
              width: "100%", padding: "9px 12px 9px 34px",
              borderRadius: 8, border: "1px solid #e0e5ea",
              fontSize: 13, color: "#374151",
              outline: "none",
              boxSizing: "border-box",
            }}
          />
        </div>
        {query && (
          <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 6 }}>
            {filtered.length} resultado{filtered.length !== 1 ? "s" : ""}
          </div>
        )}
      </div>

      {/* Lista de artigos */}
      <div style={{ overflowY: "auto", flex: 1, padding: "12px 12px 16px" }}>
        {loading && (
          <div style={{ display: "flex", justifyContent: "center", padding: "40px 0" }}>
            <Spinner />
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div style={{ textAlign: "center", color: "#94a3b8", fontSize: 13, padding: "40px 0" }}>
            Nenhum artigo encontrado.
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map((article, idx) => (
            <ArticleCard key={article.work_id || idx} article={article} idx={idx} />
          ))}
        </div>
      </div>
    </div>
  );
}
