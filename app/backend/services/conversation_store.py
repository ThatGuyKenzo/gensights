import asyncio
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone


@dataclass
class Message:
    id: str
    role: str
    content: str
    timestamp: str


@dataclass
class Conversation:
    id: str
    title: str
    created_at: str
    messages: list[Message] = field(default_factory=list)

    @property
    def message_count(self) -> int:
        return len(self.messages)


class ConversationStore:
    def __init__(self):
        self._store: dict[str, Conversation] = {}
        self._lock = asyncio.Lock()

    async def create(self) -> Conversation:
        conv = Conversation(
            id=str(uuid.uuid4()),
            title="New Conversation",
            created_at=datetime.now(timezone.utc).isoformat(),
        )
        async with self._lock:
            self._store[conv.id] = conv
        return conv

    async def get(self, id: str) -> Conversation | None:
        async with self._lock:
            return self._store.get(id)

    async def list(self) -> list[Conversation]:
        async with self._lock:
            return sorted(
                self._store.values(),
                key=lambda c: c.created_at,
                reverse=True,
            )

    async def delete(self, id: str) -> bool:
        async with self._lock:
            if id not in self._store:
                return False
            del self._store[id]
            return True

    async def add_message(self, id: str, role: str, content: str) -> None:
        async with self._lock:
            conv = self._store.get(id)
            if conv is None:
                return
            msg = Message(
                id=str(uuid.uuid4()),
                role=role,
                content=content,
                timestamp=datetime.now(timezone.utc).isoformat(),
            )
            conv.messages.append(msg)
            # Set title from first user message
            user_msgs = [m for m in conv.messages if m.role == "user"]
            if len(user_msgs) == 1 and role == "user":
                conv.title = content[:60]
