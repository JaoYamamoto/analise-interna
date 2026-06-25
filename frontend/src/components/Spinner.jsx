// Indicador de carregamento circular animado via CSS
export function Spinner() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 60 }}>
      <div style={{
        width: 28, height: 28, borderRadius: "50%",
        border: "3px solid #e8ecf0", borderTopColor: "#2ecc71",
        animation: "spin 0.7s linear infinite",
      }} />
    </div>
  );
}
