import { CalendarClock, Hash, Network, Server, X } from "lucide-react";
import FilterBar from "../components/FilterBar";
import LogTable from "../components/LogTable";
import { formatDate, formatNumber, maskIp } from "../utils/format";

const EMPTY_FILTERS = { search: "", level: "", service: "", status: "", start: "", end: "" };

export default function Logs({
  filters,
  setFilters,
  options,
  data,
  loading,
  error,
  selected,
  setSelected,
  onSubmit,
  onReset,
  onPage,
}) {
  return (
    <div className="page logs-page">
      <div className="page-intro">
        <div><p className="eyebrow">REGISTROS NORMALIZADOS</p><h2>Explore o fluxo completo</h2></div>
        <span>{formatNumber(data?.total || 0)} resultados</span>
      </div>
      <FilterBar filters={filters} options={options} onChange={setFilters} onSubmit={onSubmit} onReset={onReset} />
      {error && <div className="inline-error">{error}</div>}
      <LogTable data={data} loading={loading} onSelect={setSelected} onPage={onPage} />
      {selected && (
        <div className="detail-overlay" onClick={() => setSelected(null)}>
          <aside className="detail-panel" onClick={(event) => event.stopPropagation()}>
            <div className="detail-header">
              <div><p>DETALHE DO REGISTRO</p><h2>#{selected.id}</h2></div>
              <button onClick={() => setSelected(null)} aria-label="Fechar detalhes"><X size={20} /></button>
            </div>
            <div className={`detail-status level-${selected.level.toLowerCase()}`}>
              <span>{selected.level}</span><strong>{selected.status}</strong>
            </div>
            <dl className="detail-grid">
              <div><dt><CalendarClock />Timestamp</dt><dd>{formatDate(selected.timestamp)}</dd></div>
              <div><dt><Server />Serviço</dt><dd>{selected.service}</dd></div>
              <div><dt><Network />Rota</dt><dd>{selected.method} {selected.route}</dd></div>
              <div><dt><Hash />Trace</dt><dd>{selected.trace_id}</dd></div>
              <div><dt>Evento</dt><dd>{selected.event}</dd></div>
              <div><dt>Host</dt><dd>{selected.host}</dd></div>
              <div><dt>IP</dt><dd>{maskIp(selected.client_ip)}</dd></div>
              <div><dt>País</dt><dd>{selected.country}</dd></div>
              <div><dt>Usuário</dt><dd>{selected.user_id}</dd></div>
              <div><dt>Latência</dt><dd>{formatNumber(selected.duration_ms)} ms</dd></div>
              <div><dt>Span</dt><dd>{selected.span_id}</dd></div>
              <div><dt>Span pai</dt><dd>{selected.parent_span_id || "—"}</dd></div>
              <div><dt>Ambiente</dt><dd>{selected.environment}</dd></div>
              <div><dt>Dataset</dt><dd>{selected.dataset_id}</dd></div>
              <div><dt>Pedido</dt><dd>{selected.order_id || "—"}</dd></div>
              <div><dt>Valor do pedido</dt><dd>{selected.order_value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</dd></div>
              <div className="detail-wide"><dt>User agent</dt><dd>{selected.user_agent}</dd></div>
            </dl>
          </aside>
        </div>
      )}
    </div>
  );
}

Logs.EMPTY_FILTERS = EMPTY_FILTERS;
