import { createContext, useContext, useEffect, useState } from "react";

const SettingsContext = createContext(null);

export const ACCENTS = [
    { id: "indigo", label: "Indigo", swatch: "#4f46e5" },
    { id: "violet", label: "Violet", swatch: "#7c3aed" },
    { id: "sky", label: "Ocean", swatch: "#0284c7" },
    { id: "emerald", label: "Emerald", swatch: "#059669" },
    { id: "rose", label: "Rose", swatch: "#e11d48" },
    { id: "amber", label: "Sunset", swatch: "#ea580c" },
];

export const WALLPAPERS = [
    { id: "dots", label: "Dots" },
    { id: "plain", label: "Plain" },
    { id: "gradient", label: "Aurora" },
    { id: "doodle", label: "Doodle" },
];

const DEFAULTS = {
    accent: "indigo",
    wallpaper: "dots",
    sounds: true,
    desktopNotifications: false,
    enterToSend: true,
};

const load = () => {
    try {
        return { ...DEFAULTS, ...JSON.parse(localStorage.getItem("settings") || "{}") };
    } catch {
        return DEFAULTS;
    }
};

/** Personal app preferences, saved in this browser */
export function SettingsProvider({ children }) {
    const [settings, setSettings] = useState(load);

    useEffect(() => {
        try {
            localStorage.setItem("settings", JSON.stringify(settings));
        } catch { /* storage full / blocked */ }
    }, [settings]);

    const update = (patch) => setSettings((s) => ({ ...s, ...patch }));

    return (
        <SettingsContext.Provider value={{ settings, update }}>
            {children}
        </SettingsContext.Provider>
    );
}

export default function useSettings() {
    return useContext(SettingsContext);
}
