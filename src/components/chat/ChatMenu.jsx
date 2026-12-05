import { useEffect, useRef } from "react";
import { Eraser, Info, MessageSquareOff, Search, Trash2 } from "lucide-react";

const Item = ({ icon: Icon, label, onClick, danger }) => (
    <button
        type="button"
        onClick={onClick}
        className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition ${danger
            ? "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
            : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
            }`}
    >
        <Icon size={17} />
        {label}
    </button>
);

const ChatMenu = ({
    onDismiss,
    onInfo,
    onSearch,
    onClose,
    onClear,
    onDelete,
}) => {
    const ref = useRef(null);

    // Close on outside click / Escape
    useEffect(() => {
        const onPointer = (e) => {
            // The trigger button toggles the menu itself
            if (e.target.closest?.("[data-menu-trigger]")) return;
            if (ref.current && !ref.current.contains(e.target)) onDismiss?.();
        };

        const onKey = (e) => {
            if (e.key === "Escape") onDismiss?.();
        };

        document.addEventListener("mousedown", onPointer);
        document.addEventListener("keydown", onKey);

        return () => {
            document.removeEventListener("mousedown", onPointer);
            document.removeEventListener("keydown", onKey);
        };
    }, [onDismiss]);

    return (
        <div
            ref={ref}
            className="absolute right-3 top-14 z-40 w-52 overflow-hidden rounded-xl border border-zinc-200 bg-white py-1.5 shadow-xl animate-pop-in dark:border-zinc-700 dark:bg-zinc-900"
        >
            {onInfo && <Item icon={Info} label="Contact info" onClick={onInfo} />}
            {onSearch && <Item icon={Search} label="Search messages" onClick={onSearch} />}
            <Item icon={MessageSquareOff} label="Close chat" onClick={onClose} />
            <div className="my-1 h-px bg-zinc-100 dark:bg-zinc-800" />
            <Item icon={Eraser} label="Clear chat" onClick={onClear} />
            <Item icon={Trash2} label="Delete chat" onClick={onDelete} danger />
        </div>
    );
};

export default ChatMenu;
