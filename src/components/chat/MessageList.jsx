import { useEffect, useLayoutEffect, useRef } from "react";
import { MessageCircle } from "lucide-react";

import MessageBubble from "./MessageBubble";
import { formatDay, idOf, isCallMessage, isSameDay } from "../../utils/format";

const GROUP_GAP_MS = 5 * 60 * 1000;

const MessageList = ({
    chatId,
    messages,
    currentUser,
    isGroup,
    loading,
    typing,
    highlightId,
    onReply,
    onEdit,
    onDelete,
    onCallBack,
    onReact,
    onOpenImage,
    nameOf,
    starredIds,
    onStar,
    selectedId,
    onLongPress,
}) => {
    const scrollRef = useRef(null);
    const nearBottomRef = useRef(true);
    const lastCountRef = useRef(0);

    // Jump to the bottom when a chat opens
    useLayoutEffect(() => {
        nearBottomRef.current = true;
        lastCountRef.current = 0;
    }, [chatId]);

    useLayoutEffect(() => {
        const el = scrollRef.current;

        if (!el) return;

        const grew = messages.length > lastCountRef.current;
        const first = lastCountRef.current === 0;
        const lastMsg = messages[messages.length - 1];
        const mine = lastMsg && idOf(lastMsg.sender) === currentUser?._id;

        if (first) {
            el.scrollTop = el.scrollHeight;
        } else if (grew && (nearBottomRef.current || mine)) {
            el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
        }

        lastCountRef.current = messages.length;
    }, [messages, currentUser?._id]);

    // Keep the typing indicator visible
    useEffect(() => {
        const el = scrollRef.current;
        if (typing && el && nearBottomRef.current) {
            el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
        }
    }, [typing]);

    const onScroll = () => {
        const el = scrollRef.current;
        if (!el) return;
        nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    };

    return (
        <div
            ref={scrollRef}
            onScroll={onScroll}
            className="chat-bg flex-1 overflow-y-auto px-3 py-4 sm:px-6"
        >
            {loading && (
                <div className="space-y-3">
                    {[60, 40, 70, 35, 55].map((w, i) => (
                        <div key={i} className={`flex ${i % 2 ? "justify-end" : ""}`}>
                            <div className="h-10 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800" style={{ width: `${w}%` }} />
                        </div>
                    ))}
                </div>
            )}

            {!loading && messages.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-indigo-600 shadow-sm dark:bg-zinc-800 dark:text-indigo-400">
                        <MessageCircle size={28} />
                    </div>
                    <p className="mt-4 font-semibold text-zinc-800 dark:text-zinc-100">No messages yet</p>
                    <p className="mt-1 text-sm text-zinc-500">Send a message or start a call.</p>
                </div>
            )}

            {!loading && messages.map((message, index) => {
                const prev = messages[index - 1];
                const next = messages[index + 1];
                const own = idOf(message.sender) === currentUser?._id;

                const newDay = !prev || !isSameDay(prev.createdAt, message.createdAt);

                const sameAuthorAs = (other) =>
                    other &&
                    idOf(other.sender) === idOf(message.sender) &&
                    !isCallMessage(other) &&
                    Math.abs(new Date(other.createdAt) - new Date(message.createdAt)) < GROUP_GAP_MS &&
                    isSameDay(other.createdAt, message.createdAt);

                const firstInGroup = newDay || !sameAuthorAs(prev);
                const lastInGroup = !sameAuthorAs(next);

                return (
                    <div key={message._id} id={`msg-${message._id}`} className="scroll-mt-24">
                        {newDay && (
                            <div className="sticky top-0 z-10 my-4 flex justify-center">
                                <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-zinc-500 shadow-sm backdrop-blur dark:bg-zinc-800/90 dark:text-zinc-400">
                                    {formatDay(message.createdAt)}
                                </span>
                            </div>
                        )}

                        <div className={`${firstInGroup ? "mt-3" : "mt-0.5"} ${message.reactions?.length ? "mb-2" : ""}`}>
                            <MessageBubble
                                message={message}
                                own={own}
                                isGroup={isGroup}
                                firstInGroup={firstInGroup}
                                lastInGroup={lastInGroup}
                                highlighted={highlightId === message._id}
                                onReply={onReply}
                                onEdit={onEdit}
                                onDelete={onDelete}
                                onCallBack={onCallBack}
                                onReact={onReact}
                                onOpenImage={onOpenImage}
                                starred={!!starredIds?.has(message._id)}
                                onStar={onStar}
                                selected={selectedId === message._id}
                                selectionActive={!!selectedId}
                                onLongPress={onLongPress}
                                userId={currentUser?._id}
                                nameOf={nameOf}
                            />
                        </div>
                    </div>
                );
            })}

            {typing && (
                <div className="mt-3 flex">
                    <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-sm dark:bg-zinc-800">
                        <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.3s]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.15s]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400" />
                    </div>
                </div>
            )}
        </div>
    );
};

export default MessageList;
