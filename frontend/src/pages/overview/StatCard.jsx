export function StatCard({ label, value, unit, color = "#52a98b", onClick, active }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: "#fff",
        borderRadius: 12,
        border: "1px solid #e8ecf0",
        borderLeft: `4px solid ${color}`,
        boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
        padding: "18px 22px",
        flex: 1,
        minWidth: 0,
        ...(onClick ? { cursor: "pointer", userSelect: "none" } : {}),
        ...(active ? { background: "#f7fdf9" } : {}),
      }}
    >
      <div style={{ fontSize: 12, color: "#94a3b8", fontWeight: 500, marginBottom: 10 }}>{label}</div>
      <div style={{ fontSize: 32, fontWeight: 700, color, lineHeight: 1 }}>
        {typeof value === "number" ? value.toLocaleString() : (value ?? "—")}
      </div>
      {unit && <div style={{ fontSize: 12, color, fontWeight: 500, marginTop: 5 }}>{unit}</div>}
    </div>
  );
}
