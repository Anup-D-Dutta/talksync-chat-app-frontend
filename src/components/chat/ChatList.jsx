import { useMemo, useState } from "react";
import { MessageSquarePlus, UserPlus } from "lucide-react";

import SearchBar from "./SearchBar";
import Avatar from "../common/Avatar";
import ChatCard from "./ChatCard";
import PanelHeader, { IconButton } from "../common/PanelHeader";
import useAuth from "../../hooks/useAuth";
import { getChatTitle, getOtherMember } from "../../utils/format";

const ChatList = ({
    chats = [],
    loading = false,
    selectedChat,
    onSelectChat,
    onNewChat,
    onlineUsers = [],
    typingChats = {},
    pinnedIds = [],
    onTogglePin,
}) => {
    const { user } = useAuth();
    const [query, setQuery] = useState("");

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();

        if (!q) return chats;

        return chats.filter((chat) => {
            const other = getOtherMember(chat, user?._id);
            return (
                getChatTitle(chat, user?._id).toLowerCase().includes(q) ||
                other?.username?.toLowerCase().includes(q)
            );
        });
    }, [chats, query, user?._id]);

    const activeNow = chats
        .filter((c) => !c.isGroupChat)
        .map((chat) => ({ chat, other: getOtherMember(chat, user?._id) }))
        .filter(({ other }) => other && onlineUsers.includes(other._id))
        .slice(0, 12);

    // Pinned chats first (in the order they were pinned), then the rest
    const pinnedSet = new Set(pinnedIds.map(String));
    const pinned = pinnedIds
        .map((id) => filtered.find((c) => c._id === String(id)))
        .filter(Boolean);
    const others = filtered.filter((c) => !pinnedSet.has(c._id));

    const sections = [
        { id: "pinned", label: "📌 Pinned", items: pinned },
        { id: "all", label: "All chats", items: others },
    ];

    return (
        <div className="flex h-full flex-col">
            <PanelHeader title="Chats">
                <IconButton title="New chat" onClick={onNewChat}>
                    <MessageSquarePlus size={20} />
                </IconButton>
            </PanelHeader>
            <SearchBar value={query} onChange={setQuery} />

            {/* Friends online right now */}
            {activeNow.length > 0 && !query && (
                <div className="px-4 pb-3">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Active now</p>
                    <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
                        {activeNow.map(({ chat, other }) => (
                            <button
                                key={chat._id}
                                type="button"
                                onClick={() => onSelectChat(chat)}
                                className="group flex w-14 shrink-0 flex-col items-center gap-1"
                                title={other.name}
                            >
                                <span className="rounded-full bg-linear-to-br from-indigo-500 to-fuchsia-500 p-[2px] transition group-hover:scale-105">
                                    <span className="block rounded-full bg-white p-[2px] dark:bg-zinc-900">
                                        <Avatar src={other.avatar?.url} name={other.name} size={46} online />
                                    </span>
                                </span>
                                <span className="w-full truncate text-center text-[11px] text-zinc-600 dark:text-zinc-400">
                                    {other.name?.split(" ")[0]}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
                {loading && (
                    <div className="space-y-2 p-2">
                        {[0, 1, 2, 3, 4].map((i) => (
                            <div key={i} className="flex items-center gap-3">
                                <div className="h-12 w-12 animate-pulse rounded-full bg-zinc-100 dark:bg-zinc-800" />
                                <div className="flex-1 space-y-2">
                                    <div className="h-3 w-1/2 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
                                    <div className="h-3 w-3/4 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {!loading && chats.length === 0 && (
                    <div className="flex flex-col items-center px-8 pt-16 text-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                            <UserPlus size={28} />
                        </div>
                        <h3 className="mt-4 font-semibold text-zinc-900 dark:text-white">No chats yet</h3>
                        <p className="mt-1 text-sm text-zinc-500">
                            Add friends to start chatting and calling.
                        </p>
                        <button
                            onClick={onNewChat}
                            className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/30 transition hover:bg-indigo-500"
                        >
                            Find people
                        </button>
                    </div>
                )}

                {!loading && chats.length > 0 && filtered.length === 0 && (
                    <p className="px-4 pt-10 text-center text-sm text-zinc-500">
                        No chats match “{query}”.
                    </p>
                )}

                {sections.map((section) => section.items.length > 0 && (
                    <div key={section.id} className="mb-1">
                        {pinned.length > 0 && (
                            <p className="flex items-center gap-1.5 px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                                {section.label}
                            </p>
                        )}
                        {section.items.map((chat) => {
                            const other = getOtherMember(chat, user?._id);
                            return (
                                <ChatCard
                                    key={chat._id}
                                    chat={chat}
                                    active={selectedChat?._id === chat._id}
                                    online={!!other && onlineUsers.includes(other._id)}
                                    typing={!!typingChats[chat._id]}
                                    pinned={pinnedSet.has(chat._id)}
                                    onTogglePin={onTogglePin}
                                    onClick={() => onSelectChat(chat)}
                                />
                            );
                        })}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default ChatList;
