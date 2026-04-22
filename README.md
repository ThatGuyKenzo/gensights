# gensights

A minimal chat frontend for a Databricks **Multi-Agent Supervisor** (AI Builder) endpoint. React + FastAPI, packaged as a Databricks App.

- **Backend:** FastAPI proxy that forwards user prompts to the supervisor's streaming Responses API, and classifies each emitted tool call as a UC function, Genie query, or Knowledge Assistant lookup so the UI can style them distinctly.
- **Frontend:** React + Vite + Tailwind. Streams tokens, renders tool-call provenance chips, and keeps conversation history in memory.
- **Deploy target:** Databricks Apps, configured as a Databricks Asset Bundle.

## Architecture

![Architecture](./docs/architecture.png)

Mermaid source: [`docs/architecture.mmd`](./docs/architecture.mmd)

## Getting started

See [`SETUP.md`](./SETUP.md) for the list of placeholders you need to fill in and the deploy steps.

## Layout

```
.
├── databricks.yml          # Asset Bundle — workspace + app resource
├── SETUP.md                # Placeholders + deploy instructions
└── app/
    ├── app.yaml            # Databricks Apps runtime config (command + env)
    ├── requirements.txt
    ├── backend/            # FastAPI: /api/chat streams NDJSON from the supervisor
    └── frontend/           # Vite React app, built into backend's static mount
```
