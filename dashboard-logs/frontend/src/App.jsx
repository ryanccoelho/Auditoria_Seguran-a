import { useCallback, useEffect, useMemo, useState } from "react";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Logs from "./pages/Logs";
import Audit from "./pages/Audit";
import { api } from "./services/api";

const INITIAL_FILTERS = { search: "", level: "", service: "", status: "", start: "", end: "" };

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState(null);
  const [charts, setCharts] = useState(null);
  const [recent, setRecent] = useState([]);
  const [auditEvents, setAuditEvents] = useState([]);
  const [auditSummary, setAuditSummary] = useState(null);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);
  const [logData, setLogData] = useState(null);
  const [logOptions, setLogOptions] = useState({ levels: [], services: [], statuses: [] });
  const [logLoading, setLogLoading] = useState(false);
  const [logError, setLogError] = useState("");
  const [selectedLog, setSelectedLog] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [related, setRelated] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryData, chartData, recentData] = await Promise.all([
        api.dashboardSummary(),
        api.dashboardCharts(),
        api.logs({ page: 1, page_size: 6 }),
      ]);
      setSummary(summaryData);
      setCharts(chartData);
      setRecent(recentData.items);
      setUpdatedAt(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAudit = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [events, auditTotals] = await Promise.all([api.auditEvents(), api.auditSummary()]);
      setAuditEvents(events);
      setAuditSummary(auditTotals);
      setUpdatedAt(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadLogs = useCallback(async () => {
    setLogLoading(true);
    setLogError("");
    const params = { page: pageNumber, page_size: 25 };
    Object.entries(appliedFilters).forEach(([key, value]) => {
      if (value) params[key] = key === "start" || key === "end" ? new Date(value).toISOString() : value;
    });
    try {
      setLogData(await api.logs(params));
    } catch (err) {
      setLogError(err.message);
    } finally {
      setLogLoading(false);
    }
  }, [appliedFilters, pageNumber]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    api.logOptions().then(setLogOptions).catch(() => setLogOptions({ levels: ["INFO", "WARN", "ERROR"], services: [], statuses: [] }));
  }, []);

  useEffect(() => {
    if (page === "logs") loadLogs();
  }, [page, loadLogs]);

  useEffect(() => {
    if (page === "audit" && auditEvents.length === 0 && !loading) loadAudit();
  }, [page, auditEvents.length, loading, loadAudit]);

  const refresh = () => {
    if (page === "dashboard") loadDashboard();
    if (page === "audit") loadAudit();
    if (page === "logs") loadLogs();
  };

  const submitFilters = (event) => {
    event.preventDefault();
    setPageNumber(1);
    setAppliedFilters(filters);
  };

  const resetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setPageNumber(1);
  };

  const investigate = async (event) => {
    try {
      const records = await Promise.all(event.related_ids.slice(0, 8).map((id) => api.log(id)));
      setRelated({ type: event.occurrence_type, records });
    } catch (err) {
      setError(err.message);
    }
  };

  const activeContent = useMemo(() => {
    if (page === "logs") {
      return (
        <Logs
          filters={filters}
          setFilters={setFilters}
          options={logOptions}
          data={logData}
          loading={logLoading}
          error={logError}
          selected={selectedLog}
          setSelected={setSelectedLog}
          onSubmit={submitFilters}
          onReset={resetFilters}
          onPage={setPageNumber}
        />
      );
    }
    if (page === "audit") {
      return <Audit events={auditEvents} summary={auditSummary} loading={loading} error={error} related={related} onInvestigate={investigate} onCloseRelated={() => setRelated(null)} />;
    }
    return <Dashboard summary={summary} charts={charts} recent={recent} loading={loading} error={error} />;
  }, [page, filters, logOptions, logData, logLoading, logError, selectedLog, auditEvents, auditSummary, loading, error, related, summary, charts, recent]);

  return (
    <div className="app-shell">
      <Sidebar activePage={page} onNavigate={setPage} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="main-content">
        <Header page={page} updatedAt={updatedAt} loading={loading || logLoading} onRefresh={refresh} onMenu={() => setSidebarOpen(true)} />
        {activeContent}
      </main>
    </div>
  );
}
