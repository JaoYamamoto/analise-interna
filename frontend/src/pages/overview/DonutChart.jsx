import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { card } from "../../styles.js";

const COLORS = ["#52a98b", "#d1d8e0"];

function DonutTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "#fff", border: "1px solid #e8ecf0",
      borderRadius: 10, padding: "8px 14px",
      boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
      fontSize: 13,
    }}>
      <span style={{ fontWeight: 600, color: "#1a2e1a" }}>{payload[0].name}: </span>
      <span style={{ color: "#374151" }}>{payload[0].value.toLocaleString()}</span>
    </div>
  );
}

export function DonutChart({ title, data }) {
  const total  = data.reduce((s, d) => s + (d.value ?? 0), 0);
  const oa     = data.find(d => d.name === "Open Access");
  const pct    = oa && total ? Math.round((oa.value / total) * 100) : 0;

  return (
    <div style={{ ...card, padding: "22px 24px 18px", flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 3 }}>
        Acesso
      </div>
      <div style={{ fontSize: 15, fontWeight: 600, color: "#1a2e1a", marginBottom: 8 }}>{title}</div>

      <div style={{ position: "relative" }}>
        <ResponsiveContainer width="100%" height={180}>
          <PieChart>
            <Pie
              data={data}
              innerRadius={58}
              outerRadius={80}
              paddingAngle={3}
              dataKey="value"
              startAngle={90}
              endAngle={-270}
              stroke="none"
            >
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={<DonutTooltip />} />
          </PieChart>
        </ResponsiveContainer>

        {/* Percentual central */}
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          pointerEvents: "none",
        }}>
          <span style={{ fontSize: 26, fontWeight: 700, color: "#52a98b" }}>{pct}%</span>
        </div>
      </div>

      {/* Legenda */}
      <div style={{ display: "flex", gap: 18, justifyContent: "center", marginTop: 10 }}>
        {data.map((d, i) => (
          <div key={d.name} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: COLORS[i], flexShrink: 0 }} />
            <span style={{ fontSize: 12, color: "#4a5568" }}>{d.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
