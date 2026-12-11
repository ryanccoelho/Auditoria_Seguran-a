const API_BASE = import.meta.env.VITE_API_URL || "";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });
  if (!response.ok) {
    let message = `Falha na requisição (${response.status})`;
    try {
      const payload = await response.json();
      message = payload.detail || message;
    } catch {
      // Keep the status-based message when the response has no JSON body.
    }
    throw new Error(message);
  }
  return response.json();
}

export const api = {
  dashboardSummary: () => request("/api/dashboard/summary"),
  dashboardCharts: () => request("/api/dashboard/charts"),
  logs: (params) => request(`/api/logs?${new URLSearchParams(params)}`),
  log: (id) => request(`/api/logs/${id}`),
  logOptions: () => request("/api/logs/options"),
  auditEvents: () => request("/api/audit/events"),
  auditSummary: () => request("/api/audit/summary"),
  importStatus: () => request("/api/import/status"),
};
