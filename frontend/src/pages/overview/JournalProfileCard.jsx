import { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Cell, Tooltip as RechartTooltip,
  ResponsiveContainer,
} from "recharts";
import { apiFetch } from "../../api.js";
import { card } from "../../styles.js";
import { Spinner } from "../../components/Spinner.jsx";
import { ErrorMsg } from "../../components/ErrorMsg.jsx";

// ── Bar label factory: closes over the bars array ───────────────────────────
const BAR_LABEL_THRESHOLD = 22; // % below which label goes outside

function makeBarLabel(bars) {
  return function BarLabel({ x, y, width, height, index }) {
    const item   = bars[index];
    if (!item) return null;
    const text   = `${item.pct}%  (${item.count.toLocaleString("pt-BR")} artigos)`;
    const inside = item.pct >= BAR_LABEL_THRESHOLD;
    return (
      <text
        x={inside ? x + width - 8 : x + width + 8}
        y={y + height / 2}
        dy={4}
        textAnchor={inside ? "end" : "start"}
        fontSize={11.5}
        fontFamily="Inter, sans-serif"
        fill={inside ? "#fff" : "#374151"}
        fontWeight={500}
      >
        {text}
      </text>
    );
  };
}

// ── Main component ───────────────────────────────────────────────────────────
export function JournalProfileCard() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    apiFetch("/api/metrics/journal-profile")
      .then(d  => { setData(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, []);

  if (loading) return <div style={{ ...card, padding: "20px 24px" }}><Spinner /></div>;
  if (error)   return <ErrorMsg message={error} />;

  const bars    = data.bars;    // [{label, count, pct, color}]
  const BarLabel = makeBarLabel(bars);

  return (
      <div style={{ ...card, padding: "20px 24px", flex: 2 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: "#1a2e1a", marginBottom: 4 }}>
          Perfil das revistas onde os artigos do MapBiomas foram publicados
        </h3>
        <p style={{ fontSize: 12, color: "#94a3b8", marginBottom: 16 }}>
          % dos artigos por característica da revista
        </p>

        <ResponsiveContainer width="100%" height={220}>
          <BarChart
            layout="vertical"
            data={bars}
            margin={{ top: 4, right: 160, left: 8, bottom: 4 }}
            barSize={36}
            barCategoryGap={10}
          >
            <XAxis
              type="number"
              domain={[0, 100]}
              tickFormatter={v => `${v}`}
              tick={{ fontSize: 11, fill: "#94a3b8", fontFamily: "Inter, sans-serif" }}
              axisLine={false}
              tickLine={false}
              label={{
                value: "% dos artigos",
                position: "insideBottom",
                offset: -2,
                fontSize: 11,
                fill: "#94a3b8",
                fontFamily: "Inter, sans-serif",
              }}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={148}
              tick={{ fontSize: 12, fill: "#374151", fontFamily: "Inter, sans-serif" }}
              axisLine={false}
              tickLine={false}
            />
            <RechartTooltip
              cursor={{ fill: "rgba(0,0,0,0.04)" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div style={{
                    background: "#fff", border: "1px solid #e8ecf0",
                    borderRadius: 8, padding: "8px 12px", fontSize: 12,
                    boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                  }}>
                    <p style={{ fontWeight: 600, color: "#1a2e1a", marginBottom: 2 }}>{d.label}</p>
                    <p style={{ color: "#64748b" }}>
                      <span style={{ fontWeight: 700, color: d.color }}>{d.pct}%</span>
                      {" "}· {d.count.toLocaleString("pt-BR")} artigos
                    </p>
                  </div>
                );
              }}
            />
            <Bar dataKey="pct" radius={[0, 4, 4, 0]} label={<BarLabel />}>
              {bars.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
  );
}
