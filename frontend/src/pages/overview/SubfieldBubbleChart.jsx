import { useState, useEffect, useRef } from "react";
import { apiFetch } from "../../api.js";
import { card } from "../../styles.js";
import { Spinner } from "../../components/Spinner.jsx";
import { ErrorMsg } from "../../components/ErrorMsg.jsx";

const COLORS = [
  "#2ecc71", "#4a90e2", "#e67e22", "#9b59b6",
  "#e74c3c", "#1abc9c", "#f39c12", "#e91e8c",
];

const CHART_HEIGHT  = 300;
const X_AXIS_HEIGHT = 30;
const PADDING_TOP   = 24;
const PADDING_H     = 20;
const MAX_RADIUS    = 22;
const MIN_RADIUS    = 4;

function truncate(str, max) {
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
}

export function SubfieldBubbleChart() {
  const [data, setData]                     = useState(null);
  const [loading, setLoading]               = useState(true);
  const [error, setError]                   = useState(null);
  const [containerWidth, setContainerWidth] = useState(800);
  const [tooltip, setTooltip]               = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    apiFetch("/api/metrics/subfield-timeline")
      .then(d  => { setData(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(entries => {
      setContainerWidth(entries[0].contentRect.width);
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [data]);

  if (loading) return <div style={{ ...card, padding: "20px 24px" }}><Spinner /></div>;
  if (error)   return <ErrorMsg message={error} />;

  const { subfields, series } = data;

  const allYears  = series.flatMap(s => s.data.map(d => d.year));
  const minYear   = Math.min(...allYears);
  const maxYear   = Math.max(...allYears);
  const yearCount = maxYear - minYear + 1;
  const years     = Array.from({ length: yearCount }, (_, i) => minYear + i);

  const allCounts = series.flatMap(s => s.data.map(d => d.count));
  const maxCount  = Math.max(...allCounts);

  const svgHeight  = PADDING_TOP + CHART_HEIGHT + X_AXIS_HEIGHT;
  const chartLeft  = PADDING_H;
  const chartRight = containerWidth - PADDING_H;
  const chartWidth = chartRight - chartLeft;

  const xForYear  = yr    => chartLeft + ((yr - minYear) + 0.5) * (chartWidth / yearCount);
  // higher count → smaller SVG y → higher on screen
  const yForCount = count => PADDING_TOP + CHART_HEIGHT * (1 - count / maxCount);
  const radius    = count => MIN_RADIUS + (MAX_RADIUS - MIN_RADIUS) * Math.sqrt(count / maxCount);

  return (
    <div style={{ ...card, padding: "22px 24px 18px" }}>
      <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 3 }}>
        Tópicos
      </div>
      <div style={{ fontSize: 15, fontWeight: 600, color: "#1a2e1a", marginBottom: 16 }}>
        Subcampos temáticos — gráfico de bolhas
      </div>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 16 }}>
        {subfields.map((sf, i) => (
          <span key={sf} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "#4a5568" }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: COLORS[i % COLORS.length], display: "inline-block", flexShrink: 0 }} />
            {truncate(sf, 36)}
          </span>
        ))}
      </div>

      <div ref={containerRef} style={{ position: "relative" }}>
        <svg width="100%" height={svgHeight}>

          {/* Horizontal reference lines */}
          {[0.25, 0.5, 0.75, 1].map(frac => {
            const y = yForCount(maxCount * frac);
            return (
              <line
                key={frac}
                x1={chartLeft} y1={y}
                x2={chartRight} y2={y}
                stroke="#edf0f3" strokeWidth={1} strokeDasharray="4 4"
              />
            );
          })}

          {/* Vertical grid lines + X axis labels */}
          {years.map(yr => {
            const x = xForYear(yr);
            const showLabel = yearCount <= 14 || yr % 2 === 0;
            return (
              <g key={yr}>
                <line
                  x1={x} y1={PADDING_TOP}
                  x2={x} y2={PADDING_TOP + CHART_HEIGHT}
                  stroke="#f0f2f5" strokeWidth={1}
                />
                {showLabel && (
                  <text
                    x={x}
                    y={PADDING_TOP + CHART_HEIGHT + 20}
                    textAnchor="middle"
                    fontSize={11}
                    fontFamily="Inter, sans-serif"
                    fill="#94a3b8"
                  >
                    {yr}
                  </text>
                )}
              </g>
            );
          })}

          {/* Bubbles — render smaller on top of larger to avoid hiding */}
          {series
            .flatMap((s, i) => s.data.map(pt => ({ ...pt, name: s.name, color: COLORS[i % COLORS.length] })))
            .sort((a, b) => b.count - a.count)
            .map(pt => {
              const cx = xForYear(pt.year);
              const cy = yForCount(pt.count);
              const r  = radius(pt.count);
              return (
                <circle
                  key={`${pt.name}-${pt.year}`}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={pt.color}
                  fillOpacity={0.65}
                  stroke={pt.color}
                  strokeWidth={1.5}
                  style={{ cursor: "pointer" }}
                  onMouseEnter={e => {
                    const rect = containerRef.current.getBoundingClientRect();
                    setTooltip({
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top,
                      subfield: pt.name,
                      year: pt.year,
                      count: pt.count,
                      color: pt.color,
                    });
                  }}
                  onMouseLeave={() => setTooltip(null)}
                />
              );
            })}
        </svg>

        {tooltip && (
          <div style={{
            position: "absolute",
            left: tooltip.x + 14,
            top: tooltip.y - 48,
            background: "#fff",
            border: "1px solid #e8ecf0",
            borderRadius: 8,
            padding: "8px 12px",
            fontSize: 12,
            boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
            pointerEvents: "none",
            zIndex: 20,
            whiteSpace: "nowrap",
          }}>
            <p style={{ fontWeight: 600, color: "#1a2e1a", marginBottom: 2 }}>{tooltip.subfield}</p>
            <p style={{ color: "#64748b" }}>
              <span style={{ color: "#94a3b8" }}>{tooltip.year}</span>
              {" · "}
              <span style={{ fontWeight: 700, color: tooltip.color }}>{tooltip.count}</span>
              {" artigo"}{tooltip.count !== 1 ? "s" : ""}
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
