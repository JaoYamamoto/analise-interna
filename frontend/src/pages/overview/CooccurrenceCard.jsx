import { useState } from "react";
import { card } from "../../styles.js";

// ── Mock data ─────────────────────────────────────────────────────────────────

const MOCK_DATA = {
  "2017": {
    nodes: [
      { id: "cobertura",     label: "Cobertura do solo",    count: 15 },
      { id: "amazonia",      label: "Amazônia",             count: 14 },
      { id: "desmatamento",  label: "Desmatamento",         count: 12 },
      { id: "uso_terra",     label: "Uso da terra",         count: 11 },
      { id: "sensoriamento", label: "Sensoriamento remoto", count: 10 },
      { id: "cerrado",       label: "Cerrado",              count:  8 },
      { id: "ndvi",          label: "NDVI",                 count:  7 },
      { id: "pastagem",      label: "Pastagem",             count:  6 },
    ],
    edges: [
      { source: "cobertura",     target: "amazonia",      weight: 11 },
      { source: "cobertura",     target: "desmatamento",  weight: 10 },
      { source: "cobertura",     target: "uso_terra",     weight:  9 },
      { source: "cobertura",     target: "sensoriamento", weight:  8 },
      { source: "amazonia",      target: "desmatamento",  weight:  9 },
      { source: "desmatamento",  target: "cerrado",       weight:  5 },
      { source: "sensoriamento", target: "ndvi",          weight:  6 },
      { source: "uso_terra",     target: "pastagem",      weight:  5 },
      { source: "uso_terra",     target: "cerrado",       weight:  4 },
      { source: "amazonia",      target: "cerrado",       weight:  4 },
    ],
  },
  "2018": {
    nodes: [
      { id: "cobertura",    label: "Cobertura do solo",    count: 20 },
      { id: "amazonia",     label: "Amazônia",             count: 18 },
      { id: "desmatamento", label: "Desmatamento",         count: 16 },
      { id: "uso_terra",    label: "Uso da terra",         count: 15 },
      { id: "sensoriamento",label: "Sensoriamento remoto", count: 13 },
      { id: "cerrado",      label: "Cerrado",              count: 11 },
      { id: "carbono",      label: "Estoques de carbono",  count:  9 },
      { id: "ecossistemas", label: "Serv. ecossistêmicos", count:  8 },
      { id: "areas_prot",   label: "Áreas protegidas",     count:  7 },
      { id: "pastagem",     label: "Pastagem",             count:  8 },
    ],
    edges: [
      { source: "cobertura",    target: "amazonia",      weight: 14 },
      { source: "cobertura",    target: "desmatamento",  weight: 13 },
      { source: "cobertura",    target: "uso_terra",     weight: 12 },
      { source: "cobertura",    target: "sensoriamento", weight: 10 },
      { source: "amazonia",     target: "desmatamento",  weight: 12 },
      { source: "amazonia",     target: "carbono",       weight:  8 },
      { source: "amazonia",     target: "areas_prot",    weight:  5 },
      { source: "carbono",      target: "ecossistemas",  weight:  6 },
      { source: "desmatamento", target: "areas_prot",    weight:  5 },
      { source: "desmatamento", target: "cerrado",       weight:  6 },
      { source: "uso_terra",    target: "pastagem",      weight:  7 },
      { source: "cobertura",    target: "carbono",       weight:  7 },
    ],
  },
  "2019": {
    nodes: [
      { id: "cobertura",      label: "Cobertura do solo",    count: 26 },
      { id: "amazonia",       label: "Amazônia",             count: 23 },
      { id: "desmatamento",   label: "Desmatamento",         count: 21 },
      { id: "uso_terra",      label: "Uso da terra",         count: 19 },
      { id: "sensoriamento",  label: "Sensoriamento remoto", count: 17 },
      { id: "cerrado",        label: "Cerrado",              count: 14 },
      { id: "carbono",        label: "Estoques de carbono",  count: 12 },
      { id: "biodiversidade", label: "Biodiversidade",       count: 12 },
      { id: "ecossistemas",   label: "Serv. ecossistêmicos", count: 11 },
      { id: "mata_atlantica", label: "Mata Atlântica",       count: 10 },
      { id: "incendios",      label: "Incêndios",            count:  9 },
    ],
    edges: [
      { source: "cobertura",      target: "amazonia",       weight: 18 },
      { source: "cobertura",      target: "desmatamento",   weight: 17 },
      { source: "cobertura",      target: "uso_terra",      weight: 15 },
      { source: "cobertura",      target: "sensoriamento",  weight: 13 },
      { source: "amazonia",       target: "desmatamento",   weight: 16 },
      { source: "amazonia",       target: "carbono",        weight:  9 },
      { source: "amazonia",       target: "incendios",      weight:  7 },
      { source: "desmatamento",   target: "incendios",      weight:  6 },
      { source: "desmatamento",   target: "cerrado",        weight:  8 },
      { source: "biodiversidade", target: "mata_atlantica", weight:  8 },
      { source: "biodiversidade", target: "cobertura",      weight:  9 },
      { source: "ecossistemas",   target: "mata_atlantica", weight:  7 },
      { source: "uso_terra",      target: "cerrado",        weight:  7 },
    ],
  },
  "2020": {
    nodes: [
      { id: "cobertura",      label: "Cobertura do solo",    count: 33 },
      { id: "amazonia",       label: "Amazônia",             count: 29 },
      { id: "desmatamento",   label: "Desmatamento",         count: 27 },
      { id: "uso_terra",      label: "Uso da terra",         count: 24 },
      { id: "sensoriamento",  label: "Sensoriamento remoto", count: 21 },
      { id: "cerrado",        label: "Cerrado",              count: 18 },
      { id: "biodiversidade", label: "Biodiversidade",       count: 16 },
      { id: "mudancas_clim",  label: "Mudanças climáticas",  count: 15 },
      { id: "carbono",        label: "Estoques de carbono",  count: 15 },
      { id: "gee",            label: "Google Earth Engine",  count: 13 },
      { id: "mata_atlantica", label: "Mata Atlântica",       count: 13 },
      { id: "incendios",      label: "Incêndios",            count: 11 },
    ],
    edges: [
      { source: "cobertura",     target: "amazonia",       weight: 22 },
      { source: "cobertura",     target: "desmatamento",   weight: 21 },
      { source: "cobertura",     target: "uso_terra",      weight: 19 },
      { source: "cobertura",     target: "sensoriamento",  weight: 16 },
      { source: "amazonia",      target: "desmatamento",   weight: 20 },
      { source: "amazonia",      target: "carbono",        weight: 12 },
      { source: "amazonia",      target: "incendios",      weight:  9 },
      { source: "mudancas_clim", target: "carbono",        weight: 11 },
      { source: "mudancas_clim", target: "amazonia",       weight: 10 },
      { source: "gee",           target: "sensoriamento",  weight: 10 },
      { source: "gee",           target: "cobertura",      weight:  9 },
      { source: "biodiversidade",target: "cerrado",        weight:  9 },
      { source: "biodiversidade",target: "mata_atlantica", weight: 10 },
      { source: "cerrado",       target: "desmatamento",   weight: 11 },
    ],
  },
  "2021": {
    nodes: [
      { id: "cobertura",      label: "Cobertura do solo",     count: 41 },
      { id: "amazonia",       label: "Amazônia",              count: 35 },
      { id: "desmatamento",   label: "Desmatamento",          count: 33 },
      { id: "uso_terra",      label: "Uso da terra",          count: 30 },
      { id: "sensoriamento",  label: "Sensoriamento remoto",  count: 26 },
      { id: "cerrado",        label: "Cerrado",               count: 22 },
      { id: "biodiversidade", label: "Biodiversidade",        count: 20 },
      { id: "mudancas_clim",  label: "Mudanças climáticas",   count: 19 },
      { id: "carbono",        label: "Estoques de carbono",   count: 18 },
      { id: "restauracao",    label: "Restauração florestal", count: 16 },
      { id: "gee",            label: "Google Earth Engine",   count: 17 },
      { id: "ml",             label: "Aprendizado de máquina",count: 14 },
    ],
    edges: [
      { source: "cobertura",     target: "amazonia",       weight: 27 },
      { source: "cobertura",     target: "desmatamento",   weight: 26 },
      { source: "cobertura",     target: "uso_terra",      weight: 23 },
      { source: "cobertura",     target: "sensoriamento",  weight: 20 },
      { source: "amazonia",      target: "desmatamento",   weight: 25 },
      { source: "amazonia",      target: "carbono",        weight: 14 },
      { source: "mudancas_clim", target: "carbono",        weight: 14 },
      { source: "restauracao",   target: "desmatamento",   weight: 10 },
      { source: "restauracao",   target: "biodiversidade", weight: 12 },
      { source: "gee",           target: "sensoriamento",  weight: 13 },
      { source: "gee",           target: "ml",             weight:  8 },
      { source: "ml",            target: "sensoriamento",  weight: 11 },
      { source: "ml",            target: "cobertura",      weight: 10 },
      { source: "biodiversidade",target: "cerrado",        weight: 12 },
      { source: "cerrado",       target: "desmatamento",   weight: 14 },
    ],
  },
  "2022": {
    nodes: [
      { id: "cobertura",      label: "Cobertura do solo",     count: 50 },
      { id: "amazonia",       label: "Amazônia",              count: 42 },
      { id: "desmatamento",   label: "Desmatamento",          count: 40 },
      { id: "uso_terra",      label: "Uso da terra",          count: 36 },
      { id: "sensoriamento",  label: "Sensoriamento remoto",  count: 31 },
      { id: "cerrado",        label: "Cerrado",               count: 27 },
      { id: "biodiversidade", label: "Biodiversidade",        count: 25 },
      { id: "mudancas_clim",  label: "Mudanças climáticas",   count: 24 },
      { id: "carbono",        label: "Estoques de carbono",   count: 22 },
      { id: "restauracao",    label: "Restauração florestal", count: 20 },
      { id: "ml",             label: "Aprendizado de máquina",count: 19 },
      { id: "rec_hidricos",   label: "Recursos hídricos",     count: 18 },
      { id: "soja",           label: "Agricultura / Soja",    count: 16 },
    ],
    edges: [
      { source: "cobertura",     target: "amazonia",       weight: 32 },
      { source: "cobertura",     target: "desmatamento",   weight: 31 },
      { source: "cobertura",     target: "uso_terra",      weight: 28 },
      { source: "cobertura",     target: "sensoriamento",  weight: 24 },
      { source: "amazonia",      target: "desmatamento",   weight: 30 },
      { source: "amazonia",      target: "carbono",        weight: 17 },
      { source: "mudancas_clim", target: "carbono",        weight: 18 },
      { source: "mudancas_clim", target: "amazonia",       weight: 15 },
      { source: "restauracao",   target: "biodiversidade", weight: 16 },
      { source: "restauracao",   target: "desmatamento",   weight: 12 },
      { source: "ml",            target: "sensoriamento",  weight: 15 },
      { source: "ml",            target: "cobertura",      weight: 13 },
      { source: "rec_hidricos",  target: "cobertura",      weight: 12 },
      { source: "rec_hidricos",  target: "cerrado",        weight:  9 },
      { source: "soja",          target: "uso_terra",      weight: 13 },
      { source: "soja",          target: "cerrado",        weight: 10 },
      { source: "cerrado",       target: "desmatamento",   weight: 18 },
      { source: "biodiversidade",target: "cerrado",        weight: 14 },
    ],
  },
};

const YEARS = ["2017", "2018", "2019", "2020", "2021", "2022"];

// ── Cluster colours ───────────────────────────────────────────────────────────
// 0 cobertura/land-use  1 biomas/lugares  2 métodos/ferramentas
// 3 clima/ecossistema   4 restauração/outros

const TOPIC_CLUSTER = {
  cobertura: 0, uso_terra: 0, desmatamento: 0, pastagem: 0, soja: 0,
  amazonia: 1, cerrado: 1, mata_atlantica: 1, incendios: 1, areas_prot: 1,
  sensoriamento: 2, ndvi: 2, gee: 2, ml: 2,
  carbono: 3, mudancas_clim: 3, ecossistemas: 3, biodiversidade: 3,
  restauracao: 4, rec_hidricos: 4,
};

const CLUSTER_COLORS  = ["#f4845f", "#52b788", "#5ba4d4", "#d46f6f", "#9b8dd4"];
const CLUSTER_LABELS  = [
  "Uso / cobertura",
  "Biomas / lugares",
  "Métodos / ferramentas",
  "Clima / ecossistema",
  "Restauração / recursos",
];

function nodeColor(id) {
  return CLUSTER_COLORS[(TOPIC_CLUSTER[id] ?? 0) % CLUSTER_COLORS.length];
}

// ── Force-directed layout (no external deps) ──────────────────────────────────

const SVG_W = 680;
const SVG_H = 460;
const CX    = SVG_W / 2;
const CY    = SVG_H / 2 + 10;

function runForceLayout(nodes, edges) {
  const maxCount  = Math.max(...nodes.map(n => n.count), 1);
  const maxWeight = Math.max(...edges.map(e => e.weight), 1);

  // Inicializa em círculo para tornar a simulação determinística
  const pos = {};
  nodes.forEach((node, i) => {
    const angle = (2 * Math.PI * i / nodes.length) - Math.PI / 2;
    pos[node.id] = {
      x:  CX + 90 * Math.cos(angle),
      y:  CY + 90 * Math.sin(angle),
      vx: 0,
      vy: 0,
    };
  });

  const ITER       = 480;
  const REPULSION  = 2600;
  const SPRING_K   = 0.014;
  const DAMPING    = 0.80;

  for (let it = 0; it < ITER; it++) {
    const alpha = Math.pow(0.992, it); // cooling

    // Repulsão nó-a-nó
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = pos[nodes[i].id], b = pos[nodes[j].id];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d2 = dx * dx + dy * dy || 0.01;
        const d  = Math.sqrt(d2);
        const f  = REPULSION / d2 * alpha;
        const fx = (dx / d) * f, fy = (dy / d) * f;
        a.vx += fx; a.vy += fy;
        b.vx -= fx; b.vy -= fy;
      }
    }

    // Atração por mola ao longo das arestas
    // Comprimento de repouso inversamente proporcional ao peso → arestas fortes aproximam os nós
    edges.forEach(e => {
      const a = pos[e.source], b = pos[e.target];
      if (!a || !b) return;
      const dx    = b.x - a.x, dy = b.y - a.y;
      const d     = Math.sqrt(dx * dx + dy * dy) || 0.01;
      const t     = e.weight / maxWeight;
      const rest  = 50 + 160 * (1 - t); // strong link = short rest
      const f     = SPRING_K * (d - rest) * alpha;
      const fx    = (dx / d) * f, fy = (dy / d) * f;
      a.vx += fx; a.vy += fy;
      b.vx -= fx; b.vy -= fy;
    });

    // Gravidade central — hubs são atraídos com mais força para manter centralidade
    nodes.forEach(node => {
      const p = pos[node.id];
      const t = node.count / maxCount;
      const g = 0.020 * (0.3 + 1.7 * t) * alpha;
      p.vx += (CX - p.x) * g;
      p.vy += (CY - p.y) * g;
    });

    // Integração numérica (atualiza posições)
    nodes.forEach(node => {
      const p = pos[node.id];
      p.vx *= DAMPING;
      p.vy *= DAMPING;
      p.x = Math.max(48, Math.min(SVG_W - 48, p.x + p.vx));
      p.y = Math.max(32, Math.min(SVG_H - 32, p.y + p.vy));
    });
  }

  return pos;
}

// Pré-calcula layouts para cada ano uma única vez ao carregar o módulo (determinístico)
const LAYOUTS = {};
YEARS.forEach(year => {
  const { nodes, edges } = MOCK_DATA[year];
  const raw      = runForceLayout(nodes, edges);
  const maxCount = Math.max(...nodes.map(n => n.count), 1);
  LAYOUTS[year]  = {};
  nodes.forEach(node => {
    LAYOUTS[year][node.id] = {
      ...node,
      x:     raw[node.id].x,
      y:     raw[node.id].y,
      r:     Math.max(8, Math.min(22, 8 + 14 * Math.sqrt(node.count / maxCount))),
      color: nodeColor(node.id),
    };
  });
});

// ── Rede SVG ──────────────────────────────────────────────────────────────────

function NetworkSVG({ year, hoveredId, onHover }) {
  const layout    = LAYOUTS[year];
  const { edges } = MOCK_DATA[year];
  const maxWeight = Math.max(...edges.map(e => e.weight), 1);

  const connectedIds = hoveredId
    ? new Set(edges
        .filter(e => e.source === hoveredId || e.target === hoveredId)
        .flatMap(e => [e.source, e.target]))
    : null;

  return (
    <svg
      viewBox={`0 0 ${SVG_W} ${SVG_H}`}
      style={{ width: "100%", height: "auto", display: "block" }}
    >
      {/* Edges */}
      {edges.map((edge, i) => {
        const a = layout[edge.source], b = layout[edge.target];
        if (!a || !b) return null;

        const t        = edge.weight / maxWeight;
        const isActive = hoveredId && (edge.source === hoveredId || edge.target === hoveredId);
        const isFaded  = hoveredId && !isActive;

        return (
          <line key={i}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={isActive ? "#555" : "#aab"}
            strokeWidth={isFaded ? 0.4 : isActive ? 0.6 + 2.8 * t : 0.4 + 2.2 * t}
            strokeOpacity={isFaded ? 0.06 : isActive ? 0.7 : 0.16 + 0.46 * t}
            strokeLinecap="round"
          />
        );
      })}

      {/* Nós e rótulos */}
      {Object.values(layout).map(node => {
        const isHovered   = hoveredId === node.id;
        const isConnected = connectedIds?.has(node.id);
        const isFaded     = hoveredId && !isHovered && !isConnected;

        // Direção do centro do SVG para o nó, usada para deslocar o rótulo
        const dx    = node.x - CX, dy = node.y - CY;
        const dMag  = Math.sqrt(dx * dx + dy * dy) || 1;
        const ux    = dx / dMag, uy = dy / dMag;
        const gap   = node.r + 4;
        const lx    = node.x + ux * gap;
        const ly    = node.y + uy * gap;
        const anchor     = ux < -0.25 ? "end" : ux > 0.25 ? "start" : "middle";
        const baseline   = uy < -0.35 ? "auto" : uy > 0.35 ? "hanging" : "central";

        return (
          <g key={node.id} style={{ cursor: "pointer" }}
            onMouseEnter={() => onHover(node.id)}
            onMouseLeave={() => onHover(null)}
          >
            <circle
              cx={node.x} cy={node.y}
              r={isHovered ? node.r + 2.5 : node.r}
              fill={node.color}
              fillOpacity={isFaded ? 0.18 : isHovered ? 1 : 0.82}
              stroke="#fff"
              strokeWidth={isHovered ? 2.5 : 1}
              style={{ transition: "r 0.12s, fill-opacity 0.12s" }}
            />
            <text
              x={lx} y={ly}
              textAnchor={anchor}
              dominantBaseline={baseline}
              fontSize={isHovered ? 11.5 : 10}
              fontWeight={isHovered ? 700 : 400}
              fill={isFaded ? "#ccc" : isHovered ? "#1a2e1a" : "#374151"}
              fontFamily="Inter, sans-serif"
              style={{ pointerEvents: "none", transition: "fill 0.12s" }}
            >
              {node.label}
            </text>
          </g>
        );
      })}

      {/* Badge com contagem ao passar o mouse */}
      {hoveredId && layout[hoveredId] && (() => {
        const n = layout[hoveredId];
        const bw = 52, bh = 18;
        return (
          <g style={{ pointerEvents: "none" }}>
            <rect
              x={n.x - bw / 2} y={n.y - n.r - bh - 4}
              width={bw} height={bh} rx={5}
              fill={n.color} fillOpacity={0.92}
            />
            <text
              x={n.x} y={n.y - n.r - 4 - bh / 2}
              textAnchor="middle" dominantBaseline="central"
              fontSize={10} fill="#fff" fontWeight={700}
              fontFamily="'DM Mono', monospace"
            >
              {n.count} artigos
            </text>
          </g>
        );
      })()}
    </svg>
  );
}

// ── Legenda ───────────────────────────────────────────────────────────────────

function Legend() {
  // Exibe apenas clusters que aparecem em ao menos um nó nos dados
  const usedClusters = [...new Set(Object.values(TOPIC_CLUSTER))];
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 16px", marginBottom: 4 }}>
      {usedClusters.map(c => (
        <span key={c} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "#4a5568" }}>
          <span style={{ width: 10, height: 10, borderRadius: "50%", background: CLUSTER_COLORS[c], display: "inline-block", flexShrink: 0 }} />
          {CLUSTER_LABELS[c]}
        </span>
      ))}
      <span style={{ fontSize: 11, color: "#94a3b8", marginLeft: 4 }}>· espessura = co-ocorrências · tamanho = nº artigos</span>
    </div>
  );
}

// ── Main card ─────────────────────────────────────────────────────────────────

export function CooccurrenceCard() {
  const [yearIdx,   setYearIdx]   = useState(YEARS.length - 1);
  const [hoveredId, setHoveredId] = useState(null);

  const year     = YEARS[yearIdx];
  const yearData = MOCK_DATA[year];

  const goTo = (i) => { setYearIdx(i); setHoveredId(null); };
  const prev  = () => goTo(Math.max(0, yearIdx - 1));
  const next  = () => goTo(Math.min(YEARS.length - 1, yearIdx + 1));

  return (
    <div style={{ ...card, padding: "22px 24px 14px" }}>
      {/* Header row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 3 }}>
            Temas · IA
          </div>
          <div style={{ fontSize: 15, fontWeight: 600, color: "#1a2e1a" }}>
            Rede de co-ocorrência temática
          </div>
          <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>
            {yearData.nodes.length} temas · {yearData.edges.length} conexões · passe o mouse sobre um nó para explorar
          </div>
        </div>

        {/* Year carousel */}
        <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
          <button onClick={prev} disabled={yearIdx === 0}
            style={{
              width: 26, height: 26, borderRadius: "50%",
              border: "1px solid #e0e5ea",
              background: yearIdx === 0 ? "#f7f9fb" : "#fff",
              color:      yearIdx === 0 ? "#c4cdd6" : "#4a5568",
              cursor: yearIdx === 0 ? "default" : "pointer",
              fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >‹</button>

          {YEARS.map((y, i) => {
            const active = i === yearIdx;
            return (
              <button key={y} onClick={() => goTo(i)}
                style={{
                  padding: "4px 9px", borderRadius: 20,
                  border:      active ? "none" : "1px solid #e0e5ea",
                  background:  active ? "#2ecc71" : "#fff",
                  color:       active ? "#fff"    : "#94a3b8",
                  fontWeight:  active ? 700 : 400,
                  fontSize:    active ? 13  : 12,
                  cursor: "pointer",
                  transition: "all 0.15s",
                  boxShadow: active ? "0 2px 8px rgba(38,166,154,0.28)" : "none",
                  transform:  active ? "scale(1.06)" : "none",
                }}
              >{y}</button>
            );
          })}

          <button onClick={next} disabled={yearIdx === YEARS.length - 1}
            style={{
              width: 26, height: 26, borderRadius: "50%",
              border: "1px solid #e0e5ea",
              background: yearIdx === YEARS.length - 1 ? "#f7f9fb" : "#fff",
              color:      yearIdx === YEARS.length - 1 ? "#c4cdd6" : "#4a5568",
              cursor: yearIdx === YEARS.length - 1 ? "default" : "pointer",
              fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >›</button>
        </div>
      </div>

      <Legend />

      <NetworkSVG year={year} hoveredId={hoveredId} onHover={setHoveredId} />
    </div>
  );
}
