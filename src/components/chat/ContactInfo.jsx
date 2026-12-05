import { AtSign, Phone, Search, Video, X } from "lucide-react";
import Avatar from "../common/Avatar";
import { lastSeenText } from "../../utils/format";

const Action = ({ icon: Icon, label, onClick, disabled }) => (
    <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="flex flex-1 flex-col items-center gap-2 rounded-2xl border border-zinc-200 py-3 text-sm text-zinc-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:text-zinc-300 dark:hover:border-indigo-500/30 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-400"
    >
        <Icon size={20} />
        {label}
    </button>
);

const ContactInfo = ({
    user,
    online,
    lastSeen,
    inCall,
    onClose,
    media = [],
    onOpenImage,
    onVoiceCall,
    onVideoCall,
    onSearch,
}) => {
    if (!user) return null;

    return (
        <div className="flex h-full flex-col bg-white animate-slide-in dark:bg-zinc-900">
            <div className="flex h-16 shrink-0 items-center gap-3 border-b border-zinc-200 px-4 dark:border-zinc-800">
                <button
                    className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white"
                    onClick={onClose}
                    aria-label="Close"
                >
                    <X size={20} />
                </button>
                <h2 className="font-semibold text-zinc-900 dark:text-white">Contact info</h2>
            </div>
            <div className="flex-1 overflow-y-auto">
                <div className="flex flex-col items-center px-6 pb-6 pt-8">
                    <Avatar src={user.avatar?.url} name={user.name} size={120} online={online} />
                    <h1 className="mt-4 text-2xl font-bold text-zinc-900 dark:text-white">{user.name}</h1>
                    <p className="mt-0.5 flex items-center gap-1 text-zinc-500">
                        <AtSign size={14} />{user.username}
                    </p>
                    <p className={`mt-2 text-sm ${online ? "text-emerald-600 dark:text-emerald-400" : "text-zinc-400"}`}>
                        {online ? "Online" : lastSeenText(lastSeen)}
                    </p>
                </div>
                <div className="flex gap-3 px-6">
                    <Action icon={Phone} label="Voice" onClick={onVoiceCall} disabled={inCall} />
                    <Action icon={Video} label="Video" onClick={onVideoCall} disabled={inCall} />
                    <Action icon={Search} label="Search" onClick={onSearch} />
                </div>
                <div className="m-6 rounded-2xl bg-zinc-50 p-4 dark:bg-zinc-800/60">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">About</h3>
                    <p className="mt-1.5 text-zinc-800 dark:text-zinc-200">
                        {user.bio || "Hey there! I am using TalkSync."}
                    </p>
                </div>
                {/* Shared photos */}
                <div className="mx-6 mb-6">
                    <div className="mb-2 flex items-center justify-between">
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Shared photos</h3>
                        <span className="text-xs text-zinc-400">{media.length}</span>
                    </div>
                    {media.length === 0 ? (
                        <p className="rounded-2xl bg-zinc-50 p-4 text-center text-sm text-zinc-500 dark:bg-zinc-800/60">
                            Photos you share will appear here.
                        </p>
                    ) : (
                        <div className="grid grid-cols-3 gap-1.5">
                            {media.slice(-12).reverse().map((m) => (
                                <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => onOpenImage?.(m.id)}
                                    className="aspect-square overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800"
                                >
                                    <img src={m.url} alt="" loading="lazy" className="h-full w-full object-cover transition hover:scale-105" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ContactInfo;
