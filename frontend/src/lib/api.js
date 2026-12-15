const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export async function checkHealth() {
  const res = await fetch(`${API_URL}/health`);
  if (!res.ok) {
    throw new Error(`Health check failed (${res.status})`);
  }
  return res.json();
}

export async function predictSingle(payload) {
  const res = await fetch(`${API_URL}/api/v1/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Prediction failed (${res.status}): ${await res.text()}`);
  }
  return res.json();
}

export async function predictBatch(file) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_URL}/api/v1/predict-batch`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    throw new Error(`Batch prediction failed (${res.status}): ${await res.text()}`);
  }
  return res.json();
}
