import { ChevronLeft, ChevronRight, Eye } from "lucide-react";
import { formatDate, formatNumber, maskIp } from "../utils/format";

export default function LogTable({ data, loading, onSelect, onPage }) {
  const records = data?.items || [];
  return (
    <section className="table-card">
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Data / hora</th>
              <th>Nível</th>
              <th>Serviço</th>
              <th>Evento</th>
              <th>HTTP</th>
              <th>IP</th>
              <th>Latência</th>
              <th aria-label="Detalhes" />
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan="8" className="empty-state">Carregando registros...</td></tr>}
            {!loading && records.length === 0 && <tr><td colSpan="8" className="empty-state">Nenhum registro encontrado.</td></tr>}
            {!loading && records.map((record) => (
              <tr key={record.id}>
                <td>{formatDate(record.timestamp)}</td>
                <td><span className={`level-badge level-${record.level.toLowerCase()}`}>{record.level}</span></td>
                <td><span className="service-name">{record.service}</span></td>
                <td><span className="event-name">{record.event}</span><small>{record.route}</small></td>
                <td><span className={`status-code status-${record.status >= 400 ? "error" : "ok"}`}>{record.status}</span></td>
                <td>{maskIp(record.client_ip)}</td>
                <td>{formatNumber(record.duration_ms)} ms</td>
                <td><button className="row-action" onClick={() => onSelect(record)} aria-label={`Detalhar log ${record.id}`}><Eye size={17} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pagination">
        <span>{formatNumber(data?.total || 0)} registros · página {data?.page || 1} de {data?.pages || 0}</span>
        <div>
          <button disabled={(data?.page || 1) <= 1} onClick={() => onPage((data?.page || 1) - 1)}><ChevronLeft size={17} /></button>
          <button disabled={(data?.page || 1) >= (data?.pages || 1)} onClick={() => onPage((data?.page || 1) + 1)}><ChevronRight size={17} /></button>
        </div>
      </div>
    </section>
  );
}
