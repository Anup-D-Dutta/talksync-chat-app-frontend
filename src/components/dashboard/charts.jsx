import { useId, useMemo, useRef, useState } from "react";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const niceMax = (value) => {
    if (value <= 4) return 4;
    const pow = 10 ** Math.floor(Math.log10(value));
    const steps = [1, 2, 2.5, 5, 10];
    for (const s of steps) {
        if (value <= s * pow) return s * pow;
    }
    return 10 * pow;
};

/** Smooth path through points (monotone-ish cubic) */
const smoothPath = (pts) => {
    if (!pts.length) return "";
    if (pts.length === 1) return `M${pts[0][0]},${pts[0][1]}`;
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const cx = (x0 + x1) / 2;
        d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
    }
    return d;
};

export const shortDate = (key) =>
    new Date(`${key}T00:00:00`).toLocaleDateString([], { day: "numeric", month: "short" });

const weekday = (key) =>
    new Date(`${key}T00:00:00`).toLocaleDateString([], { weekday: "short" });

/* ------------------------------------------------------------------ */
/* Sparkline (inside stat cards)                                       */
/* ------------------------------------------------------------------ */

export const Sparkline = ({ values = [], color = "var(--series-1)", height = 40 }) => {

    const id = useId();
    const width = 120;
    const max = Math.max(1, ...values);

    const pts = values.map((v, i) => [
        values.length === 1 ? width / 2 : (i / (values.length - 1)) * width,
        height - 3 - (v / max) * (height - 8),
    ]);

    const line = smoothPath(pts);
    const area = pts.length > 1 ? `${line} L${width},${height} L0,${height} Z` : "";

    return (
        <svg viewBox={`0 0 ${width} ${height}`} className="h-10 w-28" preserveAspectRatio="none" aria-hidden="true">
            <defs>
                <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity="0.28" />
                    <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
            </defs>
            {area && <path d={area} fill={`url(#${id})`} />}
            <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
    );
};

/* ------------------------------------------------------------------ */
/* Activity chart: messages sent vs received per day                   */
/* ------------------------------------------------------------------ */

const SERIES = [
    { key: "sent", label: "Sent", color: "var(--series-1)" },
    { key: "received", label: "Received", color: "var(--series-2)" },
];

/**
 * series: [{ key, label, color }]  (all on ONE shared y-axis)
 * extra:  optional { key, label } shown in the tooltip/table only
 */
export const ActivityChart = ({ data = [], series = SERIES, extra = { key: "calls", label: "Calls" }, ariaLabel = "Activity per day", emptyText = "No messages in this period yet" }) => {

    const gradId = useId();
    const wrapRef = useRef(null);
    const [hover, setHover] = useState(null);
    const [showTable, setShowTable] = useState(false);

    const W = 720;
    const H = 260;
    const pad = { top: 16, right: 12, bottom: 28, left: 34 };
    const innerW = W - pad.left - pad.right;
    const innerH = H - pad.top - pad.bottom;

    const max = useMemo(
        () => niceMax(Math.max(1, ...data.flatMap((d) => series.map((s) => d[s.key] || 0)))),
        [data, series]
    );

    const x = (i) => pad.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
    const y = (v) => pad.top + innerH - (v / max) * innerH;

    const ticks = [0, max / 4, max / 2, (3 * max) / 4, max];
    const labelEvery = data.length > 31 ? 14 : data.length > 7 ? 5 : 1;

    const totals = series.map((s) => ({ ...s, total: data.reduce((sum, d) => sum + d[s.key], 0) }));
    const empty = totals.every((t) => t.total === 0);

    const onMove = (e) => {
        const rect = wrapRef.current?.getBoundingClientRect();
        if (!rect || !data.length) return;
        const px = ((e.clientX - rect.left) / rect.width) * W;
        const i = Math.round(((px - pad.left) / innerW) * (data.length - 1));
        setHover(Math.max(0, Math.min(data.length - 1, i)));
    };

    const hovered = hover !== null ? data[hover] : null;

    return (
        <div>
            {/* Legend with totals (identity never relies on color alone) */}
            <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                {totals.map((s) => (
                    <div key={s.key} className="flex items-center gap-2 text-sm">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                        <span className="text-zinc-500 dark:text-zinc-400">{s.label}</span>
                        <span className="font-semibold tabular-nums text-zinc-900 dark:text-white">{s.total.toLocaleString()}</span>
                    </div>
                ))}
                <button
                    type="button"
                    onClick={() => setShowTable((v) => !v)}
                    className="ml-auto rounded-lg px-2.5 py-1 text-xs font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white"
                >
                    {showTable ? "Show chart" : "View as table"}
                </button>
            </div>

            {showTable ? (
                <div className="max-h-64 overflow-auto rounded-xl border border-zinc-100 dark:border-zinc-800">
                    <table className="w-full text-sm">
                        <thead className="sticky top-0 bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-800/80">
                            <tr>
                                <th className="px-3 py-2 font-medium">Date</th>
                                {series.map((s) => <th key={s.key} className="px-3 py-2 text-right font-medium">{s.label}</th>)}
                                {extra && <th className="px-3 py-2 text-right font-medium">{extra.label}</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                            {[...data].reverse().map((d) => (
                                <tr key={d.date} className="text-zinc-700 dark:text-zinc-300">
                                    <td className="px-3 py-2">{weekday(d.date)}, {shortDate(d.date)}</td>
                                    {series.map((s) => <td key={s.key} className="px-3 py-2 text-right tabular-nums">{d[s.key]}</td>)}
                                    {extra && <td className="px-3 py-2 text-right tabular-nums">{d[extra.key]}</td>}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div
                    ref={wrapRef}
                    className="relative"
                    onMouseMove={onMove}
                    onMouseLeave={() => setHover(null)}
                >
                    <svg viewBox={`0 0 ${W} ${H}`} className="h-64 w-full overflow-visible" role="img" aria-label={ariaLabel}>

                        <defs>
                            {series.map((s) => (
                                <linearGradient key={s.key} id={`${gradId}-${s.key}`} x1="0" x2="0" y1="0" y2="1">
                                    <stop offset="0%" stopColor={s.color} stopOpacity="0.22" />
                                    <stop offset="100%" stopColor={s.color} stopOpacity="0" />
                                </linearGradient>
                            ))}
                        </defs>

                        {/* Recessive grid */}
                        {ticks.map((t) => (
                            <g key={t}>
                                <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} stroke="var(--grid)" strokeDasharray={t === 0 ? "" : "3 5"} />
                                <text x={pad.left - 8} y={y(t) + 4} textAnchor="end" className="fill-zinc-400 text-[11px] tabular-nums">
                                    {Math.round(t)}
                                </text>
                            </g>
                        ))}

                        {/* X labels */}
                        {data.map((d, i) =>
                            (i % labelEvery === 0 || i === data.length - 1) && !(i !== data.length - 1 && data.length - 1 - i < labelEvery / 2) ? (
                                <text key={d.date} x={x(i)} y={H - 6} textAnchor="middle" className="fill-zinc-400 text-[11px]">
                                    {data.length <= 7 ? weekday(d.date) : shortDate(d.date)}
                                </text>
                            ) : null
                        )}

                        {/* Areas + lines */}
                        {series.map((s) => {
                            const pts = data.map((d, i) => [x(i), y(d[s.key])]);
                            const line = smoothPath(pts);
                            return (
                                <g key={s.key}>
                                    {pts.length > 1 && (
                                        <path
                                            d={`${line} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`}
                                            fill={`url(#${gradId}-${s.key})`}
                                        />
                                    )}
                                    <path d={line} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="dash-line" />
                                </g>
                            );
                        })}

                        {/* Crosshair */}
                        {hovered && (
                            <g>
                                <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + innerH} stroke="currentColor" className="text-zinc-300 dark:text-zinc-600" strokeDasharray="4 4" />
                                {series.map((s) => (
                                    <circle key={s.key} cx={x(hover)} cy={y(hovered[s.key])} r="5" fill={s.color} stroke="var(--color-white)" strokeWidth="2" className="dark:[stroke:var(--color-zinc-900)]" />
                                ))}
                            </g>
                        )}
                    </svg>

                    {empty && (
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                            <p className="rounded-full bg-white/90 px-4 py-2 text-sm text-zinc-500 shadow-sm dark:bg-zinc-900/90">
                                {emptyText}
                            </p>
                        </div>
                    )}

                    {/* Tooltip */}
                    {hovered && (
                        <div
                            className="pointer-events-none absolute top-2 z-10 min-w-40 rounded-xl border border-zinc-200 bg-white/95 px-3 py-2.5 text-sm shadow-xl backdrop-blur dark:border-zinc-700 dark:bg-zinc-800/95"
                            style={{
                                left: `${(x(hover) / W) * 100}%`,
                                transform: `translateX(${hover > data.length / 2 ? "calc(-100% - 12px)" : "12px"})`,
                            }}
                        >
                            <p className="mb-1.5 font-semibold text-zinc-900 dark:text-white">
                                {weekday(hovered.date)}, {shortDate(hovered.date)}
                            </p>
                            {series.map((s) => (
                                <p key={s.key} className="flex items-center justify-between gap-4 text-zinc-600 dark:text-zinc-300">
                                    <span className="flex items-center gap-2">
                                        <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                                        {s.label}
                                    </span>
                                    <span className="font-semibold tabular-nums text-zinc-900 dark:text-white">{hovered[s.key]}</span>
                                </p>
                            ))}
                            {extra && (
                                <p className="flex items-center justify-between gap-4 text-zinc-600 dark:text-zinc-300">
                                    <span className="pl-4">{extra.label}</span>
                                    <span className="font-semibold tabular-nums text-zinc-900 dark:text-white">{hovered[extra.key]}</span>
                                </p>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

/* ------------------------------------------------------------------ */
/* Donut                                                               */
/* ------------------------------------------------------------------ */

export const Donut = ({ segments = [], size = 176, thickness = 22, center }) => {

    const [active, setActive] = useState(null);

    const total = segments.reduce((s, x) => s + x.value, 0);
    const r = (size - thickness) / 2;
    const c = 2 * Math.PI * r;
    const gap = total && segments.filter((s) => s.value).length > 1 ? 3 : 0; // 2px+ surface gap

    let offset = 0;

    return (
        <div className="relative" style={{ width: size, height: size }}>
            <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90" role="img" aria-label="Breakdown">
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--grid)" strokeWidth={thickness} />
                {total > 0 && segments.map((s, i) => {
                    if (!s.value) return null;
                    const len = (s.value / total) * c;
                    const dash = Math.max(0, len - gap);
                    const el = (
                        <circle
                            key={s.label}
                            cx={size / 2}
                            cy={size / 2}
                            r={r}
                            fill="none"
                            stroke={s.color}
                            strokeWidth={active === i ? thickness + 4 : thickness}
                            strokeDasharray={`${dash} ${c - dash}`}
                            strokeDashoffset={-offset}
                            strokeLinecap="butt"
                            className="cursor-pointer transition-all duration-200"
                            onMouseEnter={() => setActive(i)}
                            onMouseLeave={() => setActive(null)}
                        >
                            <title>{`${s.label}: ${s.value}`}</title>
                        </circle>
                    );
                    offset += len;
                    return el;
                })}
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                {active !== null && segments[active] ? (
                    <>
                        <span className="text-2xl font-bold tabular-nums text-zinc-900 dark:text-white">{segments[active].value}</span>
                        <span className="text-xs text-zinc-500">{segments[active].label}</span>
                    </>
                ) : center}
            </div>
        </div>
    );
};

/* ------------------------------------------------------------------ */
/* Heatmap: when you chat (day x hour)                                 */
/* ------------------------------------------------------------------ */

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const hourLabel = (h) => {
    const d = new Date();
    d.setHours(h, 0, 0, 0);
    return d.toLocaleTimeString([], { hour: "numeric" });
};

export const Heatmap = ({ grid = [] }) => {

    const [hover, setHover] = useState(null);

    const max = Math.max(0, ...grid.flat());

    // 5-step sequential ramp of one hue
    const level = (v) => (v === 0 || max === 0 ? 0 : Math.min(4, Math.ceil((v / max) * 4)));
    const alpha = [0, 0.22, 0.45, 0.7, 1];

    return (
        <div className="relative">

            <div className="overflow-x-auto pb-1">
                <div className="min-w-[560px]">

                    <div className="ml-10 grid grid-cols-24 gap-[3px]">
                        {Array.from({ length: 24 }, (_, h) => (
                            <span key={h} className="text-center text-[10px] text-zinc-400">
                                {h % 3 === 0 ? hourLabel(h).replace(/\s/g, "").toLowerCase() : ""}
                            </span>
                        ))}
                    </div>

                    {grid.map((row, d) => (
                        <div key={d} className="mt-[3px] flex items-center">
                            <span className="w-10 shrink-0 text-xs text-zinc-400">{DAYS[d]}</span>
                            <div className="grid flex-1 grid-cols-24 gap-[3px]">
                                {row.map((v, h) => (
                                    <div
                                        key={h}
                                        onMouseEnter={() => setHover({ d, h, v })}
                                        onMouseLeave={() => setHover(null)}
                                        className="aspect-square rounded-[4px] bg-zinc-100 transition hover:ring-2 hover:ring-zinc-400 dark:bg-zinc-800/80"
                                        style={level(v) ? { background: `rgb(var(--heat) / ${alpha[level(v)]})` } : undefined}
                                        aria-label={`${DAYS[d]} ${hourLabel(h)}: ${v} messages`}
                                    />
                                ))}
                            </div>
                        </div>
                    ))}

                </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500">
                <span className="min-h-4">
                    {hover
                        ? <><span className="font-semibold text-zinc-900 dark:text-white">{hover.v} messages</span> on {DAYS[hover.d]} around {hourLabel(hover.h)}</>
                        : "Hover a square to see details"}
                </span>
                <span className="flex items-center gap-1.5">
                    Less
                    {alpha.map((a, i) => (
                        <span
                            key={i}
                            className="h-3 w-3 rounded-[3px] bg-zinc-100 dark:bg-zinc-800"
                            style={i ? { background: `rgb(var(--heat) / ${a})` } : undefined}
                        />
                    ))}
                    More
                </span>
            </div>
        </div>
    );
};
