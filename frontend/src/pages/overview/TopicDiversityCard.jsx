import { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";
import { apiFetch } from "../../api.js";
import { card } from "../../styles.js";
import { Spinner } from "../../components/Spinner.jsx";

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  const newVal       = payload.find(p => p.dataKey === "new")?.value       ?? 0;
  const returningVal = payload.find(p => p.dataKey === "returning")?.value ?? 0;
  const total        = newVal + returningVal;

  return (
    <div style={{
      background: "#fff", border: "1px solid #e8ecf0",
      borderRadius: 10, padding: "10px 14px",
      boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
      minWidth: 170,
    }}>
      <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 6 }}>{label}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: "#4a5568" }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: "#90caf9", display: "inline-block", flexShrink: 0 }} />
            Novos campos
          </span>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#1a2e1a", fontFamily: "'DM Mono', monospace" }}>
            {newVal}
          </span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: "#4a5568" }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: "#dbeafe", display: "inline-block", flexShrink: 0 }} />
            Recorrentes
          </span>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#1a2e1a", fontFamily: "'DM Mono', monospace" }}>
            {returningVal}
          </span>
        </div>
        <div style={{
          marginTop: 4, paddingTop: 6,
          borderTop: "1px solid #f0f2f5",
          display: "flex", justifyContent: "space-between", gap: 16,
        }}>
          <span style={{ fontSize: 12, color: "#94a3b8" }}>Total no ano</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#1a2e1a", fontFamily: "'DM Mono', monospace" }}>
            {total}
          </span>
        </div>
      </div>
    </div>
  );
}

function CustomLegend() {
  return (
    <div style={{ display: "flex", gap: 16, justifyContent: "flex-end", marginBottom: 12 }}>
      <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: "#4a5568" }}>
        <span style={{ width: 10, height: 10, borderRadius: 2, background: "#90caf9", display: "inline-block" }} />
        Novos no ano
      </span>
      <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: "#4a5568" }}>
        <span style={{ width: 10, height: 10, borderRadius: 2, background: "#dbeafe", display: "inline-block" }} />
        Recorrentes
      </span>
    </div>
  );
}

function yAxisWidth(maxVal) {
  const len = String(Math.round(Math.max(maxVal, 0))).length;
  return len <= 2 ? 28 : len <= 3 ? 36 : len <= 4 ? 44 : 52;
}

export function TopicDiversityCard() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/metrics/topic-diversity")
      .then(d  => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div style={{ ...card, padding: "22px 24px 18px", flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 3 }}>
        Tópicos
      </div>
      <div style={{ fontSize: 15, fontWeight: 600, color: "#1a2e1a", marginBottom: 16 }}>
        Diversificação temática por ano
      </div>

      {loading ? (
        <div style={{ height: 230, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Spinner />
        </div>
      ) : (
        <>
          <CustomLegend />
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={data} barSize={26} margin={{ top: 6, right: 8, left: 0, bottom: 4 }}>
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
                width={yAxisWidth(Math.max(...data.map(d => (d.new || 0) + (d.returning || 0)), 0))}
                allowDecimals={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "#f0f4ff" }} />
              <Bar dataKey="returning" stackId="a" fill="#dbeafe" radius={[0, 0, 0, 0]} />
              <Bar dataKey="new"       stackId="a" fill="#90caf9" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </>
      )}
    </div>
  );
}
