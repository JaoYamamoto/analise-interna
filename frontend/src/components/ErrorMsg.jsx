import { card } from "../styles.js";

export function ErrorMsg({ message }) {
  return (
    <div style={{ ...card, padding: "20px 24px", color: "#c62828", fontSize: 13.5 }}>
      ⚠️ {message}
    </div>
  );
}
