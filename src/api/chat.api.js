import api from "./axios";

export const getChats = () =>
    api.get("/chats");

export const createPrivateChat = (receiverId) =>
    api.post("/chats/private", { receiverId });

export const createGroupChat = (data) =>
    api.post("/chats/group", data);

export const getChatDetails = (chatId) =>
    api.get(`/chats/${chatId}`);

export const deleteChat = (chatId) =>
    api.delete(`/chats/${chatId}`);
