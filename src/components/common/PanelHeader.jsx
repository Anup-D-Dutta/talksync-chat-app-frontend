import { ArrowLeft } from "lucide-react";

/** Title row used at the top of the left panels. onBack adds a ← button on phones. */
const PanelHeader = ({ title, children, onBack }) => (
    <div className={`flex h-16 shrink-0 items-center justify-between ${onBack ? "pl-2 pr-5 md:px-5" : "px-5"}`}>
        <div className="flex min-w-0 items-center gap-1">
            {onBack && (
                <button
                    type="button"
                    onClick={onBack}
                    aria-label="Back"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100 md:hidden dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                    <ArrowLeft size={20} />
                </button>
            )}
            <h1 className="truncate text-xl font-bold tracking-tight text-zinc-900 dark:text-white">
                {title}
            </h1>
        </div>
        <div className="flex items-center gap-1">{children}</div>
    </div>
);

export const IconButton = ({ title, onClick, children, badge = 0, className = "" }) => (
    <button
        type="button"
        title={title}
        aria-label={title}
        onClick={onClick}
        className={`relative flex h-10 w-10 items-center justify-center rounded-full text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white ${className}`}
    >
        {children}
        {badge > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-zinc-900">
                {badge > 99 ? "99+" : badge}
            </span>
        )}
    </button>
);

export default PanelHeader;
