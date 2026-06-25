import { useState, useEffect, useCallback } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Cell, LabelList, ResponsiveContainer,
} from "recharts";
import { apiFetch } from "../../api.js";
import { card } from "../../styles.js";
import { Spinner } from "../../components/Spinner.jsx";
import { ErrorMsg } from "../../components/ErrorMsg.jsx";
import { TopNSelector } from "../../components/TopNSelector.jsx";

const COLOR_BR  = "#2ecc71"; // verde — revista nacional
const COLOR_INT = "#4a90e2"; // azul  — revista internacional

// Y-axis tick customizado: "Nome da Revista (CC)"
function CustomYTick({ x, y, payload }) {
  const raw = payload.value ?? "";
  const sep  = raw.lastIndexOf("|||");
  const name = sep >= 0 ? raw.slice(0, sep) : raw;
  const cc   = sep >= 0 ? raw.slice(sep + 3) : "";
  const suffix = cc ? ` (${cc})` : "";
  const full   = name + suffix;
  const MAX    = 54;
  const display = full.length > MAX ? full.slice(0, MAX - 1) + "…" : full;

  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={-10}
        y={0}
        dy={4}
        textAnchor="end"
        fontSize={11.5}
        fill="#374151"
        fontFamily="Inter, sans-serif"
      >
        {display}
      </text>
    </g>
  );
}

// Rótulo com badges "CORE | OA" após o final da barra
const BadgeLabel = (props) => {
  const { x, y, width, height, value } = props;
  if (!value) return null;
  return (
    <text
      x={x + width + 8}
      y={y + height / 2}
      dy={4}
      fontSize={10}
      fill="#64748b"
      fontFamily="Inter, sans-serif"
    >
      {value}
    </text>
  );
};

// Tooltip customizado
function JournalTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d   = payload[0].payload;
  const sep  = d.yKey.lastIndexOf("|||");
  const name = sep >= 0 ? d.yKey.slice(0, sep) : d.yKey;
  return (
    <div style={{
      background: "#fff", border: "1px solid #e8ecf0",
      borderRadius: 8, padding: "8px 12px", fontSize: 12,
      boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
    }}>
      <p style={{ fontWeight: 600, color: "#1a2e1a", marginBottom: 3 }}>{name}</p>
      <p style={{ color: "#64748b" }}>
        <span style={{ fontWeight: 600, color: d.country_code === "BR" ? COLOR_BR : COLOR_INT }}>
          {d.article_count}
        </span>{" "}artigos
      </p>
    </div>
  );
}

export function TopJournalsCard() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [topN, setTopN]       = useState(20);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/api/metrics/top-journals?limit=${topN}`)
      .then(d  => { setData(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [topN]);

  if (loading) return <div style={{ ...card, padding: "20px 24px" }}><Spinner /></div>;
  if (error)   return <ErrorMsg message={error} />;

  // Recharts vertical: index 0 vai para o topo — mantém ordem descendente do backend
  const chartData = [...data].map(item => ({
    ...item,
    yKey: `${item.display_name}|||${item.country_code ?? ""}`,
    badge: [item.is_core && "CORE", item.is_oa && "OA", item.is_in_doaj && "DOAJ", item.is_in_scielo && "SciELO"].filter(Boolean).join(" | "),
  }));

  const BAR_SIZE   = 22;
  const BAR_GAP    = 6;
  const YAXIS_W    = 316;
  const chartH     = chartData.length * (BAR_SIZE + BAR_GAP) + 48;

  return (
    <div style={{ ...card, padding: "20px 24px" }}>
      {/* Cabeçalho */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
        <div>
          <h3 style={{ fontSize: 14, fontWeight: 700, color: "#1a2e1a", marginBottom: 2 }}>
            Top {topN} Revistas
          </h3>
          <p style={{ fontSize: 12, color: "#94a3b8" }}>
            Por número de artigos citando o MapBiomas
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
          <TopNSelector value={topN} onChange={setTopN} />
          {/* Legenda */}
          <div style={{ display: "flex", gap: 16, fontSize: 11, color: "#374151", alignItems: "center" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <span style={{ width: 12, height: 12, borderRadius: 3, background: COLOR_BR, display: "inline-block", flexShrink: 0 }} />
              Revista nacional (BR)
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <span style={{ width: 12, height: 12, borderRadius: 3, background: COLOR_INT, display: "inline-block", flexShrink: 0 }} />
              Revista internacional
            </span>
          </div>
        </div>
      </div>

      {/* Gráfico */}
      <ResponsiveContainer width="100%" height={chartH}>
        <BarChart
          layout="vertical"
          data={chartData}
          margin={{ top: 4, right: 90, left: YAXIS_W, bottom: 4 }}
          barSize={BAR_SIZE}
          barCategoryGap={BAR_GAP}
        >
          <CartesianGrid horizontal={false} stroke="#f0f2f5" strokeDasharray="3 3" />
          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: "#94a3b8", fontFamily: "Inter, sans-serif" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="yKey"
            tick={<CustomYTick />}
            width={YAXIS_W}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<JournalTooltip />} cursor={{ fill: "rgba(0,0,0,0.04)" }} />
          <Bar dataKey="article_count" radius={[0, 4, 4, 0]}>
            {chartData.map((entry, i) => (
              <Cell
                key={i}
                fill={entry.country_code === "BR" ? COLOR_BR : COLOR_INT}
              />
            ))}
            <LabelList dataKey="badge" content={<BadgeLabel />} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
