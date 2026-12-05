export const idOf = (value) =>
    value && typeof value === "object" ? value._id : value;

export const getOtherMember = (chat, userId) =>
    chat?.isGroupChat
        ? null
        : chat?.members?.find((m) => idOf(m) !== userId) || null;

export const getChatTitle = (chat, userId) =>
    chat?.isGroupChat ? chat.name : getOtherMember(chat, userId)?.name || "Unknown";

export const getChatAvatar = (chat, userId) =>
    chat?.isGroupChat ? chat.avatar?.url : getOtherMember(chat, userId)?.avatar?.url;

const sameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

export const formatTime = (date) =>
    date
        ? new Date(date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : "";

/** "Today" / "Yesterday" / "Mon, 4 Nov" / "4 Nov 2025" */
export const formatDay = (date) => {
    const d = new Date(date);
    const now = new Date();
    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);

    if (sameDay(d, now)) return "Today";
    if (sameDay(d, yesterday)) return "Yesterday";

    const diffDays = (now - d) / 86400000;

    if (diffDays < 7) {
        return d.toLocaleDateString([], { weekday: "long" });
    }

    return d.toLocaleDateString([], {
        day: "numeric",
        month: "short",
        year: d.getFullYear() === now.getFullYear() ? undefined : "numeric",
    });
};

/** Short label for lists: time today, "Yesterday", weekday, or date */
export const formatListTime = (date) => {
    if (!date) return "";

    const d = new Date(date);
    const day = formatDay(d);

    return day === "Today" ? formatTime(d) : day;
};

export const isSameDay = (a, b) => sameDay(new Date(a), new Date(b));

export const formatDuration = (seconds = 0) => {
    const total = Math.max(0, Math.round(seconds));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;

    if (h) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;

    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

/** Human duration for call logs: "45 sec", "3 min 12 sec" */
export const formatCallDuration = (seconds = 0) => {
    const total = Math.round(seconds);
    const m = Math.floor(total / 60);
    const s = total % 60;

    if (!m) return `${s} sec`;

    return s ? `${m} min ${s} sec` : `${m} min`;
};

export const isCallMessage = (message) =>
    message?.type === "videoCall" || message?.type === "audioCall";

export const callStatusText = (message, ownMessage) => {
    const status = message?.call?.status;

    switch (status) {
        case "completed":
            return formatCallDuration(message.call.duration);
        case "missed":
            return ownMessage ? "No answer" : "Missed call";
        case "rejected":
            return ownMessage ? "Declined" : "You declined";
        case "cancelled":
            return ownMessage ? "Cancelled" : "Missed call";
        default:
            return "";
    }
};

/** Text shown under a chat name in the sidebar */
export const messagePreview = (message, userId) => {
    if (!message) return "";

    if (message.isDeleted) return "This message was deleted";

    if (message.type === "image") {
        return message.content ? `📷 ${message.content}` : "📷 Photo";
    }

    if (message.type === "audio") {
        const d = message.attachments?.[0]?.duration;
        return d ? `🎤 Voice message (${formatDuration(d)})` : "🎤 Voice message";
    }

    if (isCallMessage(message)) {
        const own = idOf(message.sender) === userId;
        const kind = message.type === "audioCall" ? "Voice call" : "Video call";
        return `${kind} · ${callStatusText(message, own)}`;
    }

    return message.content || "";
};

/** Read by anyone other than the sender */
export const isReadByOthers = (message) => {
    const senderId = idOf(message?.sender);

    return !!message?.readBy?.some((r) => idOf(r) !== senderId);
};

/** "last seen today at 5:30 PM" / "last seen yesterday" / "last seen 3 Dec" */
export const lastSeenText = (date) => {
    if (!date) return "Offline";

    const d = new Date(date);
    const mins = Math.floor((Date.now() - d.getTime()) / 60000);

    if (mins < 1) return "last seen just now";
    if (mins < 60) return `last seen ${mins} min ago`;

    const day = formatDay(d);

    if (day === "Today") return `last seen today at ${formatTime(d)}`;
    if (day === "Yesterday") return `last seen yesterday at ${formatTime(d)}`;

    return `last seen ${day}`;
};

export const formatBytes = (bytes = 0) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};
