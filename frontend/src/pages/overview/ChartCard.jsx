import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { card } from "../../styles.js";

function SimpleTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "#fff", border: "1px solid #e8ecf0",
      borderRadius: 10, padding: "8px 14px",
      boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
    }}>
      <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 3 }}>{label}</div>
      <div style={{ fontSize: 15, fontWeight: 700, color: "#1a2e1a" }}>
        {payload[0].value.toLocaleString()}
      </div>
    </div>
  );
}

function StackedTooltip({ active, payload, label, stacks }) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((s, p) => s + (p.value ?? 0), 0);
  const stackMap = Object.fromEntries(stacks.map(s => [s.key, s]));
  return (
    <div style={{
      background: "#fff", border: "1px solid #e8ecf0",
      borderRadius: 10, padding: "10px 14px",
      boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
    }}>
      <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 7 }}>{label}</div>
      {payload.map(p => (
        <div key={p.dataKey} style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 4 }}>
          <div style={{ width: 8, height: 8, borderRadius: 2, background: p.fill, flexShrink: 0 }} />
          <span style={{ fontSize: 12, color: "#4a5568", flex: 1 }}>
            {stackMap[p.dataKey]?.label ?? p.dataKey}
          </span>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#1a2e1a" }}>
            {p.value.toLocaleString()}
          </span>
        </div>
      ))}
      <div style={{ borderTop: "1px solid #f0f2f5", marginTop: 5, paddingTop: 5, display: "flex", justifyContent: "space-between" }}>
        <span style={{ fontSize: 12, color: "#94a3b8" }}>Total</span>
        <span style={{ fontSize: 13, fontWeight: 700, color: "#1a2e1a" }}>{total.toLocaleString()}</span>
      </div>
    </div>
  );
}

function yAxisWidth(maxVal) {
  const len = String(Math.round(Math.max(maxVal, 0))).length;
  return len <= 2 ? 28 : len <= 3 ? 36 : len <= 4 ? 44 : 52;
}

export function ChartCard({ title, subtitle, data, color = "#a9dfbf", type = "bar", dataKey = "count", stacks }) {
  const maxVal = data?.length
    ? stacks
      ? Math.max(...data.map(d => stacks.reduce((s, st) => s + (d[st.key] ?? 0), 0)))
      : Math.max(...data.map(d => d[dataKey] ?? 0))
    : 0;
  const yw = yAxisWidth(maxVal);

  return (
    <div style={{ ...card, padding: "22px 24px 18px", flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 3 }}>{subtitle}</div>
      <div style={{ fontSize: 15, fontWeight: 600, color: "#1a2e1a", marginBottom: stacks ? 12 : 20 }}>{title}</div>

      {stacks && (
        <div style={{ display: "flex", gap: 14, marginBottom: 14 }}>
          {stacks.map(s => (
            <div key={s.key} style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <div style={{ width: 10, height: 10, borderRadius: 2, background: s.color }} />
              <span style={{ fontSize: 11, color: "#4a5568" }}>{s.label}</span>
            </div>
          ))}
        </div>
      )}

      <ResponsiveContainer width="100%" height={210}>
        {type === "line" ? (
          <LineChart data={data} margin={{ top: 6, right: 8, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f5" vertical={false} />
            <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} tickMargin={8} />
            <YAxis tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={yw} />
            <Tooltip content={<SimpleTooltip />} cursor={{ stroke: "#e8ecf0", strokeWidth: 1 }} />
            <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={3}
              dot={{ r: 4, fill: color, strokeWidth: 0 }}
              activeDot={{ r: 6, fill: color, stroke: "#fff", strokeWidth: 2 }}
            />
          </LineChart>
        ) : stacks ? (
          <BarChart data={data} barSize={26} margin={{ top: 6, right: 8, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f5" vertical={false} />
            <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} tickMargin={8} />
            <YAxis tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={yw} />
            <Tooltip content={<StackedTooltip stacks={stacks} />} cursor={{ fill: "#f0f9f7" }} />
            {stacks.map((s, i) => (
              <Bar key={s.key} dataKey={s.key} fill={s.color} stackId="a"
                radius={i === stacks.length - 1 ? [5, 5, 0, 0] : [0, 0, 0, 0]}
              />
            ))}
          </BarChart>
        ) : (
          <BarChart data={data} barSize={26} margin={{ top: 6, right: 8, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f5" vertical={false} />
            <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} tickMargin={8} />
            <YAxis tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={yw} />
            <Tooltip content={<SimpleTooltip />} cursor={{ fill: "#f0f9f7" }} />
            <Bar dataKey={dataKey} fill={color} radius={[5, 5, 0, 0]} />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
