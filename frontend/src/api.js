const API = "";  // vazio = mesma origem (Vite faz proxy para :5000)

export async function apiFetch(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API}${path}`, options);
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new Error("Servidor inacessível");
  }
  if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
  return res.json();
}
