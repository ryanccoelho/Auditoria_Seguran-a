export function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "medium",
  }).format(new Date(value));
}

export function formatNumber(value) {
  return new Intl.NumberFormat("pt-BR").format(value ?? 0);
}

export function maskIp(value) {
  if (!value) return "—";
  const parts = value.split(".");
  if (parts.length === 4) return `${parts.slice(0, 2).join(".")}.*.*`;
  return `${value.slice(0, Math.max(4, Math.floor(value.length / 2)))}…`;
}
