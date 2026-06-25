export function Badge({ label, bg, color }) {
  return (
    <span style={{
      fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 20,
      background: bg, color, letterSpacing: "0.04em", whiteSpace: "nowrap", flexShrink: 0,
    }}>{label}</span>
  );
}
