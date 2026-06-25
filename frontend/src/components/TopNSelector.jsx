const OPTIONS = [5, 10, 15, 20, 25];

export function TopNSelector({ value, onChange }) {
  return (
    <div style={{ display: "flex", gap: 2, alignItems: "center" }}>
      <span style={{ fontSize: 11, color: "#94a3b8", marginRight: 4 }}>Top</span>
      {OPTIONS.map(n => (
        <button
          key={n}
          onClick={() => onChange(n)}
          style={{
            padding: "2px 7px", fontSize: 11,
            fontWeight: n === value ? 700 : 400,
            border: `1px solid ${n === value ? "#2ecc71" : "#e0e5ea"}`,
            background: n === value ? "#e0f2f1" : "#fff",
            color: n === value ? "#1a2e1a" : "#64748b",
            borderRadius: 6, cursor: "pointer", lineHeight: "1.6",
            transition: "all 0.12s",
          }}
        >
          {n}
        </button>
      ))}
    </div>
  );
}
