import api from "./axios";

export const getMessages = (chatId) =>
    api.get(`/messages/chat/${chatId}`);

export const sendMessage = (data) =>
    api.post("/messages", data);

export const editMessage = (id, content) =>
    api.put(`/messages/${id}`, { content });

export const deleteMessage = (id) =>
    api.delete(`/messages/${id}`);

export const markAsRead = (id) =>
    api.put(`/messages/read/${id}`);

export const markChatAsRead = (chatId) =>
    api.put(`/messages/chat/${chatId}/read`);

export const getCallHistory = () =>
    api.get("/messages/calls");

export const clearChat = (chatId) =>
    api.delete(`/messages/chat/${chatId}/clear`);

/** Photo / voice message. onProgress(0..100) */
export const sendMediaMessage = ({ chatId, file, content, replyTo, duration, fileName }, onProgress) => {
    const form = new FormData();
    form.append("chatId", chatId);
    if (content) form.append("content", content);
    if (replyTo) form.append("replyTo", replyTo);
    if (duration) form.append("duration", String(Math.round(duration)));
    form.append("file", file, fileName || file.name || "upload");
    return api.post("/messages/media", form, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
    });
};

export const reactToMessage = (id, emoji) =>
    api.put(`/messages/${id}/reactions`, { emoji });

export const toggleStarMessage = (id) =>
    api.put(`/messages/${id}/star`);

export const getStarredMessages = () =>
    api.get("/messages/starred");
