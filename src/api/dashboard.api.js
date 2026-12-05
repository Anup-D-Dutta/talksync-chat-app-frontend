import api from "./axios";

export const getDashboard = (range = 7) =>
    api.get("/dashboard", {
        params: {
            range,
            tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
    });
