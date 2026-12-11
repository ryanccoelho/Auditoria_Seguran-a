# Monitor de Logs — Auditoria de E-commerce

Dashboard de logs e auditoria para um ambiente de e-commerce. O sistema processa registros JSONL em streaming, normaliza os dados em SQLite e apresenta indicadores, gráficos, consulta detalhada e sinais de investigação em uma interface responsiva inspirada em uma estética urbana neon/tropical original.

## Estado atual

O arquivo disponível no repositório é `data/ecommerce_ds_d9cd80e9436a.jsonl`. A análise confirmou:

- 100.000 registros válidos;
- 0 registros inválidos;
- intervalo de `2026-12-07 00:00:00.113` a `2026-12-07 03:25:17.525`;
- 18 campos por registro;
- níveis: 92.121 INFO, 6.168 WARN e 1.711 ERROR;
- 7 serviços monitorados;
- 12 códigos HTTP;
- 5 países;
- ambiente único: `production`.

Os campos reais são `timestamp`, `level`, `service`, `environment`, `host`, `trace_id`, `span_id`, `parent_span_id`, `client_ip`, `country`, `method`, `route`, `status`, `duration_ms`, `user_id`, `event`, `order_id`, `order_value`, `user_agent` e `dataset_id`.

## Tecnologias

- Backend: Python, FastAPI, SQLAlchemy, SQLite;
- Frontend: React, Vite, JavaScript, Tailwind CSS, Recharts e Lucide React;
- Processamento: leitura streaming, lotes de 1.000 registros e fingerprint SHA-256 para deduplicação;
- Testes: pytest e TestClient.

## Estrutura

```text
dashboard-logs/
├── backend/
│   ├── app/
│   │   ├── database/
│   │   ├── routes/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── tests/
│   └── requirements*.txt
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── pages/
    │   ├── services/
    │   ├── styles/
    │   └── utils/
    └── package.json
data/
└── ecommerce_ds_d9cd80e9436a.jsonl
```

## Pré-requisitos

- Python 3.11+;
- Node.js 18+;
- npm.

## Instalação

### Backend

```powershell
cd dashboard-logs\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
```

O `.env` padrão aponta para `../../data/logs_audit.db` e para o JSONL disponível. Ajuste `DATABASE_URL`, `LOG_FILE_PATH` e `CORS_ORIGINS` quando necessário.

### Frontend

```powershell
cd dashboard-logs\frontend
npm install
```

## Executar

Em um terminal:

```powershell
cd dashboard-logs\backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000
```

Em outro terminal:

```powershell
cd dashboard-logs\frontend
npm run dev
```

Acesse `http://localhost:5173`. Na inicialização, o backend importa o arquivo apenas quando não existe uma importação concluída. O progresso pode ser consultado em `GET /api/import/status`.

## Importação

O importador:

- lê uma linha por vez;
- valida tipos e campos obrigatórios;
- processa lotes de 1.000 registros;
- registra linhas válidas, inválidas, importadas e duplicadas;
- usa fingerprint SHA-256 para impedir duplicação;
- cria índices para timestamp, nível, serviço, status, IP, usuário e evento;
- não modifica nem descompacta o arquivo original.

Para iniciar manualmente:

```http
POST /api/import/start
```

## API

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/api/health` | Saúde da aplicação |
| GET | `/api/dashboard/summary` | Indicadores gerais |
| GET | `/api/dashboard/charts` | Séries e distribuições |
| GET | `/api/logs` | Lista paginada com filtros |
| GET | `/api/logs/options` | Valores distintos para filtros |
| GET | `/api/logs/{id}` | Detalhe completo normalizado |
| GET | `/api/audit/events` | Eventos sinalizados |
| GET | `/api/audit/summary` | Resumo dos sinais |
| GET | `/api/import/status` | Estado da importação |
| POST | `/api/import/start` | Inicia importação |

Os filtros de `/api/logs` são `page`, `page_size`, `search`, `level`, `service`, `status`, `start` e `end`.

## Auditoria

As sinalizações são regras heurísticas, não conclusões de ataque ou fraude. A janela padrão é de 5 minutos.

| Tipo | Critério |
|---|---|
| Falhas de autenticação | 5+ eventos `authentication_failed` do mesmo IP |
| Respostas HTTP repetidas | 10+ respostas 401/403 do mesmo IP |
| Concentração de erros | 25+ erros do mesmo serviço |
| Volume elevado | 100+ requisições do mesmo IP |
| Falhas de pagamento | 3+ falhas HTTP do mesmo usuário no gateway |
| Anomalias de estoque | 3+ eventos recorrentes de estoque do mesmo usuário |
| Padrão suspeito | rota com padrão de traversal/SQL injection ou evento bloqueado pelo WAF |

Os limites estão centralizados em `app/services/audit_service.py` e podem ser ajustados. Cada evento inclui horário, tipo, serviço, IP/usuário mascarado na interface, quantidade, justificativa e IDs dos registros relacionados.

## Identidade visual

A interface usa uma composição original de neon, pôr do sol, gradientes rosa/roxo/laranja, turquesa e superfícies tecnológicas. As fontes são Bebas Neue, Montserrat, Inter e Orbitron.

## Testes

```powershell
cd dashboard-logs\backend
.\.venv\Scripts\Activate.ps1
pytest -q
```

```powershell
cd dashboard-logs\frontend
npm run build
```
