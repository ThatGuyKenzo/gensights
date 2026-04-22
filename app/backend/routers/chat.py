import json
import logging

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from backend.services.agent_service import stream_agent_response
from backend.services.conversation_store import ConversationStore

logger = logging.getLogger(__name__)

router = APIRouter()
store = ConversationStore()


class ChatRequest(BaseModel):
    conversation_id: str
    messages: list[dict]


class ConversationOut(BaseModel):
    id: str
    title: str
    created_at: str
    message_count: int


class MessageOut(BaseModel):
    id: str
    role: str
    content: str
    timestamp: str


@router.post("/chat")
async def chat(req: ChatRequest, request: Request):
    conv = await store.get(req.conversation_id)
    if conv is None:
        raise HTTPException(status_code=404, detail="Conversation not found")

    user_content = req.messages[-1]["content"] if req.messages else ""
    await store.add_message(req.conversation_id, "user", user_content)

    user_token = request.headers.get("x-forwarded-access-token")

    async def generate():
        assembled = ""
        try:
            async for line in stream_agent_response(req.messages, user_token):
                yield line
                try:
                    ev = json.loads(line)
                    if ev.get("t") == "delta":
                        assembled += ev.get("text", "")
                except json.JSONDecodeError:
                    pass
        except Exception as exc:
            logger.exception("Agent stream error")
            yield json.dumps({"t": "delta", "text": f"\n\nAgent endpoint error: {exc}"}) + "\n"
        finally:
            if assembled:
                await store.add_message(req.conversation_id, "assistant", assembled)

    return StreamingResponse(
        generate(),
        media_type="application/x-ndjson",
        headers={"Cache-Control": "no-cache"},
    )


@router.get("/conversations", response_model=list[ConversationOut])
async def list_conversations():
    convs = await store.list()
    return [
        ConversationOut(
            id=c.id,
            title=c.title,
            created_at=c.created_at,
            message_count=c.message_count,
        )
        for c in convs
    ]


@router.post("/conversations", response_model=ConversationOut)
async def create_conversation():
    conv = await store.create()
    return ConversationOut(
        id=conv.id,
        title=conv.title,
        created_at=conv.created_at,
        message_count=0,
    )


@router.delete("/conversations/{id}", status_code=204)
async def delete_conversation(id: str):
    deleted = await store.delete(id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Conversation not found")


@router.get("/conversations/{id}/messages", response_model=list[MessageOut])
async def get_messages(id: str):
    conv = await store.get(id)
    if conv is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return [
        MessageOut(id=m.id, role=m.role, content=m.content, timestamp=m.timestamp)
        for m in conv.messages
    ]
