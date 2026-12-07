import { useEffect } from "react";
import { Copy, Pencil, Reply, Star, Trash2, X } from "lucide-react";

import { QUICK_REACTIONS } from "./Reactions";

const BarButton = ({ title, onClick, children, danger }) => (
    <button
        type="button"
        title={title}
        aria-label={title}
        onClick={onClick}
        className={`flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90 ${danger
            ? "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
            : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"}`}
    >
        {children}
    </button>
);

/**
 * Phone: replaces the chat header after a long-press on a message
 * (like WhatsApp). Quick reactions sit just below it.
 */
const MessageActionBar = ({
    message,
    own,
    starred,
    myReaction,
    onClose,
    onReact,
    onReply,
    onCopy,
    onStar,
    onEdit,
    onDelete,
}) => {
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    const canCopy = !!message.content || message.type === "image";
    const canEdit = own && message.type === "text";

    // Run the action, then leave selection mode
    const run = (fn) => () => {
        onClose();
        fn?.(message);
    };

    return (
        <div className="relative z-20 shrink-0 animate-fade-in">
            <div className="flex h-16 items-center gap-1 border-b border-zinc-200 bg-white px-2 dark:border-zinc-800 dark:bg-zinc-900">
                <BarButton title="Cancel" onClick={onClose}>
                    <X size={21} />
                </BarButton>
                <span className="flex-1 pl-1 text-base font-semibold text-zinc-900 dark:text-white">1</span>

                {onReply && (
                    <BarButton title="Reply" onClick={run(onReply)}>
                        <Reply size={20} />
                    </BarButton>
                )}
                {canCopy && (
                    <BarButton title="Copy" onClick={run(onCopy)}>
                        <Copy size={19} />
                    </BarButton>
                )}
                {onStar && (
                    <BarButton title={starred ? "Unstar" : "Star"} onClick={run(onStar)}>
                        <Star size={20} className={starred ? "fill-amber-400 text-amber-500" : ""} />
                    </BarButton>
                )}
                {canEdit && onEdit && (
                    <BarButton title="Edit" onClick={run(onEdit)}>
                        <Pencil size={19} />
                    </BarButton>
                )}
                {own && onDelete && (
                    <BarButton title="Delete" danger onClick={run(onDelete)}>
                        <Trash2 size={19} />
                    </BarButton>
                )}
            </div>

            {onReact && (
                <div className="absolute left-1/2 top-full mt-2 flex -translate-x-1/2 gap-1 rounded-full border border-zinc-200 bg-white px-2 py-1.5 shadow-xl animate-pop-in dark:border-zinc-700 dark:bg-zinc-900">
                    {QUICK_REACTIONS.map((emoji) => (
                        <button
                            key={emoji}
                            type="button"
                            onClick={() => {
                                onClose();
                                onReact(message, emoji);
                            }}
                            className={`flex h-10 w-10 items-center justify-center rounded-full text-[22px] transition active:scale-90 ${myReaction === emoji ? "bg-indigo-100 dark:bg-indigo-500/20" : "hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}
                            aria-label={`React ${emoji}`}
                        >
                            {emoji}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default MessageActionBar;
