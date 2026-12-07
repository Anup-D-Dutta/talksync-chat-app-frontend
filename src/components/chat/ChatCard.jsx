import { Check, CheckCheck, Phone, Pin, PinOff, Video } from "lucide-react";

import useAuth from "../../hooks/useAuth";
import Avatar from "../common/Avatar";
import {
    formatListTime,
    getChatAvatar,
    getChatTitle,
    idOf,
    isCallMessage,
    isReadByOthers,
    messagePreview,
} from "../../utils/format";

const ChatCard = ({ chat, active, online, typing, pinned, onClick, onTogglePin, selecting, selected, onLongPress }) => {
    const { user } = useAuth();

    const name = getChatTitle(chat, user?._id);
    const avatar = getChatAvatar(chat, user?._id);
    const last = chat.lastMessage;
    const unread = active ? 0 : chat.unreadCount || 0;

    const isOwnLast = last && idOf(last.sender) === user?._id && !isCallMessage(last) && !last.isDeleted;
    const CallIcon = last?.type === "audioCall" ? Phone : Video;

    return (
        <div
            role="button"
            tabIndex={0}
            onClick={onClick}
            onKeyDown={(e) => e.key === "Enter" && onClick?.()}
            onContextMenu={(e) => {
                // Long-press on phones (right-click on computers) starts selecting
                if (!onLongPress) return;
                e.preventDefault();
                onLongPress(chat);
            }}
            aria-pressed={selecting ? selected : undefined}
            className={`
                chat-card group relative flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition
                ${selected
                    ? "bg-indigo-50 dark:bg-indigo-500/15"
                    : active && !selecting
                    ? "bg-indigo-50 ring-1 ring-indigo-100 dark:bg-indigo-500/10 dark:ring-indigo-500/20"
                    : "hover:bg-zinc-100 dark:hover:bg-zinc-800/60"}
            `}
        >
            {active && !selecting && <span className="absolute inset-y-3 left-0 w-1 rounded-full bg-indigo-600" />}
            <span className="relative shrink-0">
                <Avatar src={avatar} name={name} size={48} online={online && !selecting} />
                {selecting && selected && (
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white ring-2 ring-white dark:ring-zinc-900">
                        <Check size={13} strokeWidth={3} />
                    </span>
                )}
            </span>

            <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate font-semibold text-zinc-900 dark:text-white">
                        {name}
                    </h3>
                    <span className="flex shrink-0 items-center gap-1.5">
                        {selecting && pinned && <Pin size={13} className="text-indigo-500" />}
                        {onTogglePin && !selecting && (
                            <button
                                type="button"
                                title={pinned ? "Unpin chat" : "Pin chat"}
                                aria-label={pinned ? "Unpin chat" : "Pin chat"}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onTogglePin(chat);
                                }}
                                className={`rounded-md p-0.5 transition ${pinned
                                    ? "text-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-300"
                                    : "text-zinc-400 opacity-0 hover:text-indigo-600 group-hover:opacity-100 focus:opacity-100"}`}
                            >
                                {pinned
                                    ? <><Pin size={13} className="group-hover:hidden" /><PinOff size={13} className="hidden group-hover:block" /></>
                                    : <Pin size={13} />}
                            </button>
                        )}
                        <span className={`text-[11px] ${unread ? "font-semibold text-indigo-600 dark:text-indigo-400" : "text-zinc-400"}`}>
                            {formatListTime(last?.createdAt)}
                        </span>
                    </span>
                </div>
                <div className="mt-0.5 flex items-center gap-1.5">
                    {typing ? (
                        <p className="truncate text-sm font-medium text-indigo-600 dark:text-indigo-400">
                            typing…
                        </p>
                    ) : (
                        <>
                            {isOwnLast && (
                                isReadByOthers(last)
                                    ? <CheckCheck size={15} className="shrink-0 text-sky-500" />
                                    : <Check size={15} className="shrink-0 text-zinc-400" />
                            )}

                            {isCallMessage(last) && (
                                <CallIcon size={14} className={`shrink-0 ${["missed", "cancelled"].includes(last.call?.status) ? "text-red-500" : "text-zinc-400"}`} />
                            )}

                            <p className={`truncate text-sm ${unread ? "font-medium text-zinc-800 dark:text-zinc-200" : "text-zinc-500 dark:text-zinc-400"} ${last?.isDeleted ? "italic" : ""}`}>
                                {last ? messagePreview(last, user?._id) : "Say hi 👋"}
                            </p>
                        </>
                    )}

                    {unread > 0 && (
                        <span className="ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[11px] font-bold text-white">
                            {unread > 99 ? "99+" : unread}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ChatCard;
