/** Title row used at the top of the left panels */
const PanelHeader = ({ title, children }) => (
    <div className="flex h-16 shrink-0 items-center justify-between px-5">
        <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white">
            {title}
        </h1>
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
