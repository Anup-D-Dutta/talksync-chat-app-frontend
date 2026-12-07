import { useEffect, useMemo, useState } from "react";
import {
    Bell,
    CheckCheck,
    EllipsisVertical,
    ListChecks,
    MailOpen,
    MessageSquarePlus,
    Pin,
    PinOff,
    Settings,
    Star,
    Trash2,
    UserPlus,
    Users,
    X,
} from "lucide-react";

import SearchBar from "./SearchBar";
import Avatar from "../common/Avatar";
import ChatCard from "./ChatCard";
import PanelHeader, { IconButton } from "../common/PanelHeader";
import { MenuDivider, MenuItem, PopupMenu } from "../common/PopupMenu";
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
    onNewGroup,
    onShowStarred,
    onOpenSettings,
    onMarkRead,
    onPinChats,
    onDeleteChats,
    notificationCount = 0,
    onOpenNotifications,
}) => {
    const { user } = useAuth();
    const [query, setQuery] = useState("");
    const [showMenu, setShowMenu] = useState(false);
    const [selecting, setSelecting] = useState(false);
    const [selectedIds, setSelectedIds] = useState([]);

    const hasUnread = chats.some((c) => c.unreadCount > 0 && c._id !== selectedChat?._id);

    const stopSelecting = () => {
        setSelecting(false);
        setSelectedIds([]);
    };

    const startSelecting = (chat) => {
        setShowMenu(false);
        setSelecting(true);
        setSelectedIds(chat ? [chat._id] : []);
    };

    const toggleSelected = (chat) =>
        setSelectedIds((prev) => (prev.includes(chat._id) ? prev.filter((id) => id !== chat._id) : [...prev, chat._id]));

    // Chats that disappear (deleted elsewhere) drop out of the selection
    useEffect(() => {
        if (!selecting) return;
        setSelectedIds((prev) => prev.filter((id) => chats.some((c) => c._id === id)));
    }, [chats, selecting]);

    useEffect(() => {
        if (!selecting) return;
        const onKey = (e) => e.key === "Escape" && stopSelecting();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [selecting]);

    const menuAction = (fn) => () => {
        setShowMenu(false);
        fn?.();
    };

    const runOnSelection = async (fn) => {
        const ids = [...selectedIds];
        if (!ids.length) return;
        const done = await fn?.(ids);
        if (done !== false) stopSelecting();
    };

    const selectionAllPinned = selectedIds.length > 0 && selectedIds.every((id) => pinnedIds.map(String).includes(id));
    const selectionHasUnread = chats.some((c) => selectedIds.includes(c._id) && c.unreadCount > 0);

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
            {selecting ? (
                <div className="flex h-16 shrink-0 items-center gap-1 px-2">
                    <IconButton title="Cancel selection" onClick={stopSelecting}>
                        <X size={20} />
                    </IconButton>
                    <h1 className="flex-1 truncate px-1 text-lg font-bold text-zinc-900 dark:text-white">
                        {selectedIds.length ? `${selectedIds.length} selected` : "Select chats"}
                    </h1>
                    <IconButton
                        title="Mark as read"
                        onClick={() => runOnSelection(onMarkRead)}
                        className={selectionHasUnread ? "" : "pointer-events-none opacity-40"}
                    >
                        <MailOpen size={19} />
                    </IconButton>
                    <IconButton
                        title={selectionAllPinned ? "Unpin" : "Pin"}
                        onClick={() => runOnSelection((ids) => onPinChats?.(ids, !selectionAllPinned))}
                        className={selectedIds.length ? "" : "pointer-events-none opacity-40"}
                    >
                        {selectionAllPinned ? <PinOff size={19} /> : <Pin size={19} />}
                    </IconButton>
                    <IconButton
                        title="Delete"
                        onClick={() => runOnSelection(onDeleteChats)}
                        className={selectedIds.length ? "hover:text-red-600! dark:hover:text-red-400!" : "pointer-events-none opacity-40"}
                    >
                        <Trash2 size={19} />
                    </IconButton>
                </div>
            ) : (
                <div className="relative">
                    <PanelHeader title="Chats">
                        {onOpenNotifications && (
                            <IconButton
                                title="Friend requests"
                                onClick={onOpenNotifications}
                                badge={notificationCount}
                                className="md:hidden"
                            >
                                <Bell size={20} />
                            </IconButton>
                        )}
                        <IconButton title="New chat" onClick={onNewChat}>
                            <MessageSquarePlus size={20} />
                        </IconButton>
                        <span data-menu-trigger="">
                            <IconButton title="More options" onClick={() => setShowMenu((v) => !v)}>
                                <EllipsisVertical size={20} />
                            </IconButton>
                        </span>
                    </PanelHeader>

                    {showMenu && (
                        <PopupMenu onDismiss={() => setShowMenu(false)} className="right-3 top-14">
                            <MenuItem icon={Users} label="New group" onClick={menuAction(onNewGroup)} />
                            <MenuItem icon={Star} label="Starred messages" onClick={menuAction(onShowStarred)} />
                            <MenuItem
                                icon={ListChecks}
                                label="Select chats"
                                onClick={() => startSelecting()}
                                disabled={!chats.length}
                            />
                            <MenuItem
                                icon={CheckCheck}
                                label="Mark all as read"
                                onClick={menuAction(() => onMarkRead?.(chats.filter((c) => c.unreadCount > 0).map((c) => c._id)))}
                                disabled={!hasUnread}
                            />
                            <MenuDivider />
                            <MenuItem icon={Settings} label="Profile & settings" onClick={menuAction(onOpenSettings)} />
                        </PopupMenu>
                    )}
                </div>
            )}
            <SearchBar value={query} onChange={setQuery} />

            {/* Friends online right now */}
            {activeNow.length > 0 && !query && !selecting && (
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
                                    selecting={selecting}
                                    selected={selectedIds.includes(chat._id)}
                                    onLongPress={selecting ? toggleSelected : startSelecting}
                                    onClick={() => (selecting ? toggleSelected(chat) : onSelectChat(chat))}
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
