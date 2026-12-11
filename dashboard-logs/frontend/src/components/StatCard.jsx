export default function StatCard({ icon: Icon, label, value, detail, accent = "pink", large = false }) {
  return (
    <article className={`stat-card stat-${accent} ${large ? "stat-card-large" : ""}`}>
      <div className="stat-icon">{Icon && <Icon size={20} strokeWidth={1.8} />}</div>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
        {detail && <small>{detail}</small>}
      </div>
    </article>
  );
}
