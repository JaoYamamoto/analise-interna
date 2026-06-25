import { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import { apiFetch } from "../../api.js";
import { card } from "../../styles.js";
import { Spinner } from "../../components/Spinner.jsx";

const COLORS = [
  "#2ecc71", "#4a90e2", "#e67e22", "#9b59b6",
  "#e74c3c", "#1abc9c", "#f39c12", "#e91e8c",
];

function truncate(str, max) {
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
}

function CustomTooltip({ active, payload, label, firstYearOf }) {
  if (!active || !payload?.length) return null;

  const newEntries = payload.filter(p => firstYearOf[p.dataKey] === label && p.value > 0);
  const total = payload.reduce((s, p) => s + (p.value || 0), 0);

  return (
    <div style={{
      background: "#fff", border: "1px solid #e8ecf0",
      borderRadius: 10, padding: "10px 14px",
      boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
      minWidth: 200, maxWidth: 280,
    }}>
      <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 8, fontWeight: 600 }}>{label}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {payload
          .filter(p => p.value > 0)
          .slice()
          .reverse()
          .map(p => {
            const isNew = firstYearOf[p.dataKey] === label;
            return (
              <div key={p.dataKey} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "#4a5568", minWidth: 0 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, background: p.fill, flexShrink: 0, display: "inline-block" }} />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {truncate(p.dataKey, 28)}
                  </span>
                  {isNew && (
                    <span style={{
                      fontSize: 9, fontWeight: 700, background: "#dcfce7", color: "#16a34a",
                      borderRadius: 4, padding: "1px 5px", flexShrink: 0,
                    }}>
                      NOVO
                    </span>
                  )}
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#1a2e1a", fontFamily: "'DM Mono', monospace", flexShrink: 0 }}>
                  {p.value}
                </span>
              </div>
            );
          })}
      </div>
      <div style={{ marginTop: 8, paddingTop: 6, borderTop: "1px solid #f0f2f5", display: "flex", justifyContent: "space-between" }}>
        <span style={{ fontSize: 11, color: "#94a3b8" }}>Total</span>
        <span style={{ fontSize: 12, fontWeight: 700, color: "#1a2e1a", fontFamily: "'DM Mono', monospace" }}>{total}</span>
      </div>
      {newEntries.length > 0 && (
        <div style={{ marginTop: 6, fontSize: 10, color: "#16a34a", fontWeight: 600 }}>
          {newEntries.length === 1
            ? `"${truncate(newEntries[0].dataKey, 24)}" aparece pela 1ª vez`
            : `${newEntries.length} subcampos novos este ano`}
        </div>
      )}
    </div>
  );
}

function yAxisWidth(maxVal) {
  const len = String(Math.round(Math.max(maxVal, 0))).length;
  return len <= 2 ? 28 : len <= 3 ? 36 : len <= 4 ? 44 : 52;
}

export function SubfieldStackedChart() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/metrics/subfield-timeline")
      .then(d  => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div style={{ ...card, padding: "22px 24px 18px" }}>
        <div style={{ height: 260, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Spinner />
        </div>
      </div>
    );
  }

  const { subfields, series } = data;

  // Lista plana de anos presentes em qualquer série
  const allYears = [...new Set(series.flatMap(s => s.data.map(d => d.year)))].sort();

  // firstYearOf: subcampo → primeiro ano em que apareceu
  const firstYearOf = {};
  series.forEach(s => {
    const years = s.data.filter(d => d.count > 0).map(d => d.year);
    if (years.length) firstYearOf[s.name] = Math.min(...years);
  });

  // Transforma para o formato do Recharts: [{year, "Subcampo A": N, ...}]
  const chartData = allYears.map(yr => {
    const row = { year: yr };
    series.forEach(s => {
      const pt = s.data.find(d => d.year === yr);
      row[s.name] = pt ? pt.count : 0;
    });
    return row;
  });

  const maxTotal = Math.max(...chartData.map(row =>
    subfields.reduce((s, sf) => s + (row[sf] || 0), 0)
  ), 0);

  return (
    <div style={{ ...card, padding: "22px 24px 18px" }}>
      <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 3 }}>
        Tópicos
      </div>
      <div style={{ fontSize: 15, fontWeight: 600, color: "#1a2e1a", marginBottom: 4 }}>
        Novos subcampos temáticos por ano
      </div>
      <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 16 }}>
        Composição dos top {subfields.length} subcampos · subcampos marcados como <span style={{ color: "#16a34a", fontWeight: 600 }}>NOVO</span> aparecem pela primeira vez naquele ano
      </div>

      {/* Legenda */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        {subfields.map((sf, i) => (
          <span key={sf} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "#4a5568" }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: COLORS[i % COLORS.length], display: "inline-block", flexShrink: 0 }} />
            {truncate(sf, 30)}
            <span style={{ fontSize: 10, color: "#94a3b8" }}>({firstYearOf[sf]})</span>
          </span>
        ))}
      </div>

      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={chartData} barSize={28} margin={{ top: 6, right: 8, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f5" vertical={false} />
          <XAxis
            dataKey="year"
            tick={{ fontSize: 12, fill: "#94a3b8" }}
            axisLine={false} tickLine={false}
            tickMargin={8}
          />
          <YAxis
            tick={{ fontSize: 12, fill: "#94a3b8" }}
            axisLine={false} tickLine={false}
            width={yAxisWidth(maxTotal)}
            allowDecimals={false}
          />
          <Tooltip content={<CustomTooltip firstYearOf={firstYearOf} />} cursor={{ fill: "#f0f4ff" }} />
          {subfields.map((sf, i) => (
            <Bar
              key={sf}
              dataKey={sf}
              stackId="a"
              fill={COLORS[i % COLORS.length]}
              radius={i === subfields.length - 1 ? [5, 5, 0, 0] : [0, 0, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
