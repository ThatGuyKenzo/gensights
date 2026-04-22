import pytest
import asyncio
from backend.services.conversation_store import ConversationStore


@pytest.fixture
def store():
    return ConversationStore()


@pytest.mark.asyncio
async def test_create_returns_conversation_with_empty_messages(store):
    conv = await store.create()
    assert conv.id
    assert conv.title == "New Conversation"
    assert conv.messages == []
    assert conv.message_count == 0


@pytest.mark.asyncio
async def test_get_returns_created_conversation(store):
    conv = await store.create()
    found = await store.get(conv.id)
    assert found is not None
    assert found.id == conv.id


@pytest.mark.asyncio
async def test_get_unknown_id_returns_none(store):
    result = await store.get("does-not-exist")
    assert result is None


@pytest.mark.asyncio
async def test_list_returns_newest_first(store):
    a = await store.create()
    b = await store.create()
    convs = await store.list()
    assert convs[0].id == b.id
    assert convs[1].id == a.id


@pytest.mark.asyncio
async def test_delete_removes_conversation(store):
    conv = await store.create()
    deleted = await store.delete(conv.id)
    assert deleted is True
    assert await store.get(conv.id) is None


@pytest.mark.asyncio
async def test_delete_unknown_id_returns_false(store):
    result = await store.delete("does-not-exist")
    assert result is False


@pytest.mark.asyncio
async def test_add_message_appends_and_sets_title(store):
    conv = await store.create()
    await store.add_message(conv.id, "user", "Oreo P&L for Q1 2025")
    updated = await store.get(conv.id)
    assert updated is not None
    assert len(updated.messages) == 1
    assert updated.messages[0].role == "user"
    assert updated.messages[0].content == "Oreo P&L for Q1 2025"
    assert updated.title == "Oreo P&L for Q1 2025"
    assert updated.message_count == 1


@pytest.mark.asyncio
async def test_add_message_title_set_only_on_first_user_message(store):
    conv = await store.create()
    await store.add_message(conv.id, "user", "First question")
    await store.add_message(conv.id, "assistant", "Here is the answer")
    await store.add_message(conv.id, "user", "Second question")
    updated = await store.get(conv.id)
    assert updated is not None
    assert updated.title == "First question"


@pytest.mark.asyncio
async def test_add_message_title_truncated_to_60_chars(store):
    conv = await store.create()
    long_message = "A" * 80
    await store.add_message(conv.id, "user", long_message)
    updated = await store.get(conv.id)
    assert updated is not None
    assert updated.title == "A" * 60


@pytest.mark.asyncio
async def test_add_message_unknown_id_is_noop(store):
    await store.add_message("does-not-exist", "user", "hello")
    # No exception raised
