import { useState, useEffect, useCallback } from "react";
import { ComposableMap, Geographies, Geography, Line, Marker, ZoomableGroup } from "react-simple-maps";
import { apiFetch } from "../../api.js";
import { card } from "../../styles.js";
import { Spinner } from "../../components/Spinner.jsx";
import { ErrorMsg } from "../../components/ErrorMsg.jsx";

import { ISO_NUMERIC, CENTROIDS } from "./mapConstants.js";

const GEO_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

// Interpola de claro (#d5f5e3) para escuro (#1b4332) usando escala sqrt
function choroplethColor(count, max) {
  if (!count) return "#e8ecf0";
  const t = Math.sqrt(count / max);
  const r = Math.round(224 + (27  - 224) * t);
  const g = Math.round(242 + (67  - 242) * t);
  const b = Math.round(238 + (50  - 238) * t);
  return `rgb(${r},${g},${b})`;
}

const DEFAULT_CENTER = [10, 5];
const DEFAULT_ZOOM   = 1;
const MIN_ZOOM = 1;
const MAX_ZOOM = 10;

export function CountryMapCard() {
  const [data, setData]             = useState(null);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const [selected, setSelected]     = useState(null); // código numérico ISO 3 dígitos
  const [hovered, setHovered]       = useState(null); // código numérico ISO 3 dígitos
  const [showNetwork, setShowNetwork] = useState(false);
  const [zoom, setZoom]             = useState(DEFAULT_ZOOM);
  const [center, setCenter]         = useState(DEFAULT_CENTER);

  const handleMoveEnd = useCallback(({ coordinates, zoom }) => {
    setCenter(coordinates);
    setZoom(zoom);
  }, []);

  const handleZoomIn  = () => setZoom(z => Math.min(z * 2, MAX_ZOOM));
  const handleZoomOut = () => setZoom(z => Math.max(z / 2, MIN_ZOOM));
  const handleReset   = () => { setZoom(DEFAULT_ZOOM); setCenter(DEFAULT_CENTER); };

  useEffect(() => {
    apiFetch("/api/metrics/countries")
      .then(d => { setData(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, []);

  if (loading) return <div style={{ ...card, padding: "20px 24px" }}><Spinner /></div>;
  if (error)   return <ErrorMsg message={error} />;

  const maxCount = Math.max(...data.countries.map(c => c.article_count), 1);

  // Monta lookup: códigoNumérico → entrada do país
  const byNumeric = {};
  for (const c of data.countries) {
    const num = ISO_NUMERIC[c.country_code];
    if (num) byNumeric[num] = c;
  }

  const selectedData = selected ? byNumeric[selected] : null;
  const hoveredData  = hovered  ? byNumeric[hovered]  : null;
  const displayData  = hoveredData || selectedData;

  // Pré-calcula o peso de colaboração por país para dimensionar os nós
  const links = data.links || [];
  const maxLinkCount = Math.max(...links.map(l => l.count), 1);
  const collabWeight = {}; // alpha-2 → soma dos contadores de links
  for (const link of links) {
    collabWeight[link.source] = (collabWeight[link.source] || 0) + link.count;
    collabWeight[link.target] = (collabWeight[link.target] || 0) + link.count;
  }
  const maxWeight = Math.max(...Object.values(collabWeight), 1);

  // Países que possuem centroide e ao menos um link de colaboração
  const networkCountries = Object.keys(collabWeight).filter(cc => CENTROIDS[cc]);

  return (
    <div style={{ ...card, padding: "20px 24px" }}>
      <div style={{ fontSize: 14, fontWeight: 600, color: "#1a2e1a", marginBottom: 2 }}>
        Participação por país
      </div>
      <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 16 }}>
        Publicações por país · clique em um país para ver as principais instituições
      </div>

      <div style={{ position: "relative" }}>
        {/* Mapa — largura total */}
        <div style={{ position: "relative" }}>
          <ComposableMap
            projection="geoEqualEarth"
            projectionConfig={{ scale: 175, center: [10, 5] }}
            style={{ width: "100%", height: 520 }}
          >
            <ZoomableGroup
              zoom={zoom}
              center={center}
              onMoveEnd={handleMoveEnd}
              minZoom={MIN_ZOOM}
              maxZoom={MAX_ZOOM}
            >
            <Geographies geography={GEO_URL}>
              {({ geographies }) =>
                geographies.map(geo => {
                  const numKey     = String(geo.id).padStart(3, "0");
                  const countryEntry = byNumeric[numKey];
                  const count      = countryEntry?.article_count ?? 0;
                  const isSelected = selected === numKey;
                  const isHovered  = hovered  === numKey;

                  const fill = isSelected
                    ? "#0d2b1f"
                    : isHovered && countryEntry
                      ? "#2ecc71"
                      : choroplethColor(count, maxCount);

                  return (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      fill={fill}
                      stroke="#fff"
                      strokeWidth={0.5}
                      style={{
                        default: { outline: "none", cursor: countryEntry ? "pointer" : "default" },
                        hover:   { outline: "none" },
                        pressed: { outline: "none" },
                      }}
                      onClick={() => {
                        if (!countryEntry) return;
                        setSelected(prev => prev === numKey ? null : numKey);
                      }}
                      onMouseEnter={() => { if (countryEntry) setHovered(numKey); }}
                      onMouseLeave={() => setHovered(null)}
                    />
                  );
                })
              }
            </Geographies>

            {/* Overlay da rede de colaboração */}
            {showNetwork && (<>
              {/* Arestas */}
              {links.map((link, i) => {
                const fromCoords = CENTROIDS[link.source];
                const toCoords   = CENTROIDS[link.target];
                if (!fromCoords || !toCoords) return null;
                const opacity = 0.12 + 0.55 * (link.count / maxLinkCount);
                const strokeW = 0.4 + 1.6 * (link.count / maxLinkCount);
                return (
                  <Line
                    key={i}
                    from={fromCoords}
                    to={toCoords}
                    stroke="#2ecc71"
                    strokeWidth={strokeW}
                    strokeOpacity={opacity}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Nós */}
              {networkCountries.map(cc => {
                const coords = CENTROIDS[cc];
                const weight = collabWeight[cc] || 0;
                const r = 2 + 6 * Math.sqrt(weight / maxWeight);
                return (
                  <Marker key={cc} coordinates={coords}>
                    <circle
                      r={r}
                      fill="#2ecc71"
                      fillOpacity={0.75}
                      stroke="#fff"
                      strokeWidth={0.6}
                    />
                  </Marker>
                );
              })}
            </>)}
            </ZoomableGroup>
          </ComposableMap>

          {/* Controles de zoom */}
          <div style={{
            position: "absolute", bottom: 36, left: 12,
            display: "flex", flexDirection: "column", gap: 4,
          }}>
            {[
              { label: "+", action: handleZoomIn,  title: "Zoom in"  },
              { label: "−", action: handleZoomOut, title: "Zoom out" },
              { label: "⌂", action: handleReset,   title: "Resetar"  },
            ].map(({ label, action, title }) => (
              <button
                key={label}
                onClick={action}
                title={title}
                style={{
                  width: 28, height: 28,
                  border: "1px solid #e0e5ea", borderRadius: 6,
                  background: "#fff", color: "#4a5568",
                  fontSize: 14, lineHeight: 1,
                  cursor: "pointer", display: "flex",
                  alignItems: "center", justifyContent: "center",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "#2ecc71"; e.currentTarget.style.color = "#27ae60"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "#e0e5ea"; e.currentTarget.style.color = "#4a5568"; }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Legenda + barra de status + toggle da rede */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: -6, paddingRight: 4 }}>
            <div style={{ height: 22, display: "flex", alignItems: "center" }}>
              {displayData ? (
                <span style={{ fontSize: 12, color: "#4a5568" }}>
                  <strong>{displayData.country_name}</strong>
                  {" · "}
                  {displayData.article_count.toLocaleString()} publicaç{displayData.article_count !== 1 ? "ões" : "ão"}
                  {hoveredData && !selected && (
                    <span style={{ color: "#94a3b8", marginLeft: 8 }}>— clique para explorar</span>
                  )}
                </span>
              ) : (
                <span style={{ fontSize: 11, color: "#c4cdd6", fontStyle: "italic" }}>
                  Passe o mouse para visualizar · clique para selecionar
                </span>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
              {/* Toggle da rede de colaboração */}
              <button
                onClick={() => setShowNetwork(v => !v)}
                style={{
                  display: "flex", alignItems: "center", gap: 5,
                  padding: "3px 10px", borderRadius: 20,
                  border: `1px solid ${showNetwork ? "#2ecc71" : "#e0e5ea"}`,
                  background: showNetwork ? "#eafaf1" : "#fff",
                  color: showNetwork ? "#27ae60" : "#94a3b8",
                  fontSize: 11, cursor: "pointer", fontWeight: showNetwork ? 600 : 400,
                  transition: "all 0.15s",
                }}
              >
                <svg width="11" height="11" viewBox="0 0 11 11" fill="none" style={{ flexShrink: 0 }}>
                  <circle cx="2" cy="5.5" r="1.8" fill={showNetwork ? "#2ecc71" : "#c4cdd6"} />
                  <circle cx="9" cy="2"   r="1.8" fill={showNetwork ? "#2ecc71" : "#c4cdd6"} />
                  <circle cx="9" cy="9"   r="1.8" fill={showNetwork ? "#2ecc71" : "#c4cdd6"} />
                  <line x1="2" y1="5.5" x2="9" y2="2"   stroke={showNetwork ? "#2ecc71" : "#c4cdd6"} strokeWidth="1" />
                  <line x1="2" y1="5.5" x2="9" y2="9"   stroke={showNetwork ? "#2ecc71" : "#c4cdd6"} strokeWidth="1" />
                  <line x1="9" y1="2"   x2="9" y2="9"   stroke={showNetwork ? "#2ecc71" : "#c4cdd6"} strokeWidth="1" />
                </svg>
                Rede de colaboração
              </button>

              {/* Legenda da escala de cores */}
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 10, color: "#94a3b8" }}>Menos</span>
                <div style={{
                  width: 100, height: 7, borderRadius: 4,
                  background: "linear-gradient(to right, #d5f5e3, #1b4332)",
                }} />
                <span style={{ fontSize: 10, color: "#94a3b8" }}>Mais</span>
              </div>
            </div>
          </div>
        </div>

        {/* Painel de detalhes — overlay flutuante, canto superior direito */}
        {selectedData && (
          <div style={{
            position: "absolute", top: 12, right: 12,
            width: 220,
            background: "rgba(255,255,255,0.96)",
            backdropFilter: "blur(6px)",
            borderRadius: 12, border: "1px solid #e8ecf0",
            boxShadow: "0 4px 20px rgba(0,0,0,0.10)",
            padding: "14px 16px",
            display: "flex", flexDirection: "column", gap: 10,
            zIndex: 10,
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#1a2e1a" }}>
                  {selectedData.country_name}
                </div>
                <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 1 }}>
                  {selectedData.article_count.toLocaleString()} publicaç{selectedData.article_count !== 1 ? "ões" : "ão"}
                </div>
              </div>
              <button
                onClick={() => setSelected(null)}
                style={{
                  width: 22, height: 22, borderRadius: "50%", flexShrink: 0,
                  border: "1px solid #e0e5ea", background: "#fff",
                  color: "#94a3b8", fontSize: 13, cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  lineHeight: 1, padding: 0,
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "#2ecc71"; e.currentTarget.style.color = "#27ae60"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "#e0e5ea"; e.currentTarget.style.color = "#94a3b8"; }}
              >×</button>
            </div>

            <div style={{ fontSize: 10, fontWeight: 700, color: "#2ecc71", textTransform: "uppercase", letterSpacing: "0.08em" }}>
              Principais instituições
            </div>

            {selectedData.top_institutions.length === 0 ? (
              <div style={{ fontSize: 12, color: "#c4cdd6", fontStyle: "italic" }}>Sem dados de instituição</div>
            ) : (
              selectedData.top_institutions.map((inst, i) => (
                <div key={i} style={{
                  display: "flex", alignItems: "flex-start", gap: 8,
                  padding: "7px 9px", borderRadius: 8,
                  background: "#fafbfc", border: "1px solid #f0f2f5",
                }}>
                  <span style={{
                    width: 18, height: 18, borderRadius: "50%", flexShrink: 0,
                    background: "#e0e5ea", color: "#94a3b8",
                    fontSize: 10, fontWeight: 700,
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>{i + 1}</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{
                      fontSize: 11, fontWeight: 500, color: "#1a2e1a", lineHeight: 1.35,
                      whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 158,
                    }}>{inst.name}</div>
                    <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 1, fontFamily: "'DM Mono', monospace" }}>
                      {inst.article_count} artigo{inst.article_count !== 1 ? "s" : ""}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
