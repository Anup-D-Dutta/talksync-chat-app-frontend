import api from "./axios";

export const getFriends = () =>
    api.get("/friends");

export { createPrivateChat } from "./chat.api";
