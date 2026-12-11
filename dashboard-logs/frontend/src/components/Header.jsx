import { Menu, RefreshCw, Radio } from "lucide-react";
import { formatDate } from "../utils/format";

const copy = {
  dashboard: ["Central de operações", "Visão consolidada do ecossistema de e-commerce"],
  logs: ["Central de investigação", "Consulte e filtre os eventos capturados"],
  audit: ["Operações de auditoria", "Eventos que merecem investigação técnica"],
};

export default function Header({ page, updatedAt, loading, onRefresh, onMenu }) {
  const [title, description] = copy[page];
  return (
    <header className="topbar">
      <div className="topbar-title">
        <button className="menu-button" onClick={onMenu} aria-label="Abrir menu">
          <Menu size={22} />
        </button>
        <div>
          <p className="eyebrow"><Radio size={14} /> LIVE MONITORING</p>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </div>
      <div className="topbar-actions">
        <div className="update-meta">
          <span>Última atualização</span>
          <strong>{formatDate(updatedAt)}</strong>
        </div>
        <div className="environment-chip">
          <span className="status-dot" />
          production
        </div>
        <button className="icon-button" onClick={onRefresh} disabled={loading} aria-label="Atualizar dados">
          <RefreshCw size={18} className={loading ? "spin" : ""} />
        </button>
      </div>
    </header>
  );
}
