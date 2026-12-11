import { Search, SlidersHorizontal } from "lucide-react";

export default function FilterBar({ filters, options, onChange, onSubmit, onReset }) {
  const update = (key, value) => onChange({ ...filters, [key]: value });
  return (
    <form className="filter-bar" onSubmit={onSubmit}>
      <label className="search-field">
        <Search size={18} />
        <input
          value={filters.search}
          onChange={(event) => update("search", event.target.value)}
          placeholder="Buscar evento, rota, usuário ou trace..."
        />
      </label>
      <div className="filter-grid">
        <select value={filters.level} onChange={(event) => update("level", event.target.value)}>
          <option value="">Todos os níveis</option>
          {options.levels.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select value={filters.service} onChange={(event) => update("service", event.target.value)}>
          <option value="">Todos os serviços</option>
          {options.services.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select value={filters.status} onChange={(event) => update("status", event.target.value)}>
          <option value="">Todos os status</option>
          {options.statuses.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <input
          type="datetime-local"
          aria-label="Data inicial"
          value={filters.start}
          onChange={(event) => update("start", event.target.value)}
        />
        <input
          type="datetime-local"
          aria-label="Data final"
          value={filters.end}
          onChange={(event) => update("end", event.target.value)}
        />
      </div>
      <div className="filter-actions">
        <button type="button" className="button-secondary" onClick={onReset}>Limpar</button>
        <button type="submit" className="button-primary"><SlidersHorizontal size={16} /> Aplicar filtros</button>
      </div>
    </form>
  );
}
