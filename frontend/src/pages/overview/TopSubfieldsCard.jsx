import { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import { apiFetch } from "../../api.js";
import { card } from "../../styles.js";
import { Spinner } from "../../components/Spinner.jsx";
import { ErrorMsg } from "../../components/ErrorMsg.jsx";
import { TopNSelector } from "../../components/TopNSelector.jsx";

function truncate(str, max = 42) {
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
}

export function TopSubfieldsCard() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [topN, setTopN]       = useState(15);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/api/metrics/top-subfields?limit=${topN}`)
      .then(d  => { setData(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [topN]);

  if (loading) return <div style={{ ...card, padding: "20px 24px" }}><Spinner /></div>;
  if (error)   return <ErrorMsg message={error} />;

  const chartData = data.map(d => ({ ...d, name: truncate(d.subfield) }));
  const max = Math.max(...chartData.map(d => d.article_count), 1);

  const BAR_SIZE = 18;
  const BAR_GAP  = 6;
  const chartH   = chartData.length * (BAR_SIZE + BAR_GAP) + 40;

  return (
    <div style={{ ...card, padding: "22px 24px 18px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
        <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>
          Tópicos
        </div>
        <TopNSelector value={topN} onChange={setTopN} />
      </div>
      <div style={{ fontSize: 15, fontWeight: 600, color: "#1a2e1a", marginBottom: 16 }}>
        Top {topN} subcampos temáticos
      </div>

      <ResponsiveContainer width="100%" height={chartH}>
        <BarChart
          layout="vertical"
          data={chartData}
          margin={{ top: 4, right: 56, left: 8, bottom: 4 }}
          barSize={18}
          barCategoryGap={6}
        >
          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={230}
            tick={{ fontSize: 11, fill: "#374151", fontFamily: "Inter, sans-serif" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(0,0,0,0.04)" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload;
              return (
                <div style={{
                  background: "#fff", border: "1px solid #e8ecf0",
                  borderRadius: 8, padding: "8px 12px", fontSize: 12,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.08)", maxWidth: 280,
                }}>
                  <p style={{ fontWeight: 600, color: "#1a2e1a", marginBottom: 2 }}>{d.subfield}</p>
                  <p style={{ color: "#64748b" }}>
                    <span style={{ fontWeight: 700, color: "#2ecc71" }}>{d.article_count}</span>
                    {" "}artigos
                    <span style={{ color: "#94a3b8" }}> · {d.pct}%</span>
                  </p>
                </div>
              );
            }}
          />
          <Bar dataKey="article_count" radius={[0, 4, 4, 0]}>
            {chartData.map((entry, i) => {
              const intensity = 0.35 + 0.65 * (entry.article_count / max);
              return (
                <Cell
                  key={i}
                  fill={`rgba(46, 204, 113, ${intensity})`}
                />
              );
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
