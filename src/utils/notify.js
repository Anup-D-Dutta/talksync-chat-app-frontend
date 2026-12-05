/* Message notification sound (Web Audio, no files) + desktop notifications */

let ctx;

export const playMessageSound = () => {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        ctx = ctx || new AudioCtx();
        if (ctx.state === "suspended") ctx.resume();

        const now = ctx.currentTime;
        [[880, 0], [1320, 0.09]].forEach(([freq, offset]) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.0001, now + offset);
            gain.gain.exponentialRampToValueAtTime(0.09, now + offset + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22);
            osc.connect(gain).connect(ctx.destination);
            osc.start(now + offset);
            osc.stop(now + offset + 0.25);
        });
    } catch {
        /* autoplay blocked: ignore */
    }
};

export const notificationsSupported = () => "Notification" in window;

export const requestNotificationPermission = async () => {
    if (!notificationsSupported()) return "unsupported";
    if (Notification.permission !== "default") return Notification.permission;
    return Notification.requestPermission();
};

// Phones (and the installed app) only allow notifications through the service worker
const showViaServiceWorker = (title, options) =>
    navigator.serviceWorker?.getRegistration?.()
        .then((reg) => reg?.showNotification(title, options))
        .catch(() => { });

export const showDesktopNotification = ({ title, body, icon, onClick, silent = true }) => {
    if (!notificationsSupported() || Notification.permission !== "granted") return;

    const options = { body, icon: icon || "/icons/icon-192.png", badge: "/icons/icon-48.png", tag: title, silent };

    try {
        const n = new Notification(title, options);
        n.onclick = () => {
            window.focus();
            onClick?.();
            n.close();
        };
        setTimeout(() => n.close(), 6000);
    } catch {
        // Android Chrome: "Illegal constructor" → use the service worker instead
        showViaServiceWorker(title, options);
    }
};
