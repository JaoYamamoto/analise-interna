import { card } from "../../styles.js";

function Stat({ label, value, highlight, small }) {
  return (
    <div style={{
      background: "#f9fafb", borderRadius: 8, padding: "10px 14px",
      display: "flex", flexDirection: "column", gap: 2,
    }}>
      <span style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase" }}>
        {label}
      </span>
      <span style={{ fontSize: small ? 12 : 20, fontWeight: 700, color: highlight || "#1a2e1a", fontFamily: small ? "inherit" : "DM Mono, monospace", lineHeight: small ? 1.4 : 1 }}>
        {value ?? "—"}
      </span>
    </div>
  );
}

export function AuthorDetailCard({ author }) {
  if (!author) {
    return (
      <div style={{
        ...card, padding: "22px 24px", flex: 1, minWidth: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <p style={{ fontSize: 13, color: "#94a3b8", textAlign: "center" }}>
          Selecione um autor para ver os detalhes
        </p>
      </div>
    );
  }

  return (
    <div style={{ ...card, padding: "22px 24px", flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 3 }}>
        Perfil do autor
      </div>

      {/* Name */}
      <div style={{ fontSize: 18, fontWeight: 700, color: "#1a2e1a", marginBottom: 4 }}>
        {author.display_name}
      </div>

      {/* ORCID */}
      {author.orcid && (
        <a
          href={author.orcid}
          target="_blank"
          rel="noreferrer"
          style={{ fontSize: 12, color: "#4a90e2", textDecoration: "none", display: "inline-block", marginBottom: 16 }}
        >
          {author.orcid.replace("https://orcid.org/", "ORCID: ")}
        </a>
      )}

      {!author.orcid && <div style={{ marginBottom: 16 }} />}

      {/* Stats grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
        <Stat label="Artigos (MapBiomas)" value={author.article_count} />
        <Stat label="H-index"             value={author.h_index} />
        <Stat label="Publicações totais"  value={author.works_count?.toLocaleString("pt-BR")} />
        {author.primary_topic && (
          <Stat label="Tópico principal" value={author.primary_topic.display_name} small />
        )}
      </div>

      {/* Institutions */}
      {author.institutions?.length > 0 && (
        <div>
          <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 8 }}>
            Instituições vinculadas
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {author.institutions.map((inst, i) => (
              <div key={i} style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "7px 10px", background: "#f9fafb", borderRadius: 8,
              }}>
                <span style={{
                  width: 6, height: 6, borderRadius: "50%",
                  background: "#2ecc71", flexShrink: 0,
                }} />
                <span style={{ fontSize: 12, color: "#374151" }}>{inst}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
