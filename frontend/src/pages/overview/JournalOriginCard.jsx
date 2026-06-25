import { useState, useEffect } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { apiFetch } from "../../api.js";
import { card } from "../../styles.js";
import { Spinner } from "../../components/Spinner.jsx";
import { ErrorMsg } from "../../components/ErrorMsg.jsx";

export function JournalOriginCard() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    apiFetch("/api/metrics/journal-profile")
      .then(d  => { setData(d.origin); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, []);

  if (loading) return <div style={{ ...card, padding: "20px 24px", flex: 1 }}><Spinner /></div>;
  if (error)   return <ErrorMsg message={error} />;

  const PieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, pct }) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    return (
      <text
        x={x} y={y}
        textAnchor="middle" dominantBaseline="central"
        fontSize={12} fontWeight={700}
        fontFamily="Inter, sans-serif"
        fill="#fff"
      >
        {`${pct}%`}
      </text>
    );
  };

  return (
    <div style={{
      ...card, padding: "20px 24px", flex: "0 0 240px",
      display: "flex", flexDirection: "column",
    }}>
      <h3 style={{ fontSize: 14, fontWeight: 700, color: "#1a2e1a", marginBottom: 4 }}>
        Origem das revistas
      </h3>
      <p style={{ fontSize: 12, color: "#94a3b8", marginBottom: 8 }}>
        Nacionais (BR) vs. internacionais
      </p>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <ResponsiveContainer width="100%" height={180}>
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="label"
              cx="50%"
              cy="50%"
              outerRadius={80}
              labelLine={false}
              label={<PieLabel />}
            >
              {data.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 4, alignSelf: "flex-start", paddingLeft: 16 }}>
          {data.map((entry, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#374151" }}>
              <span style={{
                width: 12, height: 12, borderRadius: "50%",
                background: entry.color, display: "inline-block", flexShrink: 0,
              }} />
              <span>{entry.label}</span>
              <span style={{ color: "#94a3b8", fontFamily: "DM Mono, monospace", fontSize: 11 }}>
                {entry.pct}%
              </span>
              <span style={{ color: "#cbd5e1", fontSize: 10 }}>
                ({entry.count.toLocaleString("pt-BR")})
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
