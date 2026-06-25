import { useState, useEffect, useRef } from "react";
import cloud from "d3-cloud";
import { apiFetch } from "../../api.js";
import { Spinner } from "../../components/Spinner.jsx";

// Paleta próxima à da imagem de referência: verdes, teais, amarelo-verde, roxo, azul
const PALETTE = [
  "#1b5e20", "#2d6a4f", "#388e3c", "#26a69a", "#00796b",
  "#558b2f", "#9ccc65", "#aed581", "#4527a0", "#5e35b1",
  "#1565c0", "#0277bd", "#f9a825", "#6a4c93", "#2e7d32",
  "#43a047", "#00897b", "#7cb342", "#c0ca33", "#283593",
];

const HEIGHT = 400;

function scaleFontSize(value, min, max, minPx = 13, maxPx = 76) {
  if (max === min) return (minPx + maxPx) / 2;
  const logVal = Math.log(value - min + 1);
  const logMax = Math.log(max - min + 1);
  return Math.round(minPx + (maxPx - minPx) * (logVal / logMax));
}

export function WordCloudCard({ source, title }) {
  const [words, setWords]     = useState(null);
  const [layout, setLayout]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [hovered, setHovered] = useState(null);
  const [width, setWidth]     = useState(0);
  const containerRef          = useRef(null);

  // Mede a largura real do container
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(entries => {
      const w = entries[0].contentRect.width;
      if (w > 0) setWidth(w);
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Busca as palavras
  useEffect(() => {
    setLoading(true);
    setError(null);
    setLayout([]);
    apiFetch(`/api/metrics/wordcloud?source=${source}&limit=60`)
      .then(d  => { setWords(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [source]);

  // Recalcula o layout sempre que as palavras ou a largura mudam
  useEffect(() => {
    if (!words || words.length === 0 || width === 0) return;

    const vals = words.map(w => w.value);
    const min  = Math.min(...vals);
    const max  = Math.max(...vals);

    cloud()
      .size([width, HEIGHT])
      .words(words.map(w => ({
        text:  w.text,
        value: w.value,
        size:  scaleFontSize(w.value, min, max),
      })))
      .padding(5)
      .rotate(() => (Math.random() < 0.25 ? 90 : 0))
      .font("Inter, sans-serif")
      .fontSize(d => d.size)
      .on("end", placed => setLayout(placed))
      .start();
  }, [words, width]);

  return (
    <div style={{
      background: "#fff",
      borderRadius: 12,
      border: "1px solid #e8ecf0",
      boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
      padding: "18px 22px",
    }}>
      <div style={{ marginBottom: 10 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: "#374151" }}>{title}</span>
      </div>

      {loading && (
        <div style={{ display: "flex", justifyContent: "center", padding: "40px 0" }}>
          <Spinner />
        </div>
      )}

      {error && (
        <div style={{ color: "#ef4444", fontSize: 13, padding: "20px 0" }}>{error}</div>
      )}

      {/* Container medido pelo ResizeObserver; SVG fica visível só quando há layout */}
      <div ref={containerRef}>
        {!loading && !error && (
          <svg
            width="100%"
            height={layout.length > 0 ? HEIGHT : 0}
            style={{ display: "block", transition: "height 0.2s" }}
          >
            <g transform={`translate(${width / 2},${HEIGHT / 2})`}>
              {layout.map((word, i) => {
                const isHov = hovered === word.text;
                return (
                  <text
                    key={word.text}
                    textAnchor="middle"
                    onMouseEnter={() => setHovered(word.text)}
                    onMouseLeave={() => setHovered(null)}
                    style={{
                      fontSize:   word.size,
                      fontFamily: "Inter, sans-serif",
                      fontWeight: word.size >= 40 ? 700 : word.size >= 24 ? 600 : 500,
                      fill:       isHov ? "#1b4332" : PALETTE[i % PALETTE.length],
                      opacity:    hovered && !isHov ? 0.25 : 1,
                      cursor:     "default",
                      transition: "opacity 0.15s, fill 0.15s",
                      userSelect: "none",
                    }}
                    transform={`translate(${word.x},${word.y})rotate(${word.rotate})`}
                  >
                    {word.text}
                  </text>
                );
              })}
            </g>
          </svg>
        )}
      </div>
    </div>
  );
}
