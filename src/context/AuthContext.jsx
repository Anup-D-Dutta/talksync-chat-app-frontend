import { createContext, useEffect, useState } from "react";
import { getProfile } from "../api/auth.api";

import socket from "../socket/socket";

export const AuthContext = createContext(null);

const connectSocket = () => {
    // Re-read the token on every connect (see socket.js auth callback)
    if (socket.connected) socket.disconnect();

    socket.connect();
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadUser = async () => {
            if (!localStorage.getItem("token")) {
                setLoading(false);
                return;
            }

            try {
                const res = await getProfile();

                setUser(res.data.data);

                connectSocket();
            } catch {
                localStorage.removeItem("token");
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        loadUser();

        // Server kicked us (e.g. banned) → re-check the account; the axios
        // interceptor logs out with a "suspended" message if needed.
        const onDisconnect = (reason) => {
            if (reason === "io server disconnect" && localStorage.getItem("token")) {
                getProfile().catch(() => { });
            }
        };

        // An admin changed our role → refresh the profile so the UI updates
        const onAccountUpdated = async () => {
            try {
                const res = await getProfile();
                setUser(res.data.data);
            } catch { /* handled by interceptor */ }
        };

        socket.on("disconnect", onDisconnect);
        socket.on("account_updated", onAccountUpdated);

        return () => {
            socket.off("disconnect", onDisconnect);
            socket.off("account_updated", onAccountUpdated);
            socket.disconnect();
        };
    }, []);

    const login = (userData, token) => {
        localStorage.setItem("token", token);

        setUser(userData);

        connectSocket();
    };

    const logout = () => {
        socket.disconnect();

        localStorage.removeItem("token");

        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                setUser,
                loading,
                login,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};
