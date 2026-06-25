import { OverviewPage } from "./pages/overview/OverviewPage.jsx";

export default function App() {
  return (
    <div style={{ minHeight: "100vh", background: "#f0f2f5" }}>
      <main style={{ padding: "28px 36px 56px", maxWidth: 1400, width: "100%", margin: "0 auto" }}>
        <OverviewPage />
      </main>
    </div>
  );
}
