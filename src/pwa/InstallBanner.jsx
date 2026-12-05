import { useState } from "react";
import { Download, Share, SquarePlus, X } from "lucide-react";

import { promptInstall, useInstallState } from "./install";

const DISMISS_KEY = "installBannerDismissedAt";
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000; // ask again after a week

const wasDismissed = () => {
    try {
        return Date.now() - Number(localStorage.getItem(DISMISS_KEY) || 0) < SNOOZE_MS;
    } catch {
        return false;
    }
};

/** Small card at the bottom of the screen inviting phone users to install the app */
const InstallBanner = () => {
    const { installed, canPrompt, ios } = useInstallState();
    const [hidden, setHidden] = useState(wasDismissed);

    const isPhone = typeof window !== "undefined" && window.matchMedia("(max-width: 768px)").matches;

    if (installed || hidden || !(canPrompt || (ios && isPhone))) return null;

    const dismiss = () => {
        try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* ignore */ }
        setHidden(true);
    };

    return (
        <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+12px)] z-50 mx-auto max-w-md rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xl dark:border-zinc-700 dark:bg-zinc-900">
            <div className="flex items-start gap-3">
                <img src="/icons/icon-192.png" alt="" className="h-11 w-11 shrink-0 rounded-xl" />

                <div className="min-w-0 flex-1">
                    <p className="font-semibold text-zinc-900 dark:text-white">Install TalkSync</p>
                    {canPrompt ? (
                        <p className="mt-0.5 text-sm text-zinc-500">Open it from your home screen like a normal app.</p>
                    ) : (
                        <p className="mt-0.5 text-sm text-zinc-500">
                            Tap <Share size={14} className="inline -mt-0.5" aria-label="Share" /> then
                            {" "}<span className="font-medium text-zinc-700 dark:text-zinc-300">Add to Home Screen</span>
                            {" "}<SquarePlus size={14} className="inline -mt-0.5" aria-hidden />
                        </p>
                    )}

                    {canPrompt && (
                        <button
                            type="button"
                            onClick={async () => { if ((await promptInstall()) !== "accepted") dismiss(); }}
                            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                        >
                            <Download size={16} /> Install
                        </button>
                    )}
                </div>
                <button
                    type="button"
                    onClick={dismiss}
                    aria-label="Not now"
                    className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800"
                >
                    <X size={18} />
                </button>
            </div>
        </div>
    );
};

export default InstallBanner;
