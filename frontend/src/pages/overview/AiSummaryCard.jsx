import { useState, useEffect } from "react";
import { card } from "../../styles.js";

const ABSTRACT_LINE_CLAMP = 5;

export function AiSummaryCard({ pub }) {
  const [expanded, setExpanded] = useState(false);
  const Line = ({ w }) => <div style={{ height: 8, borderRadius: 4, background: "#e8ecf0", width: w, marginBottom: 6 }} />;

  // Reseta o estado expandido quando a publicação selecionada muda
  useEffect(() => { setExpanded(false); }, [pub?.work_id]);

  return (
    <div style={{ ...card, padding: "20px 24px", width: "100%", display: "flex", flexDirection: "column" }}>
      <div style={{ fontSize: 14, fontWeight: 600, color: "#1a2e1a", marginBottom: 14 }}>Detalhes</div>
      {!pub ? (
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 12, color: "#c4cdd6", marginBottom: 10, fontStyle: "italic" }}>Selecione um artigo ao lado</div>
          <Line w="100%" /><Line w="88%" /><Line w="76%" />
          <ul style={{ paddingLeft: 16, marginTop: 10 }}>
            {[0, 1].map(i => <li key={i} style={{ marginBottom: 8 }}><Line w="85%" /><Line w="68%" /></li>)}
          </ul>
        </div>
      ) : (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 14, overflowY: "auto" }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#1a2e1a", lineHeight: 1.45, marginBottom: 4 }}>{pub.title}</div>
            <div style={{ fontSize: 11, color: "#94a3b8" }}>
              {pub.authors_label} · {pub.year}
              {pub.source ? ` · ${pub.source.display_name}` : ""}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, color: "#2ecc71", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 5 }}>Abstract</div>
            {pub.abstract ? (
              <>
                <p style={{
                  fontSize: 12.5, color: "#374151", lineHeight: 1.75, margin: 0,
                  display: "-webkit-box",
                  WebkitBoxOrient: "vertical",
                  WebkitLineClamp: expanded ? "unset" : ABSTRACT_LINE_CLAMP,
                  overflow: "hidden",
                }}>{pub.abstract}</p>
                <button
                  onClick={() => setExpanded(v => !v)}
                  style={{
                    marginTop: 6, padding: 0, border: "none", background: "none",
                    color: "#2ecc71", fontSize: 12, fontWeight: 600, cursor: "pointer",
                    letterSpacing: "0.01em",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.color = "#27ae60"; }}
                  onMouseLeave={e => { e.currentTarget.style.color = "#2ecc71"; }}
                >
                  {expanded ? "Ler menos ↑" : "Ler mais ↓"}
                </button>
              </>
            ) : (
              <p style={{ fontSize: 12.5, color: "#94a3b8", fontStyle: "italic", margin: 0 }}>Não disponível</p>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, paddingTop: 10, borderTop: "1px solid #f0f2f5" }}>
            {pub.cnp != null && (
              <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em", flexShrink: 0, minWidth: 90 }}>CNP</span>
                <span style={{ fontSize: 12.5, color: "#374151" }}>{(pub.cnp * 100).toFixed(2)}º percentil</span>
              </div>
            )}
            {pub.fwci != null && (
              <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em", flexShrink: 0, minWidth: 90 }}>FWCI</span>
                <span style={{ fontSize: 12.5, color: "#374151" }}>{pub.fwci.toFixed(2)}</span>
              </div>
            )}
            {pub.cited_by_count != null && (
              <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em", flexShrink: 0, minWidth: 90 }}>Citações</span>
                <span style={{ fontSize: 12.5, color: "#374151" }}>{pub.cited_by_count}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
