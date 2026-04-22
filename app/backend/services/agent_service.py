import json
import os
import re
from collections.abc import AsyncIterator

import httpx
from databricks.sdk import WorkspaceClient

ENDPOINT_NAME = os.environ["MAAB_ENDPOINT_NAME"]
_workspace_client = WorkspaceClient()

# UC functions serialize as <catalog>__<schema>__<function>.
# Segments may contain hyphens (e.g. my-catalog__my-schema__tvf_foo).
_UC_FUNCTION_RE = re.compile(r"^[A-Za-z_][\w-]*__[A-Za-z_][\w-]*__[A-Za-z_][\w-]*$")

# Comma-separated list of tool names the supervisor emits for Knowledge Assistant
# sub-agents. Anything not matching the UC function pattern and not in this
# allowlist falls back to Genie.
_KA_TOOL_NAMES = {
    n.strip() for n in os.environ.get("MAAB_KNOWLEDGE_ASSISTANT_TOOLS", "").split(",") if n.strip()
}


def _classify_tool(name: str) -> str:
    n = name or ""
    if _UC_FUNCTION_RE.match(n):
        return "uc_function"
    if n in _KA_TOOL_NAMES or "knowledge" in n.lower():
        return "knowledge_assistant"
    return "genie"


def _line(obj: dict) -> str:
    return json.dumps(obj, separators=(",", ":")) + "\n"


async def stream_agent_response(
    messages: list[dict],
    user_access_token: str | None = None,
) -> AsyncIterator[str]:
    invocations_url = f"{_workspace_client.config.host.rstrip('/')}/serving-endpoints/{ENDPOINT_NAME}/invocations"
    headers: dict[str, str] = {"Content-Type": "application/json"}
    if user_access_token:
        headers["Authorization"] = f"Bearer {user_access_token}"
    else:
        headers.update(_workspace_client.config.authenticate())

    payload = {"input": messages, "stream": True}
    current_item_id: str | None = None

    async with httpx.AsyncClient(timeout=120) as client:
        async with client.stream(
            "POST", invocations_url, headers=headers, json=payload
        ) as resp:
            if resp.status_code >= 400:
                body = (await resp.aread()).decode("utf-8", errors="replace")
                raise httpx.HTTPStatusError(
                    f"{resp.status_code} from {invocations_url}: {body}",
                    request=resp.request,
                    response=resp,
                )
            async for line in resp.aiter_lines():
                if not line.startswith("data: "):
                    continue
                data_str = line[6:]
                if data_str == "[DONE]":
                    break
                try:
                    event = json.loads(data_str)
                except json.JSONDecodeError:
                    continue

                et = event.get("type")
                if et == "response.output_text.delta":
                    delta = event.get("delta", "")
                    item_id = event.get("item_id")
                    if item_id and item_id != current_item_id:
                        current_item_id = item_id
                        yield _line({"t": "block", "id": item_id})
                    if delta:
                        yield _line({"t": "delta", "text": delta})
                elif et == "response.output_item.done":
                    item = event.get("item") or {}
                    if item.get("type") == "function_call":
                        name = item.get("name") or ""
                        yield _line({"t": "tool", "name": name, "kind": _classify_tool(name)})
