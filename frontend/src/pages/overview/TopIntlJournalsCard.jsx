import { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer,
} from "recharts";
import { apiFetch } from "../../api.js";
import { card } from "../../styles.js";
import { Spinner } from "../../components/Spinner.jsx";
import { ErrorMsg } from "../../components/ErrorMsg.jsx";
import { TopNSelector } from "../../components/TopNSelector.jsx";

function truncate(str, max = 38) {
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
}

function yAxisWidth(maxVal) {
  const len = String(Math.round(Math.max(maxVal, 0))).length;
  return len <= 2 ? 28 : len <= 3 ? 36 : len <= 4 ? 44 : 52;
}

export function TopIntlJournalsCard() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [topN, setTopN]       = useState(15);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/api/metrics/top-intl-journals?limit=${topN}`)
      .then(d  => { setData(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [topN]);

  if (loading) return <div style={{ ...card, padding: "20px 24px", flex: 2 }}><Spinner /></div>;
  if (error)   return <ErrorMsg message={error} />;

  const maxCount = Math.max(...data.map(d => d.article_count), 0);
  const chartData = data.map(d => ({
    ...d,
    name: truncate(d.display_name),
  }));

  const BAR_SIZE = 16;
  const BAR_GAP  = 6;
  const chartH   = (data?.length ?? topN) * (BAR_SIZE + BAR_GAP) + 40;

  return (
    <div style={{ ...card, padding: "20px 24px", flex: 2 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: "#1a2e1a" }}>
          Top {topN} revistas internacionais
        </h3>
        <TopNSelector value={topN} onChange={setTopN} />
      </div>
      <p style={{ fontSize: 12, color: "#94a3b8", marginBottom: 16 }}>
        Revistas não brasileiras com mais artigos citando o MapBiomas
      </p>

      <ResponsiveContainer width="100%" height={chartH}>
        <BarChart
          layout="vertical"
          data={chartData}
          margin={{ top: 4, right: 48, left: 8, bottom: 4 }}
          barSize={16}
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
            width={220}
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
                  boxShadow: "0 2px 8px rgba(0,0,0,0.08)", maxWidth: 260,
                }}>
                  <p style={{ fontWeight: 600, color: "#1a2e1a", marginBottom: 2 }}>{d.display_name}</p>
                  <p style={{ color: "#64748b" }}>
                    <span style={{ fontWeight: 700, color: "#4a90e2" }}>{d.article_count}</span>
                    {" "}artigos
                    {d.country_code && <span style={{ color: "#94a3b8" }}> · {d.country_code}</span>}
                    {d.is_oa && <span style={{ color: "#2ecc71" }}> · OA</span>}
                  </p>
                </div>
              );
            }}
          />
          <Bar dataKey="article_count" radius={[0, 4, 4, 0]} fill="#4a90e2" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
