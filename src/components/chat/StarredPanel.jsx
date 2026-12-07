import { useEffect, useState } from "react";
import { ArrowLeft, Mic, Star, StarOff } from "lucide-react";
import toast from "react-hot-toast";

import Avatar from "../common/Avatar";
import useAuth from "../../hooks/useAuth";
import { getStarredMessages } from "../../api/message.api";
import { getErrorMessage } from "../../api/axios";
import { mediaUrl } from "../../utils/media";
import { formatListTime, getChatTitle, idOf } from "../../utils/format";

/** List of my starred messages. Tap one to jump to it in its chat. */
const StarredPanel = ({ starredIds, onBack, onOpen, onUnstar }) => {
    const { user } = useAuth();
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getStarredMessages()
            .then((res) => setItems(res.data.data || []))
            .catch((err) => toast.error(getErrorMessage(err)))
            .finally(() => setLoading(false));
    }, []);

    // Unstarred elsewhere (e.g. in the chat) → drop it from this list too
    const shown = items.filter((m) => starredIds.has(m._id));

    return (
        <div className="flex h-full flex-col">
            <div className="flex h-16 shrink-0 items-center gap-2 px-3">
                <button
                    type="button"
                    onClick={onBack}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                    aria-label="Back to chats"
                >
                    <ArrowLeft size={20} />
                </button>
                <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white">Starred messages</h1>
            </div>

            <div className="flex-1 overflow-y-auto px-2 pb-4">
                {loading && (
                    <div className="space-y-2 p-2">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="h-20 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />
                        ))}
                    </div>
                )}

                {!loading && shown.length === 0 && (
                    <div className="flex flex-col items-center px-8 pt-16 text-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 dark:bg-amber-500/10">
                            <Star size={28} />
                        </div>
                        <h3 className="mt-4 font-semibold text-zinc-900 dark:text-white">No starred messages</h3>
                        <p className="mt-1 text-sm text-zinc-500">
                            Tap ☆ on any message to keep it here for later.
                        </p>
                    </div>
                )}

                {shown.map((m) => {
                    const mine = idOf(m.sender) === user?._id;
                    const image = m.type === "image" && m.attachments?.[0]?.url;
                    const where = m.chat?.isGroupChat ? m.chat.name : mine ? getChatTitle(m.chat, user?._id) : "You";

                    return (
                        <div
                            key={m._id}
                            role="button"
                            tabIndex={0}
                            onClick={() => onOpen(m)}
                            onKeyDown={(e) => e.key === "Enter" && onOpen(m)}
                            className="group flex cursor-pointer gap-3 rounded-2xl px-3 py-3 transition hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
                        >
                            <Avatar src={m.sender?.avatar?.url} name={m.sender?.name} size={40} />

                            <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                    <p className="truncate text-sm text-zinc-500">
                                        <span className="font-semibold text-zinc-900 dark:text-white">{mine ? "You" : m.sender?.name}</span>
                                        {" ▸ "}{where}
                                    </p>
                                    <span className="shrink-0 text-[11px] text-zinc-400">{formatListTime(m.createdAt)}</span>
                                </div>

                                <div className="mt-1.5 inline-block max-w-full rounded-2xl rounded-tl-md bg-zinc-100 px-3 py-2 text-sm text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100">
                                    {image && (
                                        <img
                                            src={mediaUrl(image)}
                                            alt=""
                                            loading="lazy"
                                            className="mb-1 max-h-40 rounded-lg object-cover"
                                        />
                                    )}
                                    {m.type === "audio" && (
                                        <span className="flex items-center gap-1.5 text-zinc-500"><Mic size={15} /> Voice message</span>
                                    )}
                                    {m.content && <p className="line-clamp-4 whitespace-pre-wrap break-words">{m.content}</p>}
                                </div>
                            </div>

                            <button
                                type="button"
                                title="Unstar"
                                aria-label="Unstar"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onUnstar(m);
                                }}
                                className="self-start rounded-full p-2 text-amber-500 transition hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-500/10"
                            >
                                <StarOff size={16} />
                            </button>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default StarredPanel;
