export const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

/** Little emoji bar to pick a reaction */
export const ReactionPicker = ({ onPick, mine, align = "left" }) => (
    <div
        className={`absolute bottom-full z-20 mb-1 flex items-center gap-0.5 rounded-full border border-zinc-200 bg-white p-1 shadow-xl animate-pop-in dark:border-zinc-700 dark:bg-zinc-800 ${align === "right" ? "right-0" : "left-0"}`}
        onClick={(e) => e.stopPropagation()}
    >
        {QUICK_REACTIONS.map((emoji) => (
            <button
                key={emoji}
                type="button"
                onClick={() => onPick(emoji)}
                className={`flex h-9 w-9 items-center justify-center rounded-full text-xl transition hover:-translate-y-0.5 hover:scale-125 ${mine === emoji ? "bg-indigo-100 dark:bg-indigo-500/20" : "hover:bg-zinc-100 dark:hover:bg-zinc-700"}`}
                aria-label={`React ${emoji}`}
            >
                {emoji}
            </button>
        ))}
    </div>
);

/** Chips under a message: 👍 2  ❤️ 1 */
export const ReactionChips = ({ reactions = [], userId, nameOf, onToggle, own }) => {
    if (!reactions.length) return null;

    const groups = new Map();
    for (const r of reactions) {
        const id = String(r.user?._id ?? r.user);
        if (!groups.has(r.emoji)) groups.set(r.emoji, []);
        groups.get(r.emoji).push(id);
    }

    return (
        <div className={`-mt-1.5 flex flex-wrap gap-1 px-1 ${own ? "justify-end" : "justify-start"}`}>
            {[...groups.entries()].map(([emoji, users]) => {
                const mine = users.includes(userId);
                const names = users.map((u) => (u === userId ? "You" : nameOf?.(u) || "Someone")).join(", ");
                return (
                    <button
                        key={emoji}
                        type="button"
                        title={names}
                        onClick={() => onToggle?.(emoji)}
                        className={`relative z-10 flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-sm shadow-sm transition hover:scale-105 ${mine
                            ? "border-indigo-300 bg-indigo-50 dark:border-indigo-500/50 dark:bg-indigo-500/20"
                            : "border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-800"}`}
                    >
                        <span className="leading-none">{emoji}</span>
                        {users.length > 1 && <span className="text-xs font-semibold tabular-nums text-zinc-600 dark:text-zinc-300">{users.length}</span>}
                    </button>
                );
            })}
        </div>
    );
};
