import { useState, useEffect } from "react";
import { apiFetch } from "../../api.js";
import { Spinner } from "../../components/Spinner.jsx";
import { ErrorMsg } from "../../components/ErrorMsg.jsx";
import { StatCard } from "./StatCard.jsx";
import { ChartCard } from "./ChartCard.jsx";
import { TopCitedCard } from "./TopCitedCard.jsx";
import { AiSummaryCard } from "./AiSummaryCard.jsx";
import { WordCloudCard } from "./WordCloudCard.jsx";

const LANGUAGE_LABELS = {
  en: "English",
  pt: "Português",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  zh: "中文",
  it: "Italiano",
  ru: "Русский",
  ja: "日本語",
  ko: "한국어",
};

function langLabel(code) {
  return LANGUAGE_LABELS[code] || code.toUpperCase();
}

function ChartFilters({ languages, filters, onChange }) {
  const selectStyle = {
    padding: "6px 10px", borderRadius: 8,
    border: "1px solid #e0e5ea", background: "#fff",
    fontSize: 13, color: "#374151", cursor: "pointer",
    outline: "none",
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <span style={{ fontSize: 12, fontWeight: 600, color: "#94a3b8", letterSpacing: "0.06em", textTransform: "uppercase" }}>
        Filtrar visualização
      </span>

      <select
        value={filters.language}
        onChange={e => onChange({ ...filters, language: e.target.value })}
        style={selectStyle}
      >
        <option value="">Todos os idiomas</option>
        {languages.map(code => (
          <option key={code} value={code}>{langLabel(code)}</option>
        ))}
      </select>

      <select
        value={filters.core}
        onChange={e => onChange({ ...filters, core: e.target.value })}
        style={selectStyle}
      >
        <option value="">Core e não core</option>
        <option value="core">Core</option>
        <option value="not_core">Não core</option>
      </select>

      {(filters.language || filters.core) && (
        <button
          onClick={() => onChange({ language: "", core: "" })}
          style={{
            padding: "5px 10px", borderRadius: 8,
            border: "1px solid #fca5a5", background: "#fff5f5",
            color: "#ef4444", fontSize: 12, cursor: "pointer",
          }}
        >
          Limpar filtros
        </button>
      )}
    </div>
  );
}

// Página de métricas gerais
export function OverviewPage() {
  const [metrics, setMetrics]     = useState(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  const [filters, setFilters]     = useState({ language: "", core: "" });
  const [chartData, setChartData] = useState(null);
  const [chartLoading, setChartLoading] = useState(false);

  // Carga inicial do overview (stats, top_cited, available_languages)
  useEffect(() => {
    setLoading(true);
    apiFetch("/api/metrics/overview")
      .then(data => { setMetrics(data); setSelectedId(data.top_cited?.[0]?.work_id ?? null); setLoading(false); })
      .catch(err  => { setError(err.message); setLoading(false); });
  }, []);

  // Recarrega dados do gráfico sempre que os filtros mudam
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.language) params.set("language", filters.language);
    if (filters.core)     params.set("core", filters.core);
    const qs = params.toString();

    setChartLoading(true);
    apiFetch(`/api/metrics/chart-data${qs ? "?" + qs : ""}`)
      .then(data => { setChartData(data); setChartLoading(false); })
      .catch(() => setChartLoading(false));
  }, [filters]);

  if (loading) return <Spinner />;
  if (error)   return <ErrorMsg message={error} />;

  const selectedPub = selectedId
    ? metrics.top_cited.find(p => p.work_id === selectedId)
    : null;

  const barData  = chartData ? chartData.pub_year_data  : metrics.pub_year_data;
  const lineData = chartData ? chartData.cumulative_data : metrics.cumulative_data;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", gap: 14 }}>
        <StatCard label="Publicações"  value={metrics.total_publications}  color="#52a98b" />
        <StatCard label="Autores"      value={metrics.total_authors}       color="#4ba3c0" />
        <StatCard label="Países"       value={metrics.total_countries}     color="#e8923a" />
        <StatCard label="Instituições" value={metrics.total_institutions}  color="#afc132" />
      </div>

      {/* Seção de gráficos com filtro compartilhado */}
      <div style={{
        background: "#fff", borderRadius: 12,
        border: "1px solid #e8ecf0",
        boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
        padding: "16px 20px", display: "flex", flexDirection: "column", gap: 14,
      }}>
        <ChartFilters
          languages={metrics.available_languages || []}
          filters={filters}
          onChange={setFilters}
        />

        <div style={{ display: "flex", gap: 14, position: "relative" }}>
          {chartLoading && (
            <div style={{
              position: "absolute", inset: 0, background: "rgba(255,255,255,0.7)",
              display: "flex", alignItems: "center", justifyContent: "center",
              borderRadius: 8, zIndex: 1,
            }}>
              <div style={{ width: 20, height: 20, border: "2px solid #2ecc71", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
            </div>
          )}
          <ChartCard
            title="Publicações por ano" subtitle="Artigos científicos"
            data={barData} type="bar"
            stacks={[
              { key: "openalex", color: "#a9dfbf", label: "OpenAlex" },
              { key: "other",    color: "#d1d8e0", label: "Outros"   },
            ]}
          />
          <ChartCard
            title="Número cumulativo de publicações" subtitle="Publicações"
            data={lineData} color="#90caf9" type="line"
          />
        </div>
      </div>

      <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
        <TopCitedCard
          papers={metrics.top_cited}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
        <div style={{ flex: 1, position: "sticky", top: 20 }}>
          <AiSummaryCard pub={selectedPub} />
        </div>
      </div>

      <WordCloudCard source="abstract" title="Palavras mais frequentes nos abstracts" />

    </div>
  );
}
