import type { Conversation } from "../types";
import { useCurrentUser } from "../hooks/useCurrentUser";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onNew: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

function initials(nameOrEmail: string | null | undefined): string {
  if (!nameOrEmail) return "?";
  const base = nameOrEmail.split("@")[0];
  const parts = base.split(/[.\-_\s]+/).filter(Boolean);
  if (parts.length === 0) return base.slice(0, 2).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function Sidebar({
  conversations,
  activeId,
  onNew,
  onSelect,
  onDelete,
}: SidebarProps) {
  const user = useCurrentUser();
  const primary = user?.display_name || user?.email || user?.username || "";
  const secondary = user?.email && user.email !== primary ? user.email : null;
  return (
    <div className="w-64 flex-shrink-0 bg-[#472F7A] text-white flex flex-col h-full">
      <div className="p-3 border-b border-white/10">
        <button
          onClick={onNew}
          className="w-full bg-white/10 hover:bg-white/20 text-white text-sm font-semibold py-2 rounded-lg transition-colors"
        >
          + New Chat
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {conversations.map((conv) => (
          <div
            key={conv.id}
            onClick={() => onSelect(conv.id)}
            className={[
              "group flex items-center justify-between px-3 py-2.5 cursor-pointer transition-colors border-l-2",
              activeId === conv.id
                ? "border-white bg-white/10"
                : "border-transparent hover:bg-white/5",
            ].join(" ")}
          >
            <span className="text-sm text-white/90 truncate flex-1 mr-2">
              {conv.title}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(conv.id);
              }}
              className="opacity-0 group-hover:opacity-100 text-white/60 hover:text-red-300 transition-all text-xs px-1"
              title="Delete conversation"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      <div className="p-3 border-t border-white/10 space-y-2">
        {user?.authenticated && (
          <div className="flex items-center gap-2 px-1">
            <div className="flex-shrink-0 w-7 h-7 rounded-full bg-white text-[#472F7A] text-xs font-semibold flex items-center justify-center">
              {initials(user.email || user.username)}
            </div>
            <div className="min-w-0">
              <div className="text-xs text-white truncate" title={primary}>{primary}</div>
              {secondary && (
                <div className="text-[10px] text-white/60 truncate" title={secondary}>{secondary}</div>
              )}
            </div>
          </div>
        )}
        <p className="text-xs text-white/50 text-center">Gensights · MAAB</p>
      </div>
    </div>
  );
}
