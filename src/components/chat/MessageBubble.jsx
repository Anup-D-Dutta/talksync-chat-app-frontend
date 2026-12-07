import { memo, useRef, useState } from "react";
import {
    Check,
    CheckCheck,
    Copy,
    Pencil,
    Phone,
    PhoneMissed,
    Reply,
    SmilePlus,
    Star,
    Trash2,
    Video,
} from "lucide-react";
import toast from "react-hot-toast";

import AudioPlayer from "./AudioPlayer";
import { mediaUrl } from "../../utils/media";
import Linkify from "./Linkify";
import { ReactionChips, ReactionPicker } from "./Reactions";
import {
    callStatusText,
    formatTime,
    idOf,
    isCallMessage,
    isReadByOthers,
} from "../../utils/format";

const Action = ({ title, onClick, children, danger }) => (
    <button
        type="button"
        title={title}
        aria-label={title}
        onClick={onClick}
        className={`flex h-7 w-7 items-center justify-center rounded-full transition ${danger
            ? "text-zinc-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
            : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-700 dark:hover:text-white"
            }`}
    >
        {children}
    </button>
);

const CallBubble = ({ message, own, onCallBack }) => {
    const isVideo = message.type === "videoCall";
    const status = message.call?.status;
    const missed = !own && (status === "missed" || status === "cancelled");
    const Icon = missed ? PhoneMissed : isVideo ? Video : Phone;

    return (
        <div className={`flex ${own ? "justify-end" : "justify-start"}`}>
            <div className="w-64 rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-700/60 dark:bg-zinc-800">
                <div className="flex items-center gap-3">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-full ${missed
                        ? "bg-red-50 text-red-500 dark:bg-red-500/10"
                        : "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400"
                        }`}>
                        <Icon size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="font-semibold text-zinc-900 dark:text-white">
                            {isVideo ? "Video call" : "Voice call"}
                        </p>
                        <p className={`text-sm ${missed ? "text-red-500" : "text-zinc-500 dark:text-zinc-400"}`}>
                            {callStatusText(message, own)}
                        </p>
                    </div>
                    <span className="self-end text-[11px] text-zinc-400">{formatTime(message.createdAt)}</span>
                </div>
                {onCallBack && (
                    <button
                        type="button"
                        onClick={() => onCallBack(isVideo ? "video" : "audio")}
                        className="mt-3 w-full rounded-xl bg-zinc-100 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 dark:bg-zinc-700/60 dark:text-indigo-400 dark:hover:bg-zinc-700"
                    >
                        {own ? "Call again" : "Call back"}
                    </button>
                )}
            </div>
        </div>
    );
};

const replyPreviewText = (reply) => {
    if (reply.isDeleted) return "This message was deleted";
    if (reply.type === "image") return reply.content ? `📷 ${reply.content}` : "📷 Photo";
    if (reply.type === "audio") return "🎤 Voice message";
    return reply.content;
};

const MessageBubble = ({
    message,
    own,
    isGroup,
    userId,
    nameOf,
    firstInGroup = true,
    lastInGroup = true,
    highlighted = false,
    onReply,
    onEdit,
    onDelete,
    onCallBack,
    onReact,
    onOpenImage,
    starred = false,
    onStar,
    selected = false,
    selectionActive = false,
    onLongPress,
}) => {
    const [showPicker, setShowPicker] = useState(false);
    const pressTimer = useRef(null);
    const pressStart = useRef(null);

    if (isCallMessage(message)) {
        return <CallBubble message={message} own={own} onCallBack={onCallBack} />;
    }

    const deleted = message.isDeleted;
    const read = own && isReadByOthers(message);
    const reply = message.replyTo;
    const attachment = message.attachments?.[0];
    const isImage = message.type === "image" && attachment?.url && !deleted;
    const isAudio = message.type === "audio" && attachment?.url && !deleted;
    const hasText = !!message.content && !deleted;
    const myReaction = message.reactions?.find((r) => idOf(r.user) === userId)?.emoji;

    // Consecutive messages from the same person look like one stack
    const corners = own
        ? `${firstInGroup ? "" : "rounded-tr-md"} ${lastInGroup ? "rounded-br-sm" : "rounded-br-md"}`
        : `${firstInGroup ? "" : "rounded-tl-md"} ${lastInGroup ? "rounded-bl-sm" : "rounded-bl-md"}`;

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(message.content || attachment?.url || "");
            toast.success("Copied");
        } catch {
            toast.error("Couldn't copy");
        }
    };

    const react = (emoji) => {
        setShowPicker(false);
        onReact?.(message, emoji);
    };

    /* Phones: press and hold a message to show its actions at the top */
    const canSelect = !!onLongPress && !deleted;

    const cancelPress = () => clearTimeout(pressTimer.current);

    const touchHandlers = canSelect ? {
        onTouchStart: (e) => {
            const t = e.touches[0];
            pressStart.current = { x: t.clientX, y: t.clientY };
            cancelPress();
            pressTimer.current = setTimeout(() => {
                navigator.vibrate?.(15);
                onLongPress(message);
            }, 450);
        },
        onTouchMove: (e) => {
            const t = e.touches[0];
            const s = pressStart.current;
            if (s && Math.hypot(t.clientX - s.x, t.clientY - s.y) > 10) cancelPress();
        },
        onTouchEnd: cancelPress,
        onTouchCancel: cancelPress,
        // Stop the phone's own long-press menu (copy text / save image)
        onContextMenu: (e) => {
            if (window.matchMedia?.("(pointer: coarse)").matches) e.preventDefault();
        },
        // While a message is selected, a tap selects this one instead (or clears it)
        onClickCapture: (e) => {
            if (!selectionActive) return;
            e.preventDefault();
            e.stopPropagation();
            onLongPress(selected ? null : message);
        },
    } : {};

    // Photo with no caption: show time on top of the image
    const timeOnImage = isImage && !hasText;

    const meta = (
        <span className={`flex items-center gap-1 text-[10.5px] ${timeOnImage
            ? "rounded-full bg-black/45 px-2 py-0.5 text-white backdrop-blur-sm"
            : own ? "text-white/75" : "text-zinc-400"}`}
        >
            {starred && !deleted && <Star size={11} className="fill-current" aria-label="Starred" />}
            {message.isEdited && !deleted && <span>edited</span>}
            {formatTime(message.createdAt)}
            {own && !deleted && (
                read
                    ? <CheckCheck size={14} className={timeOnImage ? "text-sky-300" : "text-sky-200"} />
                    : <Check size={14} />
            )}
        </span>
    );

    return (
        <div className={`group relative flex flex-col ${own ? "items-end" : "items-start"}`}>
            <div className={`flex max-w-full items-end gap-1 ${own ? "flex-row-reverse" : "flex-row"}`}>
                <div
                    className={`
                        bubble relative max-w-[85%] shadow-sm transition sm:max-w-[70%]
                        rounded-2xl ${corners}
                        ${isImage ? "p-1" : "px-3.5 py-2"}
                        ${own ? "bubble-own text-white" : "bg-white text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"}
                        ${highlighted ? "ring-4 ring-amber-400/60" : ""}
                        ${selected ? "ring-2 ring-indigo-500 ring-offset-2 ring-offset-transparent brightness-95" : ""}
                        select-none [-webkit-touch-callout:none] md:select-text
                    `}
                    {...touchHandlers}
                    onDoubleClick={() => !deleted && onReact && react(myReaction || "❤️")}
                >
                    {isGroup && !own && firstInGroup && (
                        <p className={`mb-0.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 ${isImage ? "px-2 pt-1" : ""}`}>
                            {message.sender?.name}
                        </p>
                    )}

                    {reply && !deleted && (
                        <button
                            type="button"
                            onClick={() =>
                                document
                                    .getElementById(`msg-${reply._id}`)
                                    ?.scrollIntoView({ behavior: "smooth", block: "center" })
                            }
                            className={`mb-1.5 block w-full rounded-lg border-l-4 px-2.5 py-1.5 text-left text-xs ${own
                                ? "border-white/70 bg-white/15 text-white/90"
                                : "border-indigo-500 bg-zinc-100 text-zinc-600 dark:bg-zinc-700/60 dark:text-zinc-300"
                                }`}
                        >
                            <span className="block font-semibold">{reply.sender?.name || "Message"}</span>
                            <span className="line-clamp-2">{replyPreviewText(reply)}</span>
                        </button>
                    )}

                    {isImage && (
                        <button
                            type="button"
                            onClick={() => onOpenImage?.(message._id)}
                            className="relative block overflow-hidden rounded-xl"
                            aria-label="Open photo"
                        >
                            <img
                                src={mediaUrl(attachment.url)}
                                alt={message.content || "Photo"}
                                loading="lazy"
                                className="max-h-80 w-full min-w-40 cursor-zoom-in object-cover transition hover:brightness-95"
                                style={attachment.width && attachment.height ? { aspectRatio: `${attachment.width} / ${attachment.height}` } : undefined}
                            />
                            {timeOnImage && <span className="absolute bottom-2 right-2">{meta}</span>}
                        </button>
                    )}

                    {isAudio && (
                        <AudioPlayer src={mediaUrl(attachment.url)} duration={attachment.duration} seed={message._id} own={own} />
                    )}

                    {(hasText || deleted) && (
                        <p className={`whitespace-pre-wrap break-words text-[15px] leading-relaxed ${deleted ? "italic opacity-70" : ""} ${isImage ? "px-2.5 pb-1 pt-1.5" : ""}`}>
                            {deleted ? "This message was deleted" : <Linkify text={message.content} own={own} />}
                            {/* invisible copy of the time row, so it never overlaps the text */}
                            <span aria-hidden="true" className="invisible inline-block pl-3 align-bottom">{meta}</span>
                        </p>
                    )}

                    {!timeOnImage && (
                        <span className={`absolute right-2.5 ${isImage ? "bottom-2" : "bottom-1.5"}`}>{meta}</span>
                    )}

                    {isAudio && <span className="block h-3" />}
                </div>
                {!deleted && (
                    <div className="relative hidden items-center opacity-0 transition group-hover:opacity-100 focus-within:opacity-100 [@media(hover:hover)]:flex">
                        {onReact && (
                            <Action title="React" onClick={() => setShowPicker((s) => !s)}>
                                <SmilePlus size={15} />
                            </Action>
                        )}
                        {onReply && (
                            <Action title="Reply" onClick={() => onReply(message)}>
                                <Reply size={15} />
                            </Action>
                        )}
                        {(hasText || isImage) && (
                            <Action title="Copy" onClick={copy}>
                                <Copy size={14} />
                            </Action>
                        )}
                        {onStar && (
                            <Action title={starred ? "Unstar" : "Star"} onClick={() => onStar(message)}>
                                <Star size={14} className={starred ? "fill-amber-400 text-amber-500" : ""} />
                            </Action>
                        )}
                        {own && onEdit && message.type === "text" && (
                            <Action title="Edit" onClick={() => onEdit(message)}>
                                <Pencil size={14} />
                            </Action>
                        )}
                        {own && onDelete && (
                            <Action title="Delete" danger onClick={() => onDelete(message)}>
                                <Trash2 size={14} />
                            </Action>
                        )}

                        {showPicker && (
                            <ReactionPicker
                                mine={myReaction}
                                align={own ? "right" : "left"}
                                onPick={react}
                            />
                        )}
                    </div>
                )}
            </div>
            {!deleted && (
                <ReactionChips
                    reactions={message.reactions}
                    userId={userId}
                    nameOf={nameOf}
                    own={own}
                    onToggle={(emoji) => onReact?.(message, emoji)}
                />
            )}

            {showPicker && <div className="fixed inset-0 z-10" onClick={() => setShowPicker(false)} />}
        </div>
    );
};

export default memo(MessageBubble);
