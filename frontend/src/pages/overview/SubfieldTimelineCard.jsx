import { useState, useEffect, useRef } from "react";
import { apiFetch } from "../../api.js";
import { card } from "../../styles.js";
import { Spinner } from "../../components/Spinner.jsx";
import { ErrorMsg } from "../../components/ErrorMsg.jsx";

const COLORS = [
  "#2ecc71",
  "#4a90e2",
  "#e67e22",
  "#9b59b6",
  "#e74c3c",
  "#1abc9c",
  "#f39c12",
  "#e91e8c",
];

const ROW_HEIGHT    = 46;
const BAR_HEIGHT    = 24;
const Y_AXIS_WIDTH  = 248;
const X_AXIS_HEIGHT = 30;
const PADDING_TOP   = 12;
const PADDING_RIGHT = 16;


function truncate(str, max) {
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
}

export function SubfieldTimelineCard() {
  const [data, setData]             = useState(null);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const [containerWidth, setContainerWidth] = useState(800);
  const [tooltip, setTooltip]       = useState(null);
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
  const n = subfields.length;

  const allYears  = series.flatMap(s => s.data.map(d => d.year));
  const minYear   = Math.min(...allYears);
  const maxYear   = Math.max(...allYears);
  const yearCount = maxYear - minYear + 1;
  const years     = Array.from({ length: yearCount }, (_, i) => minYear + i);

  const chartAreaWidth = Math.max(containerWidth - Y_AXIS_WIDTH - PADDING_RIGHT, 1);
  const barWidth       = chartAreaWidth / yearCount;
  const svgHeight      = PADDING_TOP + n * ROW_HEIGHT + X_AXIS_HEIGHT;

  const xForYear = yr => Y_AXIS_WIDTH + ((yr - minYear) / yearCount) * chartAreaWidth;
  const barY     = i  => PADDING_TOP + i * ROW_HEIGHT + (ROW_HEIGHT - BAR_HEIGHT) / 2;

  return (
    <div style={{ ...card, padding: "22px 24px 18px" }}>
      <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 3 }}>
        Tópicos
      </div>
      <div style={{ fontSize: 15, fontWeight: 600, color: "#1a2e1a", marginBottom: 16 }}>
        Cronologia dos subcampos temáticos
      </div>

      <div ref={containerRef} style={{ position: "relative" }}>
        <svg width="100%" height={svgHeight}>

          {/* Alternating row backgrounds */}
          {subfields.map((_, i) => i % 2 === 1 && (
            <rect
              key={i}
              x={0}
              y={PADDING_TOP + i * ROW_HEIGHT}
              width="100%"
              height={ROW_HEIGHT}
              fill="#f9fafb"
            />
          ))}

          {/* Vertical grid lines + X axis labels */}
          {years.map((yr, j) => {
            const x = xForYear(yr);
            const showLabel = yearCount <= 14 || yr % 2 === 0;
            return (
              <g key={yr}>
                <line
                  x1={x} y1={PADDING_TOP}
                  x2={x} y2={PADDING_TOP + n * ROW_HEIGHT}
                  stroke="#e8ecf0" strokeWidth={1}
                />
                {showLabel && (
                  <text
                    x={x + barWidth / 2}
                    y={PADDING_TOP + n * ROW_HEIGHT + 20}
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

          {/* Y axis labels */}
          {subfields.map((sf, i) => (
            <text
              key={sf}
              x={Y_AXIS_WIDTH - 10}
              y={barY(i) + BAR_HEIGHT / 2}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize={11}
              fontFamily="Inter, sans-serif"
              fill="#374151"
            >
              {truncate(sf, 34)}
            </text>
          ))}

          {/* Bars */}
          {series.map((s, i) => {
            const color = COLORS[i % COLORS.length];
            return s.data.map(pt => {
              const x = xForYear(pt.year);
              const y = barY(i);
              // +1 to close sub-pixel gaps between consecutive bars
              const w = barWidth + 1;
              return (
                <rect
                  key={`${i}-${pt.year}`}
                  x={x}
                  y={y}
                  width={w}
                  height={BAR_HEIGHT}
                  fill={color}
                  style={{ cursor: "pointer" }}
                  onMouseEnter={e => {
                    const rect = containerRef.current.getBoundingClientRect();
                    setTooltip({
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top,
                      subfield: s.name,
                      year: pt.year,
                      count: pt.count,
                      color,
                    });
                  }}
                  onMouseLeave={() => setTooltip(null)}
                />
              );
            });
          })}
        </svg>

        {/* Tooltip */}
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
