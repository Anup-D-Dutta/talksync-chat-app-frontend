import Avatar from "../common/Avatar";

/**
 * Avatar with a segmented ring: one segment per status,
 * colored = not seen yet, grey = seen.
 */
const StatusRing = ({ user, statuses = [], size = 52, children }) => {
    const count = statuses.length;
    const r = size / 2 + 3;
    const box = r * 2 + 4;
    const c = 2 * Math.PI * r;
    const gap = count > 1 ? Math.min(8, c / count / 3) : 0;
    const seg = count ? c / count : c;

    return (
        <div className="relative shrink-0" style={{ width: box, height: box }}>
            <svg viewBox={`0 0 ${box} ${box}`} className="absolute inset-0 -rotate-90" aria-hidden="true">
                <defs>
                    <linearGradient id="status-ring" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="var(--color-indigo-500)" />
                        <stop offset="100%" stopColor="#d946ef" />
                    </linearGradient>
                </defs>
                {count === 0 ? (
                    <circle cx={box / 2} cy={box / 2} r={r} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 5" className="text-zinc-300 dark:text-zinc-600" />
                ) : statuses.map((s, i) => (
                    <circle
                        key={s._id}
                        cx={box / 2}
                        cy={box / 2}
                        r={r}
                        fill="none"
                        stroke={s.viewed ? "var(--color-zinc-300)" : "url(#status-ring)"}
                        className={s.viewed ? "dark:[stroke:var(--color-zinc-600)]" : ""}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeDasharray={`${Math.max(1, seg - gap)} ${c}`}
                        strokeDashoffset={-i * seg}
                    />
                ))}
            </svg>
            <div className="absolute" style={{ top: (box - size) / 2, left: (box - size) / 2 }}>
                <Avatar src={user?.avatar?.url} name={user?.name} size={size} />
            </div>
            {children}
        </div>
    );
};

export default StatusRing;
