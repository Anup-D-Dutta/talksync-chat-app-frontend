import api from "./axios";

export const sendFriendRequest = (receiverId) =>
    api.post("/requests/send", {
        receiverId,
    });

export const acceptFriendRequest = (requestId) =>
    api.put(`/requests/accept/${requestId}`);

export const getPendingRequests = () =>
    api.get("/requests/pending");

export const rejectFriendRequest = (requestId) =>
    api.delete(`/requests/reject/${requestId}`);

export const getPendingRequestCount = () =>
    api.get("/requests/count");
