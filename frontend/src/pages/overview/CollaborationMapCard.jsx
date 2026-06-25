import { useState, useEffect, useCallback } from "react";
import { ComposableMap, Geographies, Geography, Line, Marker, ZoomableGroup } from "react-simple-maps";
import { apiFetch } from "../../api.js";
import { card } from "../../styles.js";
import { Spinner } from "../../components/Spinner.jsx";
import { ErrorMsg } from "../../components/ErrorMsg.jsx";
import { CENTROIDS, ISO_NUMERIC } from "./mapConstants.js";

const GEO_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

const DEFAULT_CENTER = [10, 5];
const DEFAULT_ZOOM   = 1;
const MIN_ZOOM = 1;
const MAX_ZOOM = 10;

export function CollaborationMapCard() {
  const [data, setData]           = useState(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [selectedCC, setSelectedCC] = useState(null); // código alpha-2 selecionado
  const [hoveredCC, setHoveredCC]   = useState(null); // código alpha-2 sob hover
  const [zoom, setZoom]           = useState(DEFAULT_ZOOM);
  const [center, setCenter]       = useState(DEFAULT_CENTER);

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

  // Monta lookup reverso numérico → alpha-2 uma única vez
  const NUMERIC_TO_CC = Object.fromEntries(
    Object.entries(ISO_NUMERIC).map(([cc, num]) => [num, cc])
  );

  const links = data.links || [];
  const maxLinkCount = Math.max(...links.map(l => l.count), 1);

  // Peso total de colaboração por país (soma dos links)
  const collabWeight = {};
  for (const link of links) {
    collabWeight[link.source] = (collabWeight[link.source] || 0) + link.count;
    collabWeight[link.target] = (collabWeight[link.target] || 0) + link.count;
  }
  const maxWeight = Math.max(...Object.values(collabWeight), 1);
  const networkCountries = Object.keys(collabWeight).filter(cc => CENTROIDS[cc]);

  // Lookup de nome de país por código alpha-2
  const countryNames = {};
  for (const c of data.countries) countryNames[c.country_code] = c.country_name;

  // Códigos alpha-2 ativos (usados para destacar países no mapa)
  const activeCCs = new Set(networkCountries);

  // Top colaborações do país selecionado
  const selectedLinks = selectedCC
    ? links
        .filter(l => l.source === selectedCC || l.target === selectedCC)
        .map(l => ({
          partner: l.source === selectedCC ? l.target : l.source,
          count: l.count,
        }))
        .slice(0, 10)
    : [];

  const selectedName = selectedCC ? (countryNames[selectedCC] || selectedCC) : null;

  return (
    <div style={{ ...card, padding: "20px 24px" }}>
      <div style={{ fontSize: 14, fontWeight: 600, color: "#1a2e1a", marginBottom: 2 }}>
        Rede de colaboração
      </div>
      <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 16 }}>
        Co-autorias entre países · clique em um nó para explorar colaborações
      </div>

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
          {/* Geografia base — tons neutros */}
          <Geographies geography={GEO_URL}>
            {({ geographies }) =>
              geographies.map(geo => {
                const numKey = String(geo.id).padStart(3, "0");
                const cc = NUMERIC_TO_CC[numKey];

                const isSelected = cc === selectedCC;
                const isHovered  = cc === hoveredCC;
                const isActive   = cc && activeCCs.has(cc);

                const fill = isSelected
                  ? "#a9dfbf"
                  : isHovered && isActive
                    ? "#d5f5e3"
                    : isActive
                      ? "#f0f7f6"
                      : "#eef0f2";

                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill={fill}
                    stroke="#fff"
                    strokeWidth={0.5}
                    style={{
                      default: { outline: "none" },
                      hover:   { outline: "none" },
                      pressed: { outline: "none" },
                    }}
                    onMouseEnter={() => { if (isActive) setHoveredCC(cc); }}
                    onMouseLeave={() => setHoveredCC(null)}
                  />
                );
              })
            }
          </Geographies>

          {/* Arestas */}
          {links.map((link, i) => {
            const from = CENTROIDS[link.source];
            const to   = CENTROIDS[link.target];
            if (!from || !to) return null;

            const isRelated = selectedCC &&
              (link.source === selectedCC || link.target === selectedCC);
            const opacity = selectedCC
              ? (isRelated ? 0.85 : 0.06)
              : (0.12 + 0.5 * (link.count / maxLinkCount));
            const strokeW = selectedCC
              ? (isRelated ? 1 + 2 * (link.count / maxLinkCount) : 0.3)
              : (0.4 + 1.6 * (link.count / maxLinkCount));

            return (
              <Line
                key={i}
                from={from}
                to={to}
                stroke={isRelated ? "#27ae60" : "#2ecc71"}
                strokeWidth={strokeW}
                strokeOpacity={opacity}
                strokeLinecap="round"
              />
            );
          })}

          {/* Nós */}
          {networkCountries.map(cc => {
            const coords  = CENTROIDS[cc];
            const weight  = collabWeight[cc] || 0;
            const r       = 2.5 + 6 * Math.sqrt(weight / maxWeight);
            const isSelected = cc === selectedCC;
            const isHovered  = cc === hoveredCC;

            return (
              <Marker
                key={cc}
                coordinates={coords}
                onClick={() => setSelectedCC(prev => prev === cc ? null : cc)}
                onMouseEnter={() => setHoveredCC(cc)}
                onMouseLeave={() => setHoveredCC(null)}
              >
                <circle
                  r={isSelected ? r + 2 : r}
                  fill={isSelected ? "#27ae60" : isHovered ? "#58d68d" : "#2ecc71"}
                  fillOpacity={selectedCC && !isSelected ? 0.4 : 0.85}
                  stroke="#fff"
                  strokeWidth={isSelected ? 1.5 : 0.6}
                  style={{ cursor: "pointer", transition: "r 0.15s" }}
                />
              </Marker>
            );
          })}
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

        {/* Overlay — principais colaborações do país selecionado */}
        {selectedCC && (
          <div style={{
            position: "absolute", top: 12, right: 12,
            width: 230,
            background: "rgba(255,255,255,0.96)",
            backdropFilter: "blur(6px)",
            borderRadius: 12, border: "1px solid #e8ecf0",
            boxShadow: "0 4px 20px rgba(0,0,0,0.10)",
            padding: "14px 16px",
            display: "flex", flexDirection: "column", gap: 10,
            zIndex: 10,
          }}>
            {/* Cabeçalho do overlay */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#1a2e1a" }}>
                  {selectedName}
                </div>
                <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 1 }}>
                  {selectedLinks.length} parceiros de colaboração
                </div>
              </div>
              <button
                onClick={() => setSelectedCC(null)}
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
              Colaborações mais frequentes
            </div>

            {/* Lista de colaborações com mini barras proporcionais */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {selectedLinks.map((item, i) => {
                const partnerName = countryNames[item.partner] || item.partner;
                const barPct = Math.round((item.count / selectedLinks[0].count) * 100);
                return (
                  <div key={item.partner} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                        <span style={{
                          fontSize: 10, fontWeight: 700, color: "#94a3b8",
                          width: 14, textAlign: "right", flexShrink: 0,
                        }}>{i + 1}</span>
                        <span style={{
                          fontSize: 12, fontWeight: 500, color: "#1a2e1a",
                          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                          maxWidth: 138,
                        }}>{partnerName}</span>
                      </div>
                      <span style={{
                        fontSize: 11, fontFamily: "'DM Mono', monospace",
                        color: "#4a5568", fontWeight: 600, flexShrink: 0, marginLeft: 4,
                      }}>{item.count}</span>
                    </div>
                    <div style={{ marginLeft: 20, height: 4, borderRadius: 99, background: "#f0f2f5", overflow: "hidden" }}>
                      <div style={{
                        height: "100%", borderRadius: 99,
                        width: `${barPct}%`,
                        background: "#2ecc71",
                      }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Barra de status */}
        <div style={{ marginTop: -4, height: 22, display: "flex", alignItems: "center" }}>
          {hoveredCC && !selectedCC ? (
            <span style={{ fontSize: 12, color: "#4a5568" }}>
              <strong>{countryNames[hoveredCC] || hoveredCC}</strong>
              <span style={{ color: "#94a3b8", marginLeft: 6 }}>
                — {collabWeight[hoveredCC] ?? 0} colaborações · clique para explorar
              </span>
            </span>
          ) : !selectedCC ? (
            <span style={{ fontSize: 11, color: "#c4cdd6", fontStyle: "italic" }}>
              Passe o mouse para visualizar · clique em um nó para explorar
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
