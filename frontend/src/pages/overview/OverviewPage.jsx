import { useState, useEffect } from "react";
import { apiFetch } from "../../api.js";
import { Spinner } from "../../components/Spinner.jsx";
import { ErrorMsg } from "../../components/ErrorMsg.jsx";
import { StatCard } from "./StatCard.jsx";
import { ChartCard } from "./ChartCard.jsx";
import { DonutChart } from "./DonutChart.jsx";
import { WordCloudCard } from "./WordCloudCard.jsx";
import { ArticleList } from "./ArticleList.jsx";

export function OverviewPage() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    apiFetch("/api/metrics/overview")
      .then(data => { setMetrics(data); setLoading(false); })
      .catch(err  => { setError(err.message); setLoading(false); });
  }, []);

  if (loading) return <Spinner />;
  if (error)   return <ErrorMsg message={error} />;

  return (
    <div style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>

      {/* Painel esquerdo */}
      <div style={{ flex: 3, minWidth: 0, display: "flex", flexDirection: "column", gap: 16 }}>

        {/* StatCards */}
        <div style={{ display: "flex", gap: 14 }}>
          <StatCard label="N° de publicações" value={metrics.total_publications} color="#52a98b" />
          <StatCard label="Autores"            value={metrics.total_authors}      color="#4ba3c0" />
          <StatCard label="Revista Core"       value={`${metrics.pct_core}%`}    color="#e8923a" />
        </div>

        {/* Gráficos */}
        <div style={{ display: "flex", gap: 14 }}>
          <ChartCard
            title="Publicações por Ano"
            subtitle="Artigos científicos"
            data={metrics.pub_year_data}
            type="bar"
            color="#52a98b"
            dataKey="count"
          />
          <DonutChart
            title="Status de Acesso"
            data={metrics.oa_data}
          />
        </div>

        {/* Word Cloud */}
        <WordCloudCard source="abstract" title="Termos em destaque" />
      </div>

      {/* Painel direito — artigos com busca (sticky) */}
      <div style={{
        flex: 2, minWidth: 0,
        position: "sticky", top: 28,
        height: "calc(100vh - 84px)",
      }}>
        <ArticleList />
      </div>

    </div>
  );
}
