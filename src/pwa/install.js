/*
 * "Install app" support.
 * Chrome/Edge/Samsung Internet fire `beforeinstallprompt`; we keep it so a
 * button can open the install dialog later. iPhone has no such event, so the
 * UI shows "Share → Add to Home Screen" instructions instead.
 */
import { useEffect, useState } from "react";

let deferredPrompt = null;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

export const isStandalone = () =>
    window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;

export const isIos = () =>
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export const registerServiceWorker = () => {
    window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        deferredPrompt = e;
        notify();
    });

    window.addEventListener("appinstalled", () => {
        deferredPrompt = null;
        notify();
    });

    // Only in the built app: in `npm run dev` a cached shell would hide your code changes
    if (import.meta.env.PROD && "serviceWorker" in navigator) {
        window.addEventListener("load", () => {
            navigator.serviceWorker.register("/sw.js").catch((err) => console.warn("Service worker failed:", err));
        });
    }
};

export const promptInstall = async () => {
    if (!deferredPrompt) return "unavailable";
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    notify();
    return outcome; // "accepted" | "dismissed"
};

/** { installed, canPrompt, ios } — re-renders when installability changes */
export const useInstallState = () => {
    const read = () => ({ installed: isStandalone(), canPrompt: !!deferredPrompt, ios: isIos() });
    const [state, setState] = useState(read);

    useEffect(() => {
        const update = () => setState(read());
        listeners.add(update);
        const mq = window.matchMedia?.("(display-mode: standalone)");
        mq?.addEventListener?.("change", update);
        return () => {
            listeners.delete(update);
            mq?.removeEventListener?.("change", update);
        };
    }, []);

    return state;
};
