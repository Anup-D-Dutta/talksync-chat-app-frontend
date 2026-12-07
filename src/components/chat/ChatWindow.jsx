import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import toast from "react-hot-toast";

import useAuth from "../../hooks/useAuth";
import useCall from "../../context/CallContext";
import ChatHeader from "./ChatHeader";
import MessageActionBar from "./MessageActionBar";
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";
import ImageLightbox from "./ImageLightbox";
import { mediaUrl } from "../../utils/media";
import socket from "../../socket/socket";
import { SOCKET_EVENTS } from "../../socket/events";
import { deleteMessage, getMessages, markChatAsRead, reactToMessage } from "../../api/message.api";
import { getErrorMessage } from "../../api/axios";
import { getOtherMember, idOf } from "../../utils/format";

const upsert = (list, message) => {
    const index = list.findIndex((m) => m._id === message._id);
    if (index === -1) return [...list, message];
    const next = [...list];
    next[index] = { ...next[index], ...message };
    return next;
};

const ChatWindow = ({
    chat,
    online,
    lastSeen,
    openImageId,
    onImageOpened,
    highlightId,
    messageRefreshKey,
    onBack,
    onShowProfile,
    onSearch,
    onMessagesChange,
    onCloseChat,
    onClearChat,
    onDeleteChat,
    onChatRead,
    starredIds,
    onToggleStar,
}) => {
    const { user } = useAuth();
    const { call, startCall } = useCall();

    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [typing, setTyping] = useState(false);
    const [composer, setComposer] = useState(null); // { mode: "reply" | "edit", message }
    const [droppedFile, setDroppedFile] = useState(null);
    const [dragging, setDragging] = useState(false);
    const [lightbox, setLightbox] = useState(null); // index into images

    const chatId = chat?._id;
    const chatIdRef = useRef(chatId);
    chatIdRef.current = chatId;

    const typingTimer = useRef(null);

    const markRead = useCallback(async (id) => {
        try {
            await markChatAsRead(id);
            onChatRead?.(id);
        } catch {
            /* not critical */
        }
    }, [onChatRead]);

    // Load messages when the chat changes (or after "clear chat")
    useEffect(() => {
        if (!chatId) return;

        let cancelled = false;

        setMessages([]);
        setLoading(true);
        setTyping(false);
        setComposer(null);

        getMessages(chatId)
            .then((res) => {
                if (cancelled) return;
                setMessages(res.data.data.messages || []);
                markRead(chatId);
            })
            .catch((err) => {
                if (!cancelled) toast.error(getErrorMessage(err, "Couldn't load messages."));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [chatId, messageRefreshKey, markRead]);

    // Join the chat room (needed for typing indicators); re-join after reconnects
    useEffect(() => {
        if (!chatId) return;

        const join = () => socket.emit(SOCKET_EVENTS.JOIN_CHAT, chatId);

        join();
        socket.on("connect", join);

        return () => {
            socket.off("connect", join);
            socket.emit(SOCKET_EVENTS.LEAVE_CHAT, chatId);
        };
    }, [chatId]);

    // Live updates for this chat
    useEffect(() => {
        const sameChat = (id) => idOf(id) === chatIdRef.current;

        const onMessage = (message) => {
            if (!sameChat(message.chat)) return;

            setMessages((prev) => upsert(prev, message));

            if (idOf(message.sender) !== user._id) {
                setTyping(false);
                if (!document.hidden) markRead(chatIdRef.current);
            }
        };

        const onEdited = (message) => {
            if (!sameChat(message.chat)) return;
            setMessages((prev) => prev.map((m) => (m._id === message._id ? { ...m, ...message } : m)));
        };

        const onDeleted = ({ _id, chat: msgChat }) => {
            if (!sameChat(msgChat)) return;
            setMessages((prev) =>
                prev.map((m) => (m._id === _id ? { ...m, isDeleted: true, content: "" } : m))
            );
        };

        const onRead = ({ chatId: readChat, messageIds = [], messageId, userId }) => {
            const ids = new Set((messageIds.length ? messageIds : [messageId]).map(String));

            if (readChat && !sameChat(readChat)) return;

            setMessages((prev) =>
                prev.map((m) => {
                    if (!ids.has(m._id) || m.readBy?.some((r) => idOf(r) === userId)) return m;
                    return { ...m, readBy: [...(m.readBy || []), userId] };
                })
            );
        };

        const onTyping = (payload) => {
            const id = typeof payload === "object" ? payload.chatId : payload;
            if (!sameChat(id)) return;
            setTyping(true);
            clearTimeout(typingTimer.current);
            typingTimer.current = setTimeout(() => setTyping(false), 4000);
        };

        const onStopTyping = (payload) => {
            const id = typeof payload === "object" ? payload.chatId : payload;
            if (!sameChat(id)) return;
            clearTimeout(typingTimer.current);
            setTyping(false);
        };

        const onReacted = ({ chatId: reactedChat, messageId, reactions }) => {
            if (!sameChat(reactedChat)) return;
            setMessages((prev) => prev.map((m) => (m._id === String(messageId) ? { ...m, reactions } : m)));
        };

        const onCleared = ({ chatId: cleared }) => {
            if (sameChat(cleared)) setMessages([]);
        };

        // Mark as read when the user comes back to the tab
        const onVisible = () => {
            if (!document.hidden && chatIdRef.current) markRead(chatIdRef.current);
        };

        socket.on(SOCKET_EVENTS.RECEIVE_MESSAGE, onMessage);
        socket.on(SOCKET_EVENTS.MESSAGE_EDITED, onEdited);
        socket.on(SOCKET_EVENTS.MESSAGE_DELETED, onDeleted);
        socket.on(SOCKET_EVENTS.MESSAGE_READ, onRead);
        socket.on(SOCKET_EVENTS.TYPING, onTyping);
        socket.on(SOCKET_EVENTS.STOP_TYPING, onStopTyping);
        socket.on(SOCKET_EVENTS.CHAT_CLEARED, onCleared);
        socket.on(SOCKET_EVENTS.MESSAGE_REACTED, onReacted);
        document.addEventListener("visibilitychange", onVisible);

        return () => {
            socket.off(SOCKET_EVENTS.RECEIVE_MESSAGE, onMessage);
            socket.off(SOCKET_EVENTS.MESSAGE_EDITED, onEdited);
            socket.off(SOCKET_EVENTS.MESSAGE_DELETED, onDeleted);
            socket.off(SOCKET_EVENTS.MESSAGE_READ, onRead);
            socket.off(SOCKET_EVENTS.TYPING, onTyping);
            socket.off(SOCKET_EVENTS.STOP_TYPING, onStopTyping);
            socket.off(SOCKET_EVENTS.CHAT_CLEARED, onCleared);
            socket.off(SOCKET_EVENTS.MESSAGE_REACTED, onReacted);
            document.removeEventListener("visibilitychange", onVisible);
            clearTimeout(typingTimer.current);
        };
    }, [user._id, markRead]);

    useEffect(() => {
        onMessagesChange?.(messages);
    }, [messages, onMessagesChange]);

    // Scroll to a message picked in "Search messages"
    useEffect(() => {
        if (!highlightId) return;
        document
            .getElementById(`msg-${highlightId}`)
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, [highlightId, messages.length]);

    /* Phone: long-pressed message → action bar at the top */
    const [selectedMsgId, setSelectedMsgId] = useState(null);
    const selectedMsg = selectedMsgId ? messages.find((m) => m._id === selectedMsgId && !m.isDeleted) : null;

    const handleLongPress = useCallback((message) => setSelectedMsgId(message?._id || null), []);
    const clearSelection = useCallback(() => setSelectedMsgId(null), []);

    // New chat → nothing selected
    useEffect(() => setSelectedMsgId(null), [chatId]);

    const copyMessage = useCallback(async (message) => {
        const url = message.attachments?.[0]?.url;
        try {
            await navigator.clipboard.writeText(message.content || (url ? mediaUrl(url) : ""));
            toast.success("Copied");
        } catch {
            toast.error("Couldn't copy");
        }
    }, []);

    const handleReply = useCallback((message) => setComposer({ mode: "reply", message }), []);
    const handleEdit = useCallback((message) => setComposer({ mode: "edit", message }), []);

    const handleDelete = useCallback(async (message) => {
        if (!window.confirm("Delete this message for everyone?")) return;

        try {
            await deleteMessage(message._id);
            setMessages((prev) =>
                prev.map((m) => (m._id === message._id ? { ...m, isDeleted: true, content: "" } : m))
            );
        } catch (err) {
            toast.error(getErrorMessage(err, "Couldn't delete message."));
        }
    }, []);

    // Toggle a reaction (instant on screen, then saved)
    const handleReact = useCallback(async (message, emoji) => {
        const apply = (list) => {
            const others = (list || []).filter((r) => idOf(r.user) !== user._id);
            const mine = (list || []).find((r) => idOf(r.user) === user._id);
            return mine?.emoji === emoji ? others : [...others, { user: user._id, emoji }];
        };

        setMessages((prev) => prev.map((m) => (m._id === message._id ? { ...m, reactions: apply(m.reactions) } : m)));

        try {
            await reactToMessage(message._id, emoji);
        } catch (err) {
            setMessages((prev) => prev.map((m) => (m._id === message._id ? { ...m, reactions: message.reactions } : m)));
            toast.error(getErrorMessage(err, "Couldn't react."));
        }
    }, [user._id]);

    const memberNames = useMemo(() => {
        const map = new Map();
        (chat?.members || []).forEach((m) => map.set(String(m._id), m.name));
        return map;
    }, [chat?.members]);

    const nameOf = useCallback((id) => memberNames.get(String(id)), [memberNames]);

    // All photos in this chat, for the full-screen viewer
    const images = useMemo(
        () => messages
            .filter((m) => m.type === "image" && !m.isDeleted && m.attachments?.[0]?.url)
            .map((m) => ({ id: m._id, url: mediaUrl(m.attachments[0].url), caption: m.content, sender: m.sender, createdAt: m.createdAt })),
        [messages]
    );

    const openImage = useCallback((messageId) => {
        const index = images.findIndex((i) => i.id === messageId);
        if (index !== -1) setLightbox(index);
    }, [images]);

    // Photo picked from "Contact info → Shared photos"
    useEffect(() => {
        if (!openImageId) return;
        openImage(openImageId);
        onImageOpened?.();
    }, [openImageId, openImage, onImageOpened]);

    // Drag & drop a photo anywhere on the conversation
    const onDragOver = (e) => {
        if ([...(e.dataTransfer?.types || [])].includes("Files")) {
            e.preventDefault();
            setDragging(true);
        }
    };

    const onDrop = (e) => {
        e.preventDefault();
        setDragging(false);
        const file = [...(e.dataTransfer?.files || [])].find((f) => f.type.startsWith("image/"));
        if (file) setDroppedFile(file);
        else if (e.dataTransfer?.files?.length) toast.error("Only photos can be dropped here.");
    };

    const other = getOtherMember(chat, user._id);
    const otherRef = useRef(other);
    otherRef.current = other;

    const startCallRef = useRef(startCall);
    startCallRef.current = startCall;

    // Stable so memoized message bubbles don't re-render on every keystroke
    const placeCall = useCallback((type) => {
        if (!otherRef.current || !chatIdRef.current) return;
        startCallRef.current({ peer: otherRef.current, chatId: chatIdRef.current, type });
    }, []);

    if (!chat) return null;

    return (
        <div
            className="relative flex h-full min-w-0 flex-1 flex-col bg-zinc-50 dark:bg-zinc-950"
            onDragOver={onDragOver}
            onDragLeave={(e) => e.currentTarget.contains(e.relatedTarget) || setDragging(false)}
            onDrop={onDrop}
        >
            {dragging && (
                <div className="pointer-events-none absolute inset-3 z-40 flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-indigo-400 bg-indigo-50/90 text-indigo-700 backdrop-blur-sm animate-fade-in dark:bg-indigo-950/80 dark:text-indigo-200">
                    <ImagePlus size={44} />
                    <p className="mt-3 text-lg font-semibold">Drop photo to send</p>
                </div>
            )}

            {selectedMsg ? (
                <MessageActionBar
                    message={selectedMsg}
                    own={idOf(selectedMsg.sender) === user._id}
                    starred={!!starredIds?.has(selectedMsg._id)}
                    myReaction={selectedMsg.reactions?.find((r) => idOf(r.user) === user._id)?.emoji}
                    onClose={clearSelection}
                    onReact={handleReact}
                    onReply={handleReply}
                    onCopy={copyMessage}
                    onStar={onToggleStar}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                />
            ) : (
                <ChatHeader
                    chat={chat}
                    typing={typing}
                    online={online}
                    lastSeen={lastSeen}
                    inCall={!!call}
                    onBack={onBack}
                    onShowProfile={onShowProfile}
                    onSearch={onSearch}
                    onVideoCall={() => placeCall("video")}
                    onVoiceCall={() => placeCall("audio")}
                    onCloseChat={onCloseChat}
                    onClearChat={onClearChat}
                    onDeleteChat={onDeleteChat}
                />
            )}

            <MessageList
                chatId={chatId}
                messages={messages}
                currentUser={user}
                isGroup={chat.isGroupChat}
                loading={loading}
                typing={typing}
                highlightId={highlightId}
                onReply={handleReply}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onCallBack={chat.isGroupChat || call ? undefined : placeCall}
                onReact={handleReact}
                onOpenImage={openImage}
                nameOf={nameOf}
                starredIds={starredIds}
                onStar={onToggleStar}
                selectedId={selectedMsg?._id || null}
                onLongPress={handleLongPress}
            />

            <MessageInput
                chat={chat}
                composer={composer}
                onCancelComposer={() => setComposer(null)}
                onMessageSent={(message) => setMessages((prev) => upsert(prev, message))}
                onMessageEdited={(message) => setMessages((prev) => upsert(prev, message))}
                droppedFile={droppedFile}
                onDroppedFileHandled={() => setDroppedFile(null)}
            />

            {lightbox !== null && (
                <ImageLightbox
                    images={images}
                    startIndex={lightbox}
                    onClose={() => setLightbox(null)}
                />
            )}
        </div>
    );
};

export default ChatWindow;
