import api from "./axios";

export const searchUsers = (keyword = "") =>
    api.get("/users/search", { params: { keyword } });

export const updateProfile = (data) =>
    api.put("/users/profile", data);

export const updateAvatar = (formData) =>
    api.put("/users/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });

export const togglePinChat = (chatId) =>
    api.put(`/users/pins/${chatId}`);
