import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch


@pytest.fixture
def client():
    from backend.main import app
    return TestClient(app)


def test_post_conversations_creates_conversation(client):
    resp = client.post("/api/conversations")
    assert resp.status_code == 200
    data = resp.json()
    assert "id" in data
    assert "title" in data
    assert "created_at" in data
    assert data["message_count"] == 0


def test_get_conversations_returns_list(client):
    client.post("/api/conversations")
    resp = client.get("/api/conversations")
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)


def test_delete_conversation(client):
    create = client.post("/api/conversations")
    conv_id = create.json()["id"]
    resp = client.delete(f"/api/conversations/{conv_id}")
    assert resp.status_code == 204


def test_delete_nonexistent_conversation_returns_404(client):
    resp = client.delete("/api/conversations/does-not-exist")
    assert resp.status_code == 404


def test_get_conversation_messages_empty(client):
    create = client.post("/api/conversations")
    conv_id = create.json()["id"]
    resp = client.get(f"/api/conversations/{conv_id}/messages")
    assert resp.status_code == 200
    assert resp.json() == []


def test_get_conversation_messages_unknown_id(client):
    resp = client.get("/api/conversations/does-not-exist/messages")
    assert resp.status_code == 404


async def mock_stream(messages):
    yield "Hello "
    yield "world"


def test_post_chat_streams_response(client):
    create = client.post("/api/conversations")
    conv_id = create.json()["id"]

    with patch(
        "backend.routers.chat.stream_agent_response",
        side_effect=mock_stream,
    ):
        resp = client.post(
            "/api/chat",
            json={
                "conversation_id": conv_id,
                "messages": [{"role": "user", "content": "Hello"}],
            },
        )
    assert resp.status_code == 200
    assert "Hello" in resp.text or "world" in resp.text
