import { Bell, Check, Download, Keyboard, Moon, Palette, Smartphone, Sun, Volume2 } from "lucide-react";
import toast from "react-hot-toast";

import useTheme from "../../hooks/useTheme";
import useSettings, { ACCENTS, WALLPAPERS } from "../../context/SettingsContext";
import {
    notificationsSupported,
    playMessageSound,
    requestNotificationPermission,
} from "../../utils/notify";
import { promptInstall, useInstallState } from "../../pwa/install";

const Toggle = ({ checked, onChange, label }) => (
    <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-indigo-600" : "bg-zinc-300 dark:bg-zinc-600"}`}
    >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-5.5" : "left-0.5"}`} />
    </button>
);

const Row = ({ icon: Icon, title, hint, children }) => (
    <div className="flex items-center gap-3 px-4 py-3.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-zinc-500 shadow-sm dark:bg-zinc-900 dark:text-zinc-400">
            <Icon size={17} />
        </div>
        <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-zinc-900 dark:text-white">{title}</p>
            {hint && <p className="text-xs text-zinc-500">{hint}</p>}
        </div>
        {children}
    </div>
);

/** "Install TalkSync" — home-screen app on phones, desktop app on computers */
const InstallRow = () => {
    const { installed, canPrompt, ios } = useInstallState();

    let hint = "Open TalkSync in Chrome or Edge to install it";
    if (installed) hint = "You're using the installed app";
    else if (canPrompt) hint = "Add TalkSync to your home screen or desktop";
    else if (ios) hint = "In Safari: tap Share, then Add to Home Screen";

    return (
        <div>
            <h3 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">App</h3>
            <div className="overflow-hidden rounded-2xl bg-zinc-50 dark:bg-zinc-800/60">
                <Row icon={Smartphone} title={installed ? "Installed" : "Install app"} hint={hint}>
                    {installed ? (
                        <Check size={18} className="text-emerald-500" aria-label="Installed" />
                    ) : canPrompt ? (
                        <button
                            type="button"
                            onClick={async () => {
                                if ((await promptInstall()) === "accepted") toast.success("TalkSync installed");
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                        >
                            <Download size={15} /> Install
                        </button>
                    ) : null}
                </Row>
            </div>
        </div>
    );
};

const WALLPAPER_PREVIEW = {
    dots: "wallpaper-dots",
    plain: "wallpaper-plain",
    gradient: "wallpaper-gradient",
    doodle: "wallpaper-doodle",
};

const SettingsSection = () => {
    const { dark, setDark } = useTheme();
    const { settings, update } = useSettings();

    const enableDesktop = async (on) => {
        if (!on) return update({ desktopNotifications: false });
        if (!notificationsSupported()) {
            toast.error("This browser doesn't support notifications.");
            return;
        }
        const permission = await requestNotificationPermission();
        if (permission === "granted") {
            update({ desktopNotifications: true });
            toast.success("Desktop notifications on");
        } else {
            toast.error("Notifications are blocked. Allow them in your browser's site settings.");
        }
    };

    return (
        <div className="space-y-4">
            {/* Appearance */}
            <div>
                <h3 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">Appearance</h3>
                <div className="divide-y divide-zinc-200/70 overflow-hidden rounded-2xl bg-zinc-50 dark:divide-zinc-700/50 dark:bg-zinc-800/60">
                    <Row icon={dark ? Moon : Sun} title="Dark mode" hint={dark ? "On" : "Off"}>
                        <Toggle checked={dark} onChange={setDark} label="Dark mode" />
                    </Row>
                    <div className="px-4 py-3.5">
                        <div className="mb-3 flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-zinc-500 shadow-sm dark:bg-zinc-900 dark:text-zinc-400">
                                <Palette size={17} />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-zinc-900 dark:text-white">Accent color</p>
                                <p className="text-xs text-zinc-500">{ACCENTS.find((a) => a.id === settings.accent)?.label}</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2.5 pl-12">
                            {ACCENTS.map((a) => (
                                <button
                                    key={a.id}
                                    type="button"
                                    title={a.label}
                                    aria-label={`${a.label} accent`}
                                    aria-pressed={settings.accent === a.id}
                                    onClick={() => update({ accent: a.id })}
                                    className={`flex h-8 w-8 items-center justify-center rounded-full text-white shadow-sm ring-offset-2 ring-offset-zinc-50 transition hover:scale-110 dark:ring-offset-zinc-800 ${settings.accent === a.id ? "ring-2 ring-zinc-900 dark:ring-white" : ""}`}
                                    style={{ background: a.swatch }}
                                >
                                    {settings.accent === a.id && <Check size={15} strokeWidth={3} />}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="px-4 py-3.5">
                        <p className="mb-3 text-sm font-medium text-zinc-900 dark:text-white">Chat wallpaper</p>
                        <div className="grid grid-cols-4 gap-2">
                            {WALLPAPERS.map((w) => (
                                <button
                                    key={w.id}
                                    type="button"
                                    onClick={() => update({ wallpaper: w.id })}
                                    aria-pressed={settings.wallpaper === w.id}
                                    className={`group overflow-hidden rounded-xl text-left ring-2 transition ${settings.wallpaper === w.id ? "ring-indigo-600" : "ring-transparent hover:ring-zinc-300 dark:hover:ring-zinc-600"}`}
                                >
                                    <div className={`chat-bg h-14 ${WALLPAPER_PREVIEW[w.id]}`} />
                                    <p className="bg-white px-2 py-1 text-[11px] font-medium text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300">{w.label}</p>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
            {/* Notifications */}
            <div>
                <h3 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">Notifications</h3>
                <div className="divide-y divide-zinc-200/70 overflow-hidden rounded-2xl bg-zinc-50 dark:divide-zinc-700/50 dark:bg-zinc-800/60">
                    <Row icon={Volume2} title="Message sounds" hint="Play a sound for new messages">
                        <Toggle
                            checked={settings.sounds}
                            label="Message sounds"
                            onChange={(on) => {
                                update({ sounds: on });
                                if (on) playMessageSound();
                            }}
                        />
                    </Row>
                    <Row icon={Bell} title="Desktop notifications" hint="Show alerts when TalkSync is in the background">
                        <Toggle checked={settings.desktopNotifications} onChange={enableDesktop} label="Desktop notifications" />
                    </Row>
                </div>
            </div>
            {/* App */}
            <InstallRow />

            {/* Chat */}
            <div>
                <h3 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">Chats</h3>
                <div className="overflow-hidden rounded-2xl bg-zinc-50 dark:bg-zinc-800/60">
                    <Row icon={Keyboard} title="Enter to send" hint={settings.enterToSend ? "Shift + Enter for a new line" : "Ctrl + Enter sends, Enter adds a line"}>
                        <Toggle checked={settings.enterToSend} onChange={(on) => update({ enterToSend: on })} label="Enter to send" />
                    </Row>
                </div>
            </div>
        </div>
    );
};

export default SettingsSection;
