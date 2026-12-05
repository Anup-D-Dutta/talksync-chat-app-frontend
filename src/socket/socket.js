import { io } from "socket.io-client";

/**
 * Single shared socket. It does NOT connect on import: AuthContext
 * connects it after login with the JWT, which the server verifies.
 */
const socket = io(import.meta.env.VITE_API_URL, {
    transports: ["websocket"],
    autoConnect: false,
    auth: (cb) => cb({ token: localStorage.getItem("token") }),
});

socket.on("connect_error", (err) => {
    console.warn("Socket connection error:", err.message);
});

export default socket;
