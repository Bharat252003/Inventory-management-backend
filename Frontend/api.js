const API_BASE = "http://localhost:8000"; // Change if needed

export async function getData(endpoint) {
  const res = await fetch(`${API_BASE}${endpoint}`);
  return await res.json();
}
