import { useCallback, useEffect, useRef, useState } from "react";
import {
    ChevronLeft,
    ChevronRight,
    Eye,
    LoaderCircle,
    Pause,
    Play,
    Send,
    Trash2,
    X,
} from "lucide-react";
import toast from "react-hot-toast";

import Avatar from "../common/Avatar";
import { deleteStatus, getStatusViewers, markStatusViewed } from "../../api/status.api";
import { createPrivateChat } from "../../api/chat.api";
import { sendMessage } from "../../api/message.api";
import { getErrorMessage } from "../../api/axios";
import { mediaUrl } from "../../utils/media";
import { formatListTime } from "../../utils/format";
import { STATUS_BACKGROUNDS, STATUS_FONTS, textSize, timeAgo } from "./statusStyles";

const durationFor = (s) =>
    s.type === "image" ? 6000 : Math.min(10000, 5000 + (s.text?.length || 0) * 25);

const ViewersSheet = ({ statusId, onClose }) => {
    const [viewers, setViewers] = useState(null);

    useEffect(() => {
        getStatusViewers(statusId)
            .then((res) => setViewers(res.data.data))
            .catch((err) => { toast.error(getErrorMessage(err)); setViewers([]); });
    }, [statusId]);

    return (
        <div className="absolute inset-0 z-30 flex items-end justify-center" onClick={onClose}>
            <div className="absolute inset-0 bg-black/40" />
            <div
                className="relative max-h-[60%] w-full max-w-md overflow-hidden rounded-t-3xl bg-white text-zinc-900 shadow-2xl animate-pop-in dark:bg-zinc-900 dark:text-white"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
                    <h3 className="flex items-center gap-2 font-semibold"><Eye size={18} /> Viewed by {viewers?.length ?? "…"}</h3>
                    <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Close"><X size={18} /></button>
                </div>
                <div className="max-h-[45vh] overflow-y-auto p-2">
                    {!viewers && <div className="flex justify-center py-8"><LoaderCircle className="animate-spin text-zinc-400" /></div>}
                    {viewers?.length === 0 && <p className="py-10 text-center text-sm text-zinc-500">No views yet.</p>}
                    {viewers?.map((v) => (
                        <div key={v.user._id} className="flex items-center gap-3 rounded-xl px-3 py-2">
                            <Avatar src={v.user.avatar?.url} name={v.user.name} size={40} />
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-medium">{v.user.name}</p>
                                <p className="text-xs text-zinc-500">{formatListTime(v.viewedAt)}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/**
 * groups: [{ user, statuses: [...] }]  (own = true → it's my status)
 */
const StatusViewer = ({ groups, startGroup = 0, startIndex = 0, own = false, onClose, onViewed, onDeleted }) => {
    const [groupIndex, setGroupIndex] = useState(startGroup);
    const [index, setIndex] = useState(startIndex);
    const [progress, setProgress] = useState(0);
    const [paused, setPaused] = useState(false);
    const [ready, setReady] = useState(false);
    const [showViewers, setShowViewers] = useState(false);
    const [reply, setReply] = useState("");
    const [sending, setSending] = useState(false);

    const group = groups[groupIndex];
    const status = group?.statuses[index];

    const elapsedRef = useRef(0);
    const lastTickRef = useRef(null);
    const pressRef = useRef({ time: 0, x: 0 });

    const holding = paused || showViewers || sending || !ready;

    const goNext = useCallback(() => {
        if (!group) return onClose();
        if (index < group.statuses.length - 1) {
            setIndex(index + 1);
        } else if (groupIndex < groups.length - 1) {
            setGroupIndex(groupIndex + 1);
            setIndex(0);
        } else {
            onClose();
        }
    }, [group, index, groupIndex, groups.length, onClose]);

    const goPrev = useCallback(() => {
        if (index > 0) {
            setIndex(index - 1);
        } else if (groupIndex > 0) {
            const prev = groups[groupIndex - 1];
            setGroupIndex(groupIndex - 1);
            setIndex(prev.statuses.length - 1);
        } else {
            elapsedRef.current = 0;
            setProgress(0);
        }
    }, [index, groupIndex, groups]);

    // Reset timer when the status changes; mark it seen
    useEffect(() => {
        elapsedRef.current = 0;
        setProgress(0);
        setReady(status?.type !== "image");
        setReply("");

        if (status && !own && !status.viewed) {
            markStatusViewed(status._id).catch(() => { });
            onViewed?.(status._id);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [status?._id]);

    // Progress animation
    useEffect(() => {
        if (!status) return;

        let raf;
        const total = durationFor(status);

        const tick = (t) => {
            if (lastTickRef.current !== null && !holding) {
                elapsedRef.current += t - lastTickRef.current;
            }
            lastTickRef.current = t;

            const p = Math.min(1, elapsedRef.current / total);
            setProgress(p);

            if (p >= 1) {
                goNext();
                return;
            }
            raf = requestAnimationFrame(tick);
        };

        lastTickRef.current = null;
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [status, holding, goNext]);

    // Keyboard
    useEffect(() => {
        const onKey = (e) => {
            if (e.target.tagName === "INPUT") {
                if (e.key === "Escape") e.target.blur();
                return;
            }
            if (e.key === "Escape") onClose();
            if (e.key === "ArrowRight") goNext();
            if (e.key === "ArrowLeft") goPrev();
            if (e.key === " ") { e.preventDefault(); setPaused((p) => !p); }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [goNext, goPrev, onClose]);

    if (!group || !status) return null;

    // Tap left third = back, elsewhere = next; press & hold = pause
    const onPointerDown = (e) => {
        pressRef.current = { time: Date.now(), x: e.clientX };
        setPaused(true);
    };

    const onPointerUp = (e) => {
        const short = Date.now() - pressRef.current.time < 250;
        setPaused(false);
        if (!short) return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (e.clientX - rect.left < rect.width / 3) goPrev();
        else goNext();
    };

    const handleDelete = async () => {
        if (!window.confirm("Delete this status?")) return;
        try {
            await deleteStatus(status._id);
            toast.success("Status deleted");
            onDeleted?.(status._id);
            if (group.statuses.length === 1) onClose();
            else if (index === group.statuses.length - 1) setIndex(index - 1);
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const sendReply = async (e) => {
        e.preventDefault();
        const text = reply.trim();
        if (!text) return;
        try {
            setSending(true);
            const chat = await createPrivateChat(group.user._id);
            const quoted = status.type === "image"
                ? `📷 ${status.caption || "Photo"}`
                : status.text.length > 80 ? `${status.text.slice(0, 80)}…` : status.text;
            await sendMessage({
                chatId: chat.data.data._id,
                content: `↩️ Replied to your status: "${quoted}"\n\n${text}`,
            });
            setReply("");
            toast.success(`Reply sent to ${group.user.name}`);
        } catch (err) {
            toast.error(getErrorMessage(err, "Reply not sent."));
        } finally {
            setSending(false);
        }
    };

    const font = STATUS_FONTS[status.font] || STATUS_FONTS.sans;

    return (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-zinc-950 text-white animate-fade-in">
            {/* Previous/next person (desktop) */}
            {groupIndex > 0 && (
                <button onClick={() => { setGroupIndex(groupIndex - 1); setIndex(0); }} className="absolute left-4 z-20 hidden h-12 w-12 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 md:flex" aria-label="Previous person">
                    <ChevronLeft size={26} />
                </button>
            )}
            {groupIndex < groups.length - 1 && (
                <button onClick={() => { setGroupIndex(groupIndex + 1); setIndex(0); }} className="absolute right-4 z-20 hidden h-12 w-12 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 md:flex" aria-label="Next person">
                    <ChevronRight size={26} />
                </button>
            )}

            <div className="relative flex h-full w-full max-w-md flex-col overflow-hidden md:h-[92vh] md:rounded-3xl md:shadow-2xl">
                {/* Content */}
                <div
                    className="absolute inset-0 flex select-none items-center justify-center"
                    style={{ background: status.type === "text" ? STATUS_BACKGROUNDS[status.background] || STATUS_BACKGROUNDS[0] : "#000" }}
                    onPointerDown={onPointerDown}
                    onPointerUp={onPointerUp}
                    onPointerLeave={() => setPaused(false)}
                >
                    {status.type === "text" ? (
                        <p
                            key={status._id}
                            className="max-h-full overflow-hidden whitespace-pre-wrap break-words px-8 text-center leading-snug drop-shadow-sm animate-pop-in"
                            style={{ fontFamily: font.family, fontWeight: font.weight, fontSize: textSize(status.text) }}
                        >
                            {status.text}
                        </p>
                    ) : (
                        <>
                            {!ready && <LoaderCircle className="absolute animate-spin text-white/70" size={32} />}
                            <img
                                key={status._id}
                                src={mediaUrl(status.media?.url)}
                                alt={status.caption || "Status"}
                                onLoad={() => setReady(true)}
                                onError={() => setReady(true)}
                                className={`max-h-full max-w-full object-contain transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`}
                                draggable={false}
                            />
                            {status.caption && (
                                <p className="absolute inset-x-0 bottom-24 bg-linear-to-t from-black/70 to-transparent px-6 pb-3 pt-10 text-center text-[15px]">
                                    {status.caption}
                                </p>
                            )}
                        </>
                    )}
                </div>
                {/* Top: progress + header */}
                <div className="relative z-10 bg-linear-to-b from-black/60 to-transparent px-3 pb-8 pt-3">
                    <div className="flex gap-1">
                        {group.statuses.map((s, i) => (
                            <div key={s._id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                                <div
                                    className="h-full rounded-full bg-white"
                                    style={{ width: i < index ? "100%" : i === index ? `${progress * 100}%` : "0%" }}
                                />
                            </div>
                        ))}
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                        <Avatar src={group.user?.avatar?.url} name={group.user?.name} size={40} />
                        <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold">{own ? "My status" : group.user?.name}</p>
                            <p className="text-xs text-white/75">{timeAgo(status.createdAt)}</p>
                        </div>
                        <button onClick={() => setPaused((p) => !p)} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15" aria-label={paused ? "Play" : "Pause"}>
                            {paused ? <Play size={18} fill="currentColor" /> : <Pause size={18} fill="currentColor" />}
                        </button>
                        {own && (
                            <button onClick={handleDelete} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15" aria-label="Delete status">
                                <Trash2 size={18} />
                            </button>
                        )}
                        <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15" aria-label="Close">
                            <X size={22} />
                        </button>
                    </div>
                </div>
                <div className="flex-1" />

                {/* Bottom: views (mine) or reply (friends) */}
                <div className="relative z-10 bg-linear-to-t from-black/60 to-transparent px-4 pb-5 pt-10">
                    {own ? (
                        <button
                            onClick={() => setShowViewers(true)}
                            className="mx-auto flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold backdrop-blur transition hover:bg-white/25"
                        >
                            <Eye size={17} /> {status.viewCount || 0} {status.viewCount === 1 ? "view" : "views"}
                        </button>
                    ) : (
                        <form onSubmit={sendReply} className="flex items-center gap-2">
                            <input
                                value={reply}
                                onChange={(e) => setReply(e.target.value)}
                                onFocus={() => setPaused(true)}
                                onBlur={() => setPaused(false)}
                                maxLength={1000}
                                placeholder={`Reply to ${group.user?.name?.split(" ")[0] || ""}…`}
                                className="h-11 flex-1 rounded-full border border-white/30 bg-black/30 px-4 text-sm text-white outline-none backdrop-blur placeholder:text-white/60 focus:border-white/60"
                            />
                            <button
                                type="submit"
                                disabled={!reply.trim() || sending}
                                className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-zinc-900 transition hover:scale-105 disabled:opacity-40"
                                aria-label="Send reply"
                            >
                                {sending ? <LoaderCircle size={18} className="animate-spin" /> : <Send size={18} />}
                            </button>
                        </form>
                    )}
                </div>
                {showViewers && <ViewersSheet statusId={status._id} onClose={() => setShowViewers(false)} />}
            </div>
        </div>
    );
};

export default StatusViewer;
