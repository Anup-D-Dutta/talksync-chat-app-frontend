import { useEffect, useRef } from "react";

/**
 * Small dropdown menu. Closes on outside tap or Escape.
 * Put data-menu-trigger on the button that opens it, so that button can toggle it.
 */
export const PopupMenu = ({ onDismiss, className = "", children }) => {
    const ref = useRef(null);

    useEffect(() => {
        const onPointer = (e) => {
            if (e.target.closest?.("[data-menu-trigger]")) return;
            if (ref.current && !ref.current.contains(e.target)) onDismiss?.();
        };
        const onKey = (e) => e.key === "Escape" && onDismiss?.();

        document.addEventListener("mousedown", onPointer);
        document.addEventListener("touchstart", onPointer, { passive: true });
        document.addEventListener("keydown", onKey);

        return () => {
            document.removeEventListener("mousedown", onPointer);
            document.removeEventListener("touchstart", onPointer);
            document.removeEventListener("keydown", onKey);
        };
    }, [onDismiss]);

    return (
        <div
            ref={ref}
            role="menu"
            className={`absolute z-40 w-56 overflow-hidden rounded-xl border border-zinc-200 bg-white py-1.5 shadow-xl animate-pop-in dark:border-zinc-700 dark:bg-zinc-900 ${className}`}
        >
            {children}
        </div>
    );
};

export const MenuItem = ({ icon: Icon, label, onClick, danger, disabled }) => (
    <button
        type="button"
        role="menuitem"
        disabled={disabled}
        onClick={onClick}
        className={`flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-40 md:py-2.5 ${danger
            ? "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
            : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"}`}
    >
        <Icon size={18} className="shrink-0" />
        {label}
    </button>
);

export const MenuDivider = () => <div className="my-1 h-px bg-zinc-100 dark:bg-zinc-800" />;
