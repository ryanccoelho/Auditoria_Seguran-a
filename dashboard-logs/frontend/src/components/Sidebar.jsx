import { Activity, FileText, ShieldCheck } from "lucide-react";

const items = [
  { id: "dashboard", label: "Dashboard", icon: Activity },
  { id: "logs", label: "Logs", icon: FileText },
  { id: "audit", label: "Auditoria", icon: ShieldCheck },
];

export default function Sidebar({ activePage, onNavigate, open, onClose }) {
  return (
    <>
      {open && <button className="sidebar-backdrop" aria-label="Fechar menu" onClick={onClose} />}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">ML</div>
          <div>
            <p className="brand-name">MONITOR DE LOGS</p>
            <p className="brand-subtitle">AUDITORIA DE E-COMMERCE</p>
          </div>
        </div>
        <nav className="sidebar-nav" aria-label="Navegação principal">
          {items.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`nav-item ${activePage === id ? "nav-item-active" : ""}`}
              onClick={() => {
                onNavigate(id);
                onClose();
              }}
            >
              <Icon size={19} strokeWidth={1.8} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="environment-status">
          <span className="status-dot" />
          <div>
            <strong>Ambiente ativo</strong>
            <small>production · live</small>
          </div>
        </div>
      </aside>
    </>
  );
}
