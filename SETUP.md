# Setup

Before deploying, fill in the placeholders below. Every placeholder is wrapped in angle brackets so you can grep for `<YOUR_` to find them.

## Required placeholders

| File | Line | Placeholder | What to set it to |
|------|------|-------------|-------------------|
| `databricks.yml` | `workspace.host` | `<YOUR_WORKSPACE_HOST>` | Your Databricks workspace URL, e.g. `https://adb-1234567890123456.7.azuredatabricks.net` |
| `databricks.yml` | `workspace.profile` | `<YOUR_CLI_PROFILE>` | Databricks CLI profile name (from `~/.databrickscfg`). Alternatively, delete the `profile:` line and rely on `DATABRICKS_HOST` / `DATABRICKS_TOKEN` env vars. |
| `app/app.yaml` | `MAAB_ENDPOINT_NAME` | `<YOUR_MAAB_ENDPOINT_NAME>` | Name of the Model Serving endpoint hosting your Multi-Agent Supervisor (e.g. `mas-xxxxxxxx-endpoint`). Find it under **Serving** in the workspace UI. |

## Optional configuration

| File | Key | Default | Notes |
|------|-----|---------|-------|
| `app/app.yaml` | `MAAB_KNOWLEDGE_ASSISTANT_TOOLS` | `""` | Comma-separated list of tool names the supervisor emits for Knowledge Assistant sub-agents (e.g. `docs_ka,policy_ka`). Leave empty if the agent only uses Genie + UC function tools. Tool names not matching the UC function pattern and not in this list are classified as Genie. |

## Quickstart

```bash
# 1. Authenticate the CLI against your workspace
databricks auth login --host <YOUR_WORKSPACE_HOST> --profile <YOUR_CLI_PROFILE>

# 2. Fill in the placeholders above (databricks.yml + app/app.yaml)

# 3. Build the frontend bundle (served as static files by FastAPI)
cd app/frontend && npm install && npm run build && cd ../..

# 4. Validate and deploy the Databricks Asset Bundle
databricks bundle validate
databricks bundle deploy

# 5. Start the app
databricks apps start gensights-chat
```

## Local development

```bash
# Backend
cd app
pip install -r requirements.txt
export MAAB_ENDPOINT_NAME="<YOUR_MAAB_ENDPOINT_NAME>"
uvicorn backend.main:app --reload --port 8000

# Frontend (separate terminal)
cd app/frontend
npm install
npm run dev   # http://localhost:5173, proxied to backend on :8000
```

## What you still need to build outside this repo

This repo is only the **chat frontend + FastAPI proxy**. The Multi-Agent Supervisor it talks to must already exist in your workspace. Typically that means:

1. A Multi-Agent Supervisor agent configured in AI Builder, with Genie spaces, UC function tools, and/or Knowledge Assistants as sub-agents.
2. The supervisor deployed as a Model Serving endpoint — its name goes into `MAAB_ENDPOINT_NAME`.
3. The app's service principal (created automatically by `databricks bundle deploy`) granted `CAN_QUERY` on that endpoint, or `user_api_scopes: [serving.serving-endpoints]` on the app (already set in `databricks.yml`) so on-behalf-of-user auth is used.
