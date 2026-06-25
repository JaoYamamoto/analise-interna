import { useState } from "react";
import { card } from "../../styles.js";
import { TopNSelector } from "../../components/TopNSelector.jsx";

export function TopCitedCard({ papers, selectedId, onSelect }) {
  const [topN, setTopN] = useState(5);

  function handleTopNChange(n) {
    setTopN(n);
    const visible = papers.slice(0, n);
    if (!visible.find(p => p.work_id === selectedId)) onSelect(null);
  }

  const visible = papers.slice(0, topN);

  return (
    <div style={{ ...card, padding: "20px 24px", flex: "0 0 auto", width: "55%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: "#1a2e1a" }}>Top {topN} artigos mais citados</div>
        <TopNSelector value={topN} onChange={handleTopNChange} />
      </div>
      <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 14 }}>Ordenado por Percentil Normalizado de Citação · FWCI como critério de desempate</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {visible.map((p, i) => {
          const isSelected = selectedId === p.work_id;
          return (
            <div key={p.work_id}
              onClick={() => onSelect(isSelected ? null : p.work_id)}
              style={{
                display: "flex", alignItems: "center", gap: 12, padding: "10px 12px",
                borderRadius: 8, cursor: "pointer",
                background: isSelected ? "#e0f2f1" : "#fafbfc",
                border: isSelected ? "1.5px solid #2ecc71" : "1px solid #f0f2f5",
                transition: "all 0.15s",
              }}
              onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = "#f0faf8"; }}
              onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = "#fafbfc"; }}
            >
              <span style={{
                width: 22, height: 22, borderRadius: "50%", flexShrink: 0,
                background: isSelected ? "#2ecc71" : "#e0e5ea",
                color: isSelected ? "#fff" : "#94a3b8",
                fontSize: 11, fontWeight: 700,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>{i + 1}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: "#1a2e1a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.title}</div>
                <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>{p.authors_label} · {p.year}</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2, flexShrink: 0 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#2ecc71" }}>
                  {p.cnp != null ? (p.cnp * 100).toFixed(1) : "—"}<span style={{ fontWeight: 400, color: "#94a3b8", fontSize: 10 }}>%ile</span>
                </span>
                {p.fwci != null && (
                  <span style={{ fontSize: 10, color: "#94a3b8" }}>FWCI {p.fwci.toFixed(2)}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
