export const SOCKET_EVENTS = {
    // Connection
    SETUP: "setup",
    CONNECTED: "connected",

    // Chat
    JOIN_CHAT: "join_chat",
    LEAVE_CHAT: "leave_chat",

    // Messages
    RECEIVE_MESSAGE: "receive_message",
    MESSAGE_EDITED: "message_edited",
    MESSAGE_DELETED: "message_deleted",
    MESSAGE_READ: "message_read",
    MESSAGE_REACTED: "message_reacted",

    // Status
    STATUS_NEW: "status_new",
    STATUS_VIEWED: "status_viewed",
    STATUS_DELETED: "status_deleted",
    CHAT_CLEARED: "chat_cleared",
    CHAT_DELETED: "chat_deleted",
    CHAT_CREATED: "chat_created",

    // Typing
    TYPING: "typing",
    STOP_TYPING: "stop_typing",

    // Presence
    ONLINE_USERS: "online_users",

    // Friend requests
    NEW_REQUEST: "new_request",
    REQUEST_ACCEPTED: "request_accepted",

    // Voice / Video Call
    CALL_USER: "call_user",
    INCOMING_CALL: "incoming_call",
    CALL_ACCEPTED: "call_accepted",
    CALL_REJECTED: "call_rejected",
    CALL_ENDED: "call_ended",
    CALL_MEDIA_STATE: "call_media_state",
    CALL_RESUME: "call_resume",
    CALL_PEER_RECONNECTING: "call_peer_reconnecting",
    CALL_PEER_RESUMED: "call_peer_resumed",

    // WebRTC
    RTC_OFFER: "rtc_offer",
    RTC_ANSWER: "rtc_answer",
    ICE_CANDIDATE: "ice_candidate",
};
