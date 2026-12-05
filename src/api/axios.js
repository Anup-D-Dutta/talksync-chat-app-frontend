import axios from "axios";

const api = axios.create({
    baseURL: `${import.meta.env.VITE_API_URL}/api`,
    withCredentials: true,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

// If the session expired or the token was tampered with, log out cleanly
api.interceptors.response.use(
    (res) => res,
    (err) => {
        const url = err.config?.url || "";
        const isAuthCall = url.includes("/auth/login") || url.includes("/auth/register");

        // Account banned by an admin → log out and explain on the login page
        if (err.response?.data?.reason === "ACCOUNT_SUSPENDED" && !isAuthCall) {
            localStorage.removeItem("token");
            window.location.assign("/login?suspended=1");
            return Promise.reject(err);
        }

        if (err.response?.status === 401 && !isAuthCall && localStorage.getItem("token")) {
            localStorage.removeItem("token");
            if (!window.location.pathname.startsWith("/login")) {
                window.location.assign("/login");
            }
        }

        return Promise.reject(err);
    }
);

/** Readable error message from an axios error */
export const getErrorMessage = (err, fallback = "Something went wrong.") =>
    err?.response?.data?.message || err?.message || fallback;

export default api;
