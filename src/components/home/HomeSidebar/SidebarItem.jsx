const SidebarItem = ({
    item,
    activeTab,
    setActiveTab,
    badge = 0,
    vertical = true,
}) => {
    const Icon = item.icon;
    const active = activeTab === item.tab;

    return (
        <div className={vertical ? "group relative" : "group relative min-w-0 flex-1"}>
            <button
                type="button"
                onClick={() => setActiveTab(item.tab)}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={`
                    relative flex items-center justify-center transition
                    ${vertical ? "h-11 w-11 rounded-xl" : "h-12 w-full flex-col gap-0.5 rounded-xl text-[11px] font-medium"}
                    ${active
                        ? vertical
                            ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30"
                            : "text-indigo-600 dark:text-indigo-400"
                        : vertical
                            ? "text-zinc-400 hover:bg-zinc-800 hover:text-white"
                            : "text-zinc-500 dark:text-zinc-400"}
                `}
            >
                <Icon size={vertical ? 20 : 22} />
                {!vertical && <span>{item.short || item.label}</span>}

                {badge > 0 && (
                    <span className={`absolute flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ${vertical ? "-right-1 -top-1 ring-zinc-900" : "right-2 top-0 ring-white dark:ring-zinc-900"}`}>
                        {badge > 99 ? "99+" : badge}
                    </span>
                )}
            </button>
            {vertical && (
                <span className="pointer-events-none absolute left-14 top-1/2 z-50 -translate-y-1/2 whitespace-nowrap rounded-lg bg-zinc-800 px-3 py-1.5 text-xs text-white opacity-0 shadow-lg transition group-hover:opacity-100">
                    {item.label}
                </span>
            )}
        </div>
    );
};

export default SidebarItem;
