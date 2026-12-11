import { AlertOctagon, Search, ShieldAlert, UserRound } from "lucide-react";
import { formatDate, formatNumber, maskIp } from "../utils/format";

const severityLabel = { high: "Alta", medium: "Média", low: "Baixa" };
const typeLabel = {
  auth_failures: "Falhas de autenticação",
  repeated_http_denials: "Respostas HTTP repetidas",
  service_error_cluster: "Concentração de erros",
  high_request_volume: "Volume elevado de requisições",
  payment_failures: "Falhas recorrentes de pagamento",
  stock_anomalies: "Anomalias de estoque",
  suspicious_request_pattern: "Padrão de requisição suspeito",
};

export default function Audit({ events, summary, loading, error, related, onInvestigate, onCloseRelated }) {
  if (loading) return <div className="page-state">Analisando padrões...</div>;
  if (error) return <div className="page-state page-error">{error}</div>;

  return (
    <div className="page audit-page">
      <section className="audit-hero">
        <div>
          <p className="eyebrow">SINALIZAÇÃO BASEADA EM REGRAS</p>
          <h2>Eventos que merecem<br /><span>investigação</span></h2>
          <p>Os sinais não comprovam ataques ou fraudes. Eles indicam padrões que devem ser analisados por um operador.</p>
        </div>
        <div className="audit-score">
          <ShieldAlert size={28} />
          <span>EVENTOS IDENTIFICADOS</span>
          <strong>{formatNumber(summary?.total_events || 0)}</strong>
          <small>Critérios documentados no backend</small>
        </div>
      </section>

      <section className="audit-summary">
        <div><span>Alta severidade</span><strong>{summary?.by_severity?.high || 0}</strong></div>
        <div><span>Media severidade</span><strong>{summary?.by_severity?.medium || 0}</strong></div>
        <div><span>Tipos distintos</span><strong>{Object.keys(summary?.by_type || {}).length}</strong></div>
      </section>

      <section className="audit-grid">
        {events.map((event) => (
          <article key={event.id} className={`audit-card severity-${event.severity}`}>
            <div className="audit-card-head">
              <span className="severity-pill">{severityLabel[event.severity]}</span>
              <span>{formatDate(event.detected_at)}</span>
            </div>
            <div className="audit-card-title">
              <AlertOctagon size={22} />
              <div><p>{typeLabel[event.occurrence_type] || event.occurrence_type}</p><strong>{event.service}</strong></div>
            </div>
            <p className="audit-reason">{event.reason}</p>
            <div className="audit-meta">
              <span><UserRound size={15} />{event.user_id || "Usuário não disponível"}</span>
              <span>{maskIp(event.client_ip)}</span>
              <strong>{formatNumber(event.event_count)} eventos</strong>
            </div>
            <button onClick={() => onInvestigate(event)}><Search size={16} /> Investigar registros</button>
          </article>
        ))}
      </section>

      {related && (
        <div className="detail-overlay" onClick={onCloseRelated}>
          <aside className="related-panel" onClick={(event) => event.stopPropagation()}>
            <div className="detail-header">
              <div><p>REGISTROS RELACIONADOS</p><h2>{typeLabel[related.type] || related.type}</h2></div>
              <button onClick={onCloseRelated} aria-label="Fechar">×</button>
            </div>
            {related.records.map((record) => (
              <article key={record.id} className="related-record">
                <div><span className={`level-badge level-${record.level.toLowerCase()}`}>{record.level}</span><strong>{record.event}</strong></div>
                <p>{record.method} {record.route}</p>
                <small>{formatDate(record.timestamp)} · HTTP {record.status} · {record.duration_ms} ms</small>
              </article>
            ))}
          </aside>
        </div>
      )}
    </div>
  );
}
