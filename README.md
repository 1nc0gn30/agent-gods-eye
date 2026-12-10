<div align="center">

# Agent God's Eye (`v2.8.0`)

Zero-dependency Shodan OSINT reconnaissance engine with 3D radar UI, SQLite telemetry, live TUI, and stdio MCP server.

![Version](https://img.shields.io/badge/version-2.8.0-blue?style=flat-square)
![Python](https://img.shields.io/badge/python-3.10%2B-blue?style=flat-square)
![Dependencies](https://img.shields.io/badge/dependencies-zero-blue?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)

| | |
| :--- | :--- |
| Default bind | `http://127.0.0.1:8112` |
| Dependencies | 0 (Python 3.10+ standard library only) |
| REST paths | 10 (`/health`, `/api/*`) |
| MCP tools (stdio JSON-RPC 2.0) | 4 |

![Agent God's Eye](public/assets/banner.png)

- **Local Workstation**: `http://127.0.0.1:8112`
- **Zoth Studio v2 Dossier**: [https://zoth.nullai.tech/tools/agent-gods-eye](https://zoth.nullai.tech/tools/agent-gods-eye)
- **Repository**: [https://github.com/1nc0gn30/agent-gods-eye](https://github.com/1nc0gn30/agent-gods-eye)

</div>

## What It Does

Agent God's Eye runs on the Python 3.10+ standard library only (`urllib`, `sqlite3`, `http.server`, `csv`, `ipaddress`, `json`) and serves a 3D planetary radar UI with light and dark themes.

- **Attack-surface query and host profiling**: runs Shodan dork queries (`port:`, `org:`, `product:`, `country:`, `net:`, `has_vuln:`) when `SHODAN_API_KEY` is set, or filters the built-in **RFC 5737 offline demo catalog** (`192.0.2.x`, `198.51.100.x`, `203.0.113.x`) when it is not.
- **IP validation and request hardening**: every target IP passes through `ipaddress.ip_address()`. Malformed input returns `400`; loopback (`127.0.0.0/8`, `::1`), RFC 1918 private, link-local and cloud metadata (`169.254.0.0/16`, `fe80::/10`), multicast, and reserved ranges return `403`. Loopback `Origin` and `Host` checks, path traversal blocking (`403`), a `1 MiB` POST body cap (`413`), API key redaction in errors, and formula-safe CSV export apply to all requests.
- **SQLite persistence, JSON event log, and live SSE**: discovered hosts (tagged `is_simulated`) and `radar_events` rows are stored in WAL-mode SQLite, listed via JSON `GET /api/events`, and streamed as named events over `GET /api/stream`.
- **Dual-mode export**: discovered targets export as JSON or formula-neutralized CSV (`GET`/`POST /api/export?format=json|csv`).
- **CLI, live TUI, and stdio Model Context Protocol server**: ships `agent-gods-eye`, `agent-gods-eye-tui`, and `agent-gods-eye mcp` with tools `agent_gods_eye_execute`, `gods_eye_search`, `gods_eye_host`, `gods_eye_stats`.

## 30-Second Quickstart

```bash
git clone https://github.com/1nc0gn30/agent-gods-eye.git
cd agent-gods-eye
pip install -e .

# Optional: live Shodan results when set; RFC 5737 offline demo catalog when unset
export SHODAN_API_KEY="your_shodan_key"

# Serve the radar UI and REST API on 127.0.0.1:8112
python3 server.py --host 127.0.0.1 --port 8112
```

## Architecture

```mermaid
flowchart LR
    CLI["agent-gods-eye CLI"] --> DAEMON["server.py :8112"]
    TUI["agent-gods-eye-tui"] --> DAEMON
    WEB["public/ radar UI"] --> DAEMON
    MCP["agent-gods-eye mcp\nstdio JSON-RPC 2.0"] --> SHODAN
    DAEMON --> SHODAN["Shodan REST\nor RFC 5737 catalog"]
    DAEMON --> DB[("SQLite WAL\ngodseye.db")]
    DAEMON --> SSE["/api/stream SSE"]
    SSE --> WEB
```

## CLI & API

CLI (`agent-gods-eye`, entry point `agent_gods_eye.cli:main`):

| Command | Reads / talks to |
| :--- | :--- |
| `agent-gods-eye --version`, `--help` | Local package (`2.8.0`) |
| `agent-gods-eye --status`, `agent-gods-eye status [--host 127.0.0.1 --port 8112]` | `GET /api/stats` on the running daemon |
| `agent-gods-eye --json` | Same status query, JSON output |
| `agent-gods-eye search "port:502 modbus" --limit 10 --json` | Shodan REST or offline catalog (`limit` `1..500`) |
| `agent-gods-eye host 198.51.100.42 --json` | Validated public or RFC 5737 IP lookup |
| `agent-gods-eye serve --host 127.0.0.1 --port 8112` | Starts the loopback daemon (`server.py` equivalent) |
| `agent-gods-eye mcp --db godseye.db` | Starts the stdio MCP server |
| `agent-gods-eye-tui --once`, `--json`, `--status` | `:8112` REST API with SQLite fallback |

REST API (bound to `http://127.0.0.1:8112`):

| Method | Endpoint | Notes |
| :--- | :--- | :--- |
| `GET` | `/health`, `/api/health` | `version` (`2.8.0`), `port`, `has_shodan_key`, `mode` |
| `GET` | `/api/info` | Shodan account status (`api_configured`, `plan`, query/scan credits) |
| `GET` | `/api/stats` | Target counts, `unique_countries`, severity distribution |
| `GET`, `POST` | `/api/search` | `q`, `limit` `1..500`, `page` `1..100` |
| `GET` | `/api/host/<ip>` | `400` malformed, `403` loopback/private/metadata |
| `GET` | `/api/targets` | Persisted targets (`limit` `1..500`) |
| `GET` | `/api/events` | Persisted `radar_events` rows |
| `GET` | `/api/stream` | Server-Sent Events (`init`, `search`, `targets_updated`) |
| `GET`, `POST` | `/api/export` | `?format=json` or `?format=csv` |

## Repository Layout

<details>
<summary>Directory tree</summary>

```text
agent-gods-eye/
├── server.py                         # Standalone loopback daemon entrypoint (127.0.0.1:8112)
├── bin/
│   ├── agent-gods-eye                # Portable CLI wrapper (resolves repo or /opt/agent-gods-eye)
│   └── agent-gods-eye-tui            # Live terminal radar telemetry viewer (:8112 + SQLite fallback)
├── public/                           # 3D planetary radar workstation (zero CDN fonts, zero DOM XSS)
│   └── assets/banner.png             # Hero banner
├── src/agent_gods_eye/
│   ├── shodan_client.py              # Shodan REST client, SSRF/IP validator, RFC 5737 offline catalog
│   ├── radar.py                      # Exposure risk scorer & 3D Cartesian coordinate normalizer
│   ├── storage.py                    # WAL-mode SQLite target/search/event store + SSE PubSub
│   ├── server.py                     # Hardened HTTP REST API + SSE streaming server (:8112)
│   ├── mcp_server.py                 # Zero-dependency JSON-RPC 2.0 stdio MCP server (4 tools)
│   └── cli.py                        # agent-gods-eye CLI router (serve, search, host, status, mcp)
└── tests/                            # Pytest security, API, CLI, TUI & MCP verification suite
```

</details>

## Testing & Verification

```bash
PYTHONPATH=src python3 -m pytest -q tests
```

## Support

Agent God's Eye is free and open-access with no paywalls, license keys, or feature gates.

- **Stripe**: [☕ Buy Us a Coffee](https://buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X)
- **Solana Tip**: `GG2eQbVh8ut1BK6j1A2tz7pSySdLpD38BgyEhGcxdXoK` (`solana:GG2eQbVh8ut1BK6j1A2tz7pSySdLpD38BgyEhGcxdXoK`)

---

MIT License. Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform
