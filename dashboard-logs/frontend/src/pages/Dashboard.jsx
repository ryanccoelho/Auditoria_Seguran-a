import {
  Activity,
  AlertTriangle,
  Box,
  Clock3,
  Database,
  Server,
  TerminalSquare,
  Wifi,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import StatCard from "../components/StatCard";
import { formatDate, formatNumber } from "../utils/format";

const COLORS = ["#31D5D8", "#FF4FA3", "#FF784F", "#743B9E", "#40DCA0", "#FFC857", "#FF5268"];

function ChartCard({ title, subtitle, children, wide = false }) {
  return (
    <article className={`chart-card ${wide ? "chart-wide" : ""}`}>
      <div className="section-heading">
        <div><p>{subtitle}</p><h2>{title}</h2></div>
        <span className="live-label">LIVE</span>
      </div>
      <div className="chart-area">{children}</div>
    </article>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      {label && <strong>{formatDate(label)}</strong>}
      {payload.map((item) => <p key={item.name}><span style={{ background: item.color }} />{item.name}: {formatNumber(item.value)}</p>)}
    </div>
  );
}

export default function Dashboard({ summary, charts, recent, loading, error }) {
  if (loading) return <div className="page-state">Sincronizando telemetria...</div>;
  if (error) return <div className="page-state page-error">{error}</div>;
  if (!summary || !charts) return null;

  const levelData = charts.levels.map((item) => ({ ...item, fill: item.name === "ERROR" ? "#FF5268" : item.name === "WARN" ? "#FFC857" : "#31D5D8" }));
  const statusData = charts.http_statuses.map((item) => ({ ...item, fill: Number(item.name) >= 400 ? "#FF5268" : "#40DCA0" }));

  return (
    <div className="page dashboard-page">
      <section className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">VISÃO CONSOLIDADA · DATASET REAL</p>
          <h2>Monitoramento do<br /><span>e-commerce</span></h2>
          <p>Eventos operacionais, resposta HTTP e sinais de auditoria processados em tempo real.</p>
        </div>
        <div className="hero-total">
          <Database size={24} />
          <span>REGISTROS PROCESSADOS</span>
          <strong>{formatNumber(summary.total_records)}</strong>
          <small>{formatDate(summary.first_timestamp)} — {formatDate(summary.last_timestamp)}</small>
        </div>
      </section>

      <section className="stats-grid">
        <StatCard icon={TerminalSquare} label="Logs INFO" value={formatNumber(summary.level_counts.INFO)} detail="Operações normais" accent="aqua" />
        <StatCard icon={AlertTriangle} label="Logs WARN" value={formatNumber(summary.level_counts.WARN)} detail="Alertas operacionais" accent="yellow" />
        <StatCard icon={AlertTriangle} label="Logs ERROR" value={formatNumber(summary.level_counts.ERROR)} detail="Falhas registradas" accent="red" />
        <StatCard icon={Wifi} label="Requisições" value={formatNumber(summary.request_count)} detail="Eventos HTTP" accent="pink" />
        <StatCard icon={Activity} label="Erros HTTP" value={formatNumber(summary.http_error_count)} detail="Status ≥ 400" accent="orange" />
        <StatCard icon={Clock3} label="Tempo médio" value={`${formatNumber(summary.average_duration_ms)} ms`} detail="Resposta média" accent="purple" />
        <StatCard icon={Server} label="Serviços" value={formatNumber(summary.services_count)} detail="Monitorados" accent="green" />
        <StatCard icon={Box} label="Janela analisada" value="3h 25m" detail="Dados do dataset" accent="pink" />
      </section>

      <section className="dashboard-grid">
        <ChartCard title="Atividade temporal" subtitle="Volume por intervalo de 5 minutos" wide>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={charts.activity}>
              <defs>
                <linearGradient id="volume" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF784F" stopOpacity={0.55} />
                  <stop offset="95%" stopColor="#FF784F" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#FFFFFF12" vertical={false} />
              <XAxis dataKey="timestamp" tickFormatter={(value) => new Date(value).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} stroke="#B9AFC8" fontSize={11} />
              <YAxis stroke="#B9AFC8" fontSize={11} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="count" name="Eventos" stroke="#FF784F" fill="url(#volume)" strokeWidth={2} />
              <Area type="monotone" dataKey="errors" name="Erros HTTP" stroke="#FF5268" fill="none" strokeWidth={1.5} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Níveis" subtitle="Distribuição dos logs">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={levelData} dataKey="count" nameKey="name" innerRadius="58%" outerRadius="82%" paddingAngle={3}>
                {levelData.map((item) => <Cell key={item.name} fill={item.fill} />)}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Serviços" subtitle="Volume por componente">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.services} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid stroke="#FFFFFF10" horizontal={false} />
              <XAxis type="number" stroke="#B9AFC8" fontSize={10} />
              <YAxis type="category" dataKey="name" width={90} stroke="#B9AFC8" fontSize={10} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" name="Eventos" fill="#743B9E" radius={[0, 5, 5, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Status HTTP" subtitle="Códigos observados">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={statusData} dataKey="count" nameKey="name" innerRadius="45%" outerRadius="78%" paddingAngle={2}>
                {statusData.map((item) => <Cell key={item.name} fill={item.fill} />)}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Latência por serviço" subtitle="Tempo médio e máximo" wide>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.service_latency}>
              <CartesianGrid stroke="#FFFFFF10" vertical={false} />
              <XAxis dataKey="service" stroke="#B9AFC8" fontSize={10} />
              <YAxis stroke="#B9AFC8" fontSize={10} />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Bar dataKey="average_ms" name="Média (ms)" fill="#31D5D8" radius={[5, 5, 0, 0]} />
              <Bar dataKey="maximum_ms" name="Máximo (ms)" fill="#FF4FA3" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <article className="chart-card recent-card">
          <div className="section-heading">
            <div><p>Fluxo mais recente</p><h2>Eventos recentes</h2></div>
            <span className="live-label">LIVE</span>
          </div>
          <div className="recent-list">
            {recent.map((record) => (
              <div key={record.id} className="recent-item">
                <span className={`level-pulse level-${record.level.toLowerCase()}`} />
                <div><strong>{record.event}</strong><small>{record.service} · {record.route}</small></div>
                <time>{new Date(record.timestamp).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</time>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
