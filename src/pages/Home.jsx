import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MessageSquarePlus, Phone, Video } from "lucide-react";
import toast from "react-hot-toast";

import { useLocation, useNavigate } from "react-router-dom";
import HomeLayout from "../components/home/HomeLayout";
import ChatList from "../components/chat/ChatList";
import ChatWindow from "../components/chat/ChatWindow";
import NewChatModal from "../components/chat/NewChatModal";
import NotificationModal from "../components/notification/NotificationModal";
import Friends from "../components/friends/Friends";
import ProfilePanel from "../components/profile/ProfilePanel";
import ContactInfo from "../components/chat/ContactInfo";
import SearchMessages from "../components/chat/SearchMessages";
import CallHistory from "../components/call/CallHistory";
import StatusPanel from "../components/status/StatusPanel";
import { getStatusFeed } from "../api/status.api";
import CallOverlay from "../components/call/CallOverlay";
import Dashboard from "../components/dashboard/Dashboard";

import socket from "../socket/socket";
import { SOCKET_EVENTS } from "../socket/events";
import { createPrivateChat, deleteChat, getChats } from "../api/chat.api";
import { clearChat } from "../api/message.api";
import { getPendingRequestCount } from "../api/request.api";
import { togglePinChat } from "../api/user.api";
import useSettings from "../context/SettingsContext";
import { playMessageSound, showDesktopNotification } from "../utils/notify";
import { getErrorMessage } from "../api/axios";
import useAuth from "../hooks/useAuth";
import useCall from "../context/CallContext";
import { getOtherMember, idOf, isCallMessage, messagePreview } from "../utils/format";
import { mediaUrl } from "../utils/media";
import illustration from "../assets/chat.png";

const sortChats = (list) =>
    [...list].sort(
        (a, b) =>
            new Date(b.lastMessage?.createdAt || b.updatedAt || 0) -
            new Date(a.lastMessage?.createdAt || a.updatedAt || 0)
    );

const EmptyState = ({ onNewChat }) => (
    <div className="chat-bg flex flex-1 flex-col items-center justify-center p-8 text-center">
        <img
            src={illustration}
            alt=""
            className="w-56 max-w-[60%] select-none opacity-90 dark:opacity-80"
            draggable={false}
        />
        <h2 className="mt-6 text-2xl font-bold text-zinc-900 dark:text-white">Welcome to TalkSync</h2>
        <p className="mt-2 max-w-sm text-zinc-500">
            Pick a conversation on the left, or find friends to start chatting.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm text-zinc-500">
            <span className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-sm dark:bg-zinc-800"><Video size={15} className="text-indigo-500" /> HD video calls</span>
            <span className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-sm dark:bg-zinc-800"><Phone size={15} className="text-indigo-500" /> Voice calls</span>
        </div>
        <button
            onClick={onNewChat}
            className="mt-8 flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500"
        >
            <MessageSquarePlus size={18} /> Start a new chat
        </button>
    </div>
);

const Home = () => {
    const { user, setUser } = useAuth();
    const { settings } = useSettings();
    const settingsRef = useRef(settings);
    settingsRef.current = settings;
    const { call, startCall } = useCall();

    const [chats, setChats] = useState([]);
    const [loadingChats, setLoadingChats] = useState(true);
    const [selectedChatId, setSelectedChatId] = useState(null);
    const location = useLocation();
    const navigate = useNavigate();
    const onAdminUrl = location.pathname === "/admin";

    // Opening /admin directly shows the admin dashboard
    const [activeTab, setActiveTab] = useState(onAdminUrl ? "dashboard" : "chats");
    const [openNewChat, setOpenNewChat] = useState(false);
    const [openNotification, setOpenNotification] = useState(false);
    const [notificationCount, setNotificationCount] = useState(0);
    const [rightPanel, setRightPanel] = useState(null); // "contact" | "search" | null
    const [messages, setMessages] = useState([]);
    const [messageRefreshKey, setMessageRefreshKey] = useState(0);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [highlightId, setHighlightId] = useState(null);
    const [lastSeenMap, setLastSeenMap] = useState({}); // userId -> ms when they went offline
    const [openImageId, setOpenImageId] = useState(null);
    const [statusUnseen, setStatusUnseen] = useState(0);

    const selectedChat = useMemo(
        () => chats.find((c) => c._id === selectedChatId) || null,
        [chats, selectedChatId]
    );

    const selectedIdRef = useRef(selectedChatId);
    selectedIdRef.current = selectedChatId;

    const chatsRef = useRef(chats);
    chatsRef.current = chats;

    /* ---------------- Data loading ---------------- */

    const loadChats = useCallback(async () => {
        try {
            const res = await getChats();
            const data = res.data.data || [];
            setChats(sortChats(data));
            return data;
        } catch (err) {
            toast.error(getErrorMessage(err, "Couldn't load chats."));
            return [];
        } finally {
            setLoadingChats(false);
        }
    }, []);

    const loadNotificationCount = useCallback(async () => {
        try {
            const res = await getPendingRequestCount();
            setNotificationCount(res.data.data.count);
        } catch {
            /* ignore */
        }
    }, []);

    useEffect(() => {
        loadChats();
        loadNotificationCount();

        // Ask the server for the current online list (and again after reconnects)
        const onConnect = () => {
            socket.emit(SOCKET_EVENTS.SETUP);
            loadChats();
        };

        if (socket.connected) socket.emit(SOCKET_EVENTS.SETUP);

        socket.on("connect", onConnect);

        return () => socket.off("connect", onConnect);
    }, [loadChats, loadNotificationCount]);

    /* ---------------- Realtime sidebar updates ---------------- */

    useEffect(() => {
        const updateChat = (chatId, fn) =>
            setChats((prev) => prev.map((c) => (c._id === chatId ? fn(c) : c)));

        const onOnline = (users) => {
            const next = users || [];
            setOnlineUsers((prev) => {
                const left = prev.filter((id) => !next.includes(id));
                if (left.length) {
                    const now = Date.now();
                    setLastSeenMap((m) => {
                        const copy = { ...m };
                        left.forEach((id) => { copy[id] = now; });
                        return copy;
                    });
                }
                return next;
            });
        };

        const onMessage = (message) => {
            const chatId = idOf(message.chat);
            const fromOther = idOf(message.sender) !== user._id;

            // 🔔 Sound + desktop notification for messages you're not looking at
            if (fromOther && !isCallMessage(message)) {
                const notLooking = chatId !== selectedIdRef.current || document.hidden;
                if (notLooking && settingsRef.current.sounds) playMessageSound();
                if (document.hidden && settingsRef.current.desktopNotifications) {
                    showDesktopNotification({
                        title: message.sender?.name || "New message",
                        body: messagePreview(message, user._id),
                        icon: mediaUrl(message.sender?.avatar?.url),
                        onClick: () => {
                            const chat = chatsRef.current.find((c) => c._id === chatId);
                            if (chat) selectChatRef.current?.(chat);
                        },
                    });
                }
            }

            if (!chatsRef.current.some((c) => c._id === chatId)) {
                // A chat we don't have yet (e.g. just created by the other person)
                loadChats();
                return;
            }

            setChats((prev) => {
                return sortChats(
                    prev.map((c) =>
                        c._id !== chatId
                            ? c
                            : {
                                ...c,
                                lastMessage: message,
                                updatedAt: message.createdAt,
                                unreadCount:
                                    fromOther && chatId !== selectedIdRef.current
                                        ? (c.unreadCount || 0) + 1
                                        : c.unreadCount || 0,
                            }
                    )
                );
            });
        };

        const onEdited = (message) =>
            updateChat(idOf(message.chat), (c) =>
                c.lastMessage?._id === message._id ? { ...c, lastMessage: { ...c.lastMessage, ...message } } : c
            );

        const onDeleted = ({ _id, chat }) =>
            updateChat(idOf(chat), (c) =>
                c.lastMessage?._id === _id ? { ...c, lastMessage: { ...c.lastMessage, isDeleted: true } } : c
            );

        const onRead = ({ chatId, messageIds = [], messageId, userId }) => {
            const ids = new Set((messageIds.length ? messageIds : [messageId]).map(String));
            setChats((prev) =>
                prev.map((c) => {
                    if (chatId && c._id !== idOf(chatId)) return c;
                    if (!c.lastMessage || !ids.has(c.lastMessage._id)) return c;
                    if (c.lastMessage.readBy?.some((r) => idOf(r) === userId)) return c;
                    return {
                        ...c,
                        lastMessage: { ...c.lastMessage, readBy: [...(c.lastMessage.readBy || []), userId] },
                    };
                })
            );
        };

        const onCleared = ({ chatId }) =>
            updateChat(idOf(chatId), (c) => ({ ...c, lastMessage: null, unreadCount: 0 }));

        const onChatDeleted = ({ chatId }) => {
            const id = idOf(chatId);
            setChats((prev) => prev.filter((c) => c._id !== id));
            if (selectedIdRef.current === id) {
                setSelectedChatId(null);
                setRightPanel(null);
            }
        };

        const onNewRequest = ({ sender }) => {
            setNotificationCount((n) => n + 1);
            toast(`${sender?.name || "Someone"} sent you a friend request`, { icon: "👋" });
        };

        const onRequestAccepted = () => {
            loadChats();
            loadNotificationCount();
        };

        socket.on(SOCKET_EVENTS.ONLINE_USERS, onOnline);
        socket.on(SOCKET_EVENTS.RECEIVE_MESSAGE, onMessage);
        socket.on(SOCKET_EVENTS.MESSAGE_EDITED, onEdited);
        socket.on(SOCKET_EVENTS.MESSAGE_DELETED, onDeleted);
        socket.on(SOCKET_EVENTS.MESSAGE_READ, onRead);
        socket.on(SOCKET_EVENTS.CHAT_CLEARED, onCleared);
        socket.on(SOCKET_EVENTS.CHAT_DELETED, onChatDeleted);
        socket.on(SOCKET_EVENTS.NEW_REQUEST, onNewRequest);
        socket.on(SOCKET_EVENTS.REQUEST_ACCEPTED, onRequestAccepted);

        return () => {
            socket.off(SOCKET_EVENTS.ONLINE_USERS, onOnline);
            socket.off(SOCKET_EVENTS.RECEIVE_MESSAGE, onMessage);
            socket.off(SOCKET_EVENTS.MESSAGE_EDITED, onEdited);
            socket.off(SOCKET_EVENTS.MESSAGE_DELETED, onDeleted);
            socket.off(SOCKET_EVENTS.MESSAGE_READ, onRead);
            socket.off(SOCKET_EVENTS.CHAT_CLEARED, onCleared);
            socket.off(SOCKET_EVENTS.CHAT_DELETED, onChatDeleted);
            socket.off(SOCKET_EVENTS.NEW_REQUEST, onNewRequest);
            socket.off(SOCKET_EVENTS.REQUEST_ACCEPTED, onRequestAccepted);
        };
    }, [user._id, loadChats, loadNotificationCount]);

    /* ---------------- Status badge ---------------- */

    useEffect(() => {
        let timer;

        const refresh = () => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                getStatusFeed()
                    .then((res) => setStatusUnseen(res.data.data.recent.length))
                    .catch(() => { });
            }, 500);
        };

        refresh();
        socket.on(SOCKET_EVENTS.STATUS_NEW, refresh);
        socket.on(SOCKET_EVENTS.STATUS_DELETED, refresh);

        return () => {
            clearTimeout(timer);
            socket.off(SOCKET_EVENTS.STATUS_NEW, refresh);
            socket.off(SOCKET_EVENTS.STATUS_DELETED, refresh);
        };
    }, []);

    /* ---------------- Derived ---------------- */

    const unreadTotal = useMemo(
        () => chats.reduce((sum, c) => sum + (c._id === selectedChatId ? 0 : c.unreadCount || 0), 0),
        [chats, selectedChatId]
    );

    useEffect(() => {
        document.title = unreadTotal ? `(${unreadTotal}) TalkSync` : "TalkSync";
    }, [unreadTotal]);

    const receiver = getOtherMember(selectedChat, user._id);
    const receiverOnline = !!receiver && onlineUsers.includes(receiver._id);
    const receiverLastSeen = receiver ? (lastSeenMap[receiver._id] || receiver.lastActiveAt) : null;

    const sharedPhotos = useMemo(
        () => messages
            .filter((m) => m.type === "image" && !m.isDeleted && m.attachments?.[0]?.url)
            .map((m) => ({ id: m._id, url: mediaUrl(m.attachments[0].url) })),
        [messages]
    );

    /* ---------------- Actions ---------------- */

    const selectChat = useCallback((chat) => {
        if (!chat?._id) return;

        setChats((prev) =>
            prev.some((c) => c._id === chat._id) ? prev : sortChats([{ ...chat, unreadCount: 0 }, ...prev])
        );

        setSelectedChatId(chat._id);
        setActiveTab("chats");
        setRightPanel(null);
        setHighlightId(null);
    }, []);

    const selectChatRef = useRef(selectChat);
    selectChatRef.current = selectChat;

    // 📌 Pin / unpin
    const pinnedIds = useMemo(() => (user?.pinnedChats || []).map(String), [user?.pinnedChats]);

    const handleTogglePin = useCallback(async (chat) => {
        try {
            const res = await togglePinChat(chat._id);
            const pinnedChats = res.data.data.pinnedChats;
            setUser((u) => ({ ...u, pinnedChats }));
            toast.success(pinnedChats.includes(chat._id) ? "Chat pinned" : "Chat unpinned", { icon: "📌" });
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    }, [setUser]);

    const handleChatRead = useCallback((chatId) => {
        setChats((prev) =>
            prev.map((c) => (c._id === chatId && c.unreadCount ? { ...c, unreadCount: 0 } : c))
        );
    }, []);

    const openChatWithUser = useCallback(async (otherUser) => {
        try {
            const res = await createPrivateChat(otherUser._id);
            await loadChats();
            selectChat(res.data.data);
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    }, [loadChats, selectChat]);

    const closeChat = () => {
        setSelectedChatId(null);
        setRightPanel(null);
    };

    const handleClearChat = async () => {
        if (!selectedChat) return;

        if (!window.confirm("Clear all messages in this chat? This can't be undone.")) return;

        try {
            await clearChat(selectedChat._id);
            setChats((prev) =>
                prev.map((c) => (c._id === selectedChat._id ? { ...c, lastMessage: null, unreadCount: 0 } : c))
            );
            setMessageRefreshKey((k) => k + 1);
            toast.success("Chat cleared");
        } catch (err) {
            toast.error(getErrorMessage(err, "Failed to clear chat."));
        }
    };

    const handleDeleteChat = async () => {
        if (!selectedChat) return;

        if (!window.confirm("Delete this chat and all its messages for both of you?")) return;

        const chatId = selectedChat._id;

        try {
            await deleteChat(chatId);
            setChats((prev) => prev.filter((c) => c._id !== chatId));
            closeChat();
            toast.success("Chat deleted");
        } catch (err) {
            toast.error(getErrorMessage(err, "Failed to delete chat."));
        }
    };

    const placeCall = (type) => {
        if (!receiver || !selectedChat) return;
        startCall({ peer: receiver, chatId: selectedChat._id, type });
    };

    const changeTab = (tab) => {
        if (tab === "dashboard" && !onAdminUrl) navigate("/admin");
        setActiveTab(tab);
        if (tab !== "chats") setRightPanel(null);
    };

    /* ---------------- Layout ---------------- */

    // If an admin loses their role while on the dashboard, fall back to chats
    const isAdminView = activeTab === "dashboard" && user?.role === "ADMIN";

    useEffect(() => {
        if (activeTab === "dashboard" && user?.role !== "ADMIN") setActiveTab("chats");
    }, [activeTab, user?.role]);

    // URL ⇄ tab: /admin always means the dashboard; leaving it goes back to "/"
    useEffect(() => {
        if (onAdminUrl && user?.role === "ADMIN") setActiveTab("dashboard");
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [onAdminUrl]);

    useEffect(() => {
        if (activeTab !== "dashboard" && onAdminUrl) navigate("/", { replace: true });
        if (onAdminUrl && user && user.role !== "ADMIN") navigate("/", { replace: true });
    }, [activeTab, onAdminUrl, user, navigate]);

    // On phones the list and the conversation are separate screens
    const showConversation = activeTab === "chats" && !!selectedChat;

    return (
        <HomeLayout
            activeTab={activeTab}
            setActiveTab={changeTab}
            notificationCount={notificationCount}
            unreadCount={unreadTotal}
            statusCount={statusUnseen}
            handleNotification={() => setOpenNotification(true)}
            hideMobileNav={showConversation}
        >
            {/* Admin dashboard: only rendered for admins (the API also checks) */}
            {isAdminView && <Dashboard />}

            {/* Left panel */}
            <section
                className={`
                    ${isAdminView ? "hidden" : showConversation ? "hidden md:flex" : "flex"}
                    w-full flex-col border-zinc-200 bg-white md:w-[340px] md:shrink-0 md:border-r lg:w-[380px]
                    dark:border-zinc-800 dark:bg-zinc-900
                `}
            >
                {activeTab === "chats" && (
                    <ChatList
                        chats={chats}
                        loading={loadingChats}
                        selectedChat={selectedChat}
                        onSelectChat={selectChat}
                        onNewChat={() => setOpenNewChat(true)}
                        onlineUsers={onlineUsers}
                        pinnedIds={pinnedIds}
                        onTogglePin={handleTogglePin}
                    />
                )}

                {activeTab === "friends" && (
                    <Friends
                        onSelectChat={selectChat}
                        refreshChats={loadChats}
                        onNewChat={() => setOpenNewChat(true)}
                        onlineUsers={onlineUsers}
                    />
                )}

                {activeTab === "status" && <StatusPanel onUnseenChange={setStatusUnseen} />}

                {activeTab === "calls" && <CallHistory onlineUsers={onlineUsers} />}

                {activeTab === "profile" && <ProfilePanel />}
            </section>
            {/* Conversation */}
            <main className={`${isAdminView ? "hidden" : showConversation ? "flex" : "hidden md:flex"} min-w-0 flex-1`}>
                {showConversation ? (
                    <ChatWindow
                        chat={selectedChat}
                        online={receiverOnline}
                        lastSeen={receiverLastSeen}
                        openImageId={openImageId}
                        onImageOpened={() => setOpenImageId(null)}
                        highlightId={highlightId}
                        messageRefreshKey={messageRefreshKey}
                        onBack={closeChat}
                        onMessagesChange={setMessages}
                        onChatRead={handleChatRead}
                        onShowProfile={() => !selectedChat.isGroupChat && setRightPanel("contact")}
                        onSearch={() => setRightPanel("search")}
                        onCloseChat={closeChat}
                        onClearChat={handleClearChat}
                        onDeleteChat={handleDeleteChat}
                    />
                ) : (
                    <EmptyState onNewChat={() => setOpenNewChat(true)} />
                )}
            </main>
            {/* Right panel: drawer on smaller screens, column on wide ones */}
            {showConversation && rightPanel && (
                <aside className="fixed inset-0 z-40 border-zinc-200 md:inset-y-0 md:left-auto md:w-[360px] md:border-l md:shadow-2xl xl:static xl:z-auto xl:w-[340px] xl:shrink-0 xl:shadow-none dark:border-zinc-800">
                    {rightPanel === "contact" && (
                        <ContactInfo
                            user={receiver}
                            online={receiverOnline}
                            lastSeen={receiverLastSeen}
                            media={sharedPhotos}
                            onOpenImage={setOpenImageId}
                            inCall={!!call}
                            onClose={() => setRightPanel(null)}
                            onVoiceCall={() => placeCall("audio")}
                            onVideoCall={() => placeCall("video")}
                            onSearch={() => setRightPanel("search")}
                        />
                    )}

                    {rightPanel === "search" && (
                        <SearchMessages
                            messages={messages}
                            onClose={() => setRightPanel(null)}
                            onSelectMessage={(messageId) => {
                                setHighlightId(messageId);
                                // close the drawer on small screens so the message is visible
                                if (window.innerWidth < 1280) setRightPanel(null);
                                setTimeout(() => setHighlightId(null), 2500);
                            }}
                        />
                    )}
                </aside>
            )}

            <NotificationModal
                open={openNotification}
                onClose={() => setOpenNotification(false)}
                refreshChats={loadChats}
                refreshNotificationCount={loadNotificationCount}
            />

            <NewChatModal
                open={openNewChat}
                onClose={() => setOpenNewChat(false)}
                onOpenChat={openChatWithUser}
                refreshChats={loadChats}
                refreshNotificationCount={loadNotificationCount}
            />

            <CallOverlay />
        </HomeLayout>
    );
};

export default Home;
