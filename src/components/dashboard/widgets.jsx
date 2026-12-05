import {
    ArrowDownRight,
    ArrowUpRight,
    Flame,
    Minus,
    Phone,
    PhoneMissed,
    Video,
} from "lucide-react";

import Avatar from "../common/Avatar";
import { Sparkline } from "./charts";
import { formatCallDuration, formatListTime } from "../../utils/format";

/* ------------------------------------------------------------------ */

export const Card = ({ title, subtitle, action, children, className = "", style }) => (
    <section className={`dash-card dash-enter ${className}`} style={style}>
        {(title || action) && (
            <header className="mb-5 flex items-start justify-between gap-3">
                <div>
                    <h2 className="font-semibold text-zinc-900 dark:text-white">{title}</h2>
                    {subtitle && <p className="mt-0.5 text-sm text-zinc-500">{subtitle}</p>}
                </div>
                {action}
            </header>
        )}
        {children}
    </section>
);

export const Trend = ({ value, inverse = false }) => {

    if (value === undefined || value === null) return null;

    const up = value > 0;
    const flat = value === 0;
    const good = inverse ? !up : up;

    const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;

    return (
        <span
            className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${flat
                ? "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                : good
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                    : "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400"
                }`}
            title="Compared with the previous period"
        >
            <Icon size={13} />
            {flat ? "0%" : `${Math.abs(value)}%`}
        </span>
    );
};

/* ------------------------------------------------------------------ */
/* KPI card                                                            */
/* ------------------------------------------------------------------ */

export const StatCard = ({ icon: Icon, label, value, sub, trend, spark, sparkColor, tint, delay = 0 }) => (
    <div
        className="dash-card dash-enter group relative overflow-hidden"
        style={{ animationDelay: `${delay}ms` }}
    >
        <div className={`absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-60 blur-2xl transition group-hover:opacity-90 ${tint}`} />

        <div className="relative flex items-start justify-between">
            <div className={`flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-lg ${tint}`}>
                <Icon size={20} />
            </div>
            <Trend value={trend} />
        </div>

        <p className="relative mt-4 text-sm font-medium text-zinc-500 dark:text-zinc-400">{label}</p>

        <div className="relative mt-1 flex items-end justify-between gap-3">
            <div>
                <p className="text-3xl font-bold tracking-tight tabular-nums text-zinc-900 dark:text-white">{value}</p>
                {sub && <p className="mt-1 text-xs text-zinc-500">{sub}</p>}
            </div>
            {spark && <Sparkline values={spark} color={sparkColor} />}
        </div>
    </div>
);

/* ------------------------------------------------------------------ */
/* Top contacts                                                        */
/* ------------------------------------------------------------------ */

export const TopContacts = ({ contacts = [], onOpenChat, onCall, inCall }) => {

    if (!contacts.length) {
        return (
            <p className="py-10 text-center text-sm text-zinc-500">
                Chat with friends and your top contacts will show up here.
            </p>
        );
    }

    const max = Math.max(1, ...contacts.map((c) => c.messages));

    return (
        <ol className="space-y-1">
            {contacts.map((c, i) => (
                <li key={c.chatId}>
                    <div
                        role="button"
                        tabIndex={0}
                        onClick={() => onOpenChat?.(c.chatId)}
                        onKeyDown={(e) => e.key === "Enter" && onOpenChat?.(c.chatId)}
                        className="group flex cursor-pointer items-center gap-3 rounded-2xl p-2 transition hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
                    >
                        <span className="w-4 text-center text-sm font-bold text-zinc-300 dark:text-zinc-600">{i + 1}</span>

                        <Avatar src={c.avatar} name={c.name} size={42} online={c.online} />

                        <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                                <p className="truncate font-medium text-zinc-900 dark:text-white">{c.name}</p>
                                <p className="shrink-0 text-xs tabular-nums text-zinc-500">
                                    {c.messages} msgs{c.calls ? ` · ${c.calls} calls` : ""}
                                </p>
                            </div>
                            {/* share-of-messages bar: sent vs received */}
                            <div className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800" style={{ width: `${Math.max(12, (c.messages / max) * 100)}%` }}>
                                <span style={{ width: `${c.messages ? (c.sent / c.messages) * 100 : 0}%`, background: "var(--series-1)" }} />
                                <span className="ml-[2px] flex-1" style={{ background: "var(--series-2)" }} />
                            </div>
                        </div>

                        {!c.isGroup && (
                            <div className="flex opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                                <button
                                    type="button"
                                    title="Voice call"
                                    disabled={inCall}
                                    onClick={(e) => { e.stopPropagation(); onCall?.(c, "audio"); }}
                                    className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-40 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-400"
                                >
                                    <Phone size={15} />
                                </button>
                                <button
                                    type="button"
                                    title="Video call"
                                    disabled={inCall}
                                    onClick={(e) => { e.stopPropagation(); onCall?.(c, "video"); }}
                                    className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-40 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-400"
                                >
                                    <Video size={16} />
                                </button>
                            </div>
                        )}
                    </div>
                </li>
            ))}
            <li className="flex items-center gap-4 px-2 pt-3 text-xs text-zinc-500">
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: "var(--series-1)" }} /> You sent</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: "var(--series-2)" }} /> They sent</span>
            </li>
        </ol>
    );
};

/* ------------------------------------------------------------------ */
/* Recent messages                                                     */
/* ------------------------------------------------------------------ */

export const RecentMessages = ({ messages = [], onOpenChat }) => {

    if (!messages.length) {
        return <p className="py-10 text-center text-sm text-zinc-500">No messages yet.</p>;
    }

    return (
        <ul className="-mx-2 space-y-0.5">
            {messages.map((m) => {
                const isCall = m.type === "videoCall" || m.type === "audioCall";
                const missed = isCall && ["missed", "cancelled"].includes(m.call?.status);
                return (
                    <li key={m._id}>
                        <button
                            type="button"
                            onClick={() => onOpenChat?.(m.chatId)}
                            className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
                        >
                            <Avatar src={m.sender?.avatar?.url} name={m.sender?.name} size={38} />
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                    <p className={`truncate text-sm ${m.unread ? "font-semibold text-zinc-900 dark:text-white" : "font-medium text-zinc-800 dark:text-zinc-200"}`}>
                                        {m.sender?.name}
                                        {m.chatName && <span className="font-normal text-zinc-400"> · {m.chatName}</span>}
                                    </p>
                                    <span className="shrink-0 text-[11px] text-zinc-400">{formatListTime(m.createdAt)}</span>
                                </div>
                                <p className={`flex items-center gap-1.5 truncate text-sm ${missed ? "text-rose-600 dark:text-rose-400" : "text-zinc-500"}`}>
                                    {isCall && (missed ? <PhoneMissed size={13} /> : m.type === "audioCall" ? <Phone size={13} /> : <Video size={13} />)}
                                    {isCall
                                        ? `${m.type === "audioCall" ? "Voice" : "Video"} call${missed ? " · missed" : ""}`
                                        : m.content}
                                </p>
                            </div>
                            {m.unread && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-indigo-600" aria-label="Unread" />}
                        </button>
                    </li>
                );
            })}
        </ul>
    );
};

/* ------------------------------------------------------------------ */
/* Streak                                                              */
/* ------------------------------------------------------------------ */

export const StreakCard = ({ streak }) => {

    const current = streak?.current || 0;
    const best = streak?.best || 0;
    const goal = Math.max(7, Math.ceil((current + 1) / 7) * 7);
    const pct = Math.min(100, (current / goal) * 100);

    return (
        <div className="dash-card dash-enter relative overflow-hidden">
            <div className="absolute -right-6 -top-10 h-36 w-36 rounded-full bg-orange-400/20 blur-2xl" />

            <div className="relative flex items-center gap-4">
                <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-amber-400 to-orange-600 text-white shadow-lg shadow-orange-500/30 ${current ? "animate-pulse" : ""}`}>
                    <Flame size={28} />
                </div>
                <div>
                    <p className="text-sm font-medium text-zinc-500">Chat streak</p>
                    <p className="text-3xl font-bold tabular-nums text-zinc-900 dark:text-white">
                        {current} <span className="text-base font-medium text-zinc-500">{current === 1 ? "day" : "days"}</span>
                    </p>
                </div>
            </div>

            <div className="relative mt-5">
                <div className="mb-1.5 flex justify-between text-xs text-zinc-500">
                    <span>Next goal: {goal} days</span>
                    <span>Best: {best}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div className="h-full rounded-full bg-linear-to-r from-amber-400 to-orange-500 transition-all duration-700" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-3 text-sm text-zinc-500">
                    {streak?.activeToday
                        ? "You're on fire today 🔥 Keep it going!"
                        : current
                            ? "Send a message today to keep your streak alive."
                            : "Send a message to start a streak."}
                </p>
            </div>
        </div>
    );
};

/* ------------------------------------------------------------------ */
/* Emojis                                                              */
/* ------------------------------------------------------------------ */

export const EmojiCard = ({ emojis = [] }) => {

    const max = Math.max(1, ...emojis.map((e) => e.count));

    return (
        <Card title="Your favourite emojis" subtitle="From the messages you sent">
            {emojis.length === 0 ? (
                <p className="py-6 text-center text-sm text-zinc-500">No emojis yet — try the 😊 button in a chat.</p>
            ) : (
                <div className="grid grid-cols-4 gap-2">
                    {emojis.map((e, i) => (
                        <div
                            key={e.emoji}
                            className="flex flex-col items-center rounded-2xl bg-zinc-50 py-3 transition hover:-translate-y-0.5 hover:bg-zinc-100 dark:bg-zinc-800/60 dark:hover:bg-zinc-800"
                            title={`${e.count} times`}
                        >
                            <span className="leading-none" style={{ fontSize: `${i === 0 ? 34 : 22 + (e.count / max) * 8}px` }}>{e.emoji}</span>
                            <span className="mt-1.5 text-xs font-semibold tabular-nums text-zinc-500">×{e.count}</span>
                        </div>
                    ))}
                </div>
            )}
        </Card>
    );
};

/* ------------------------------------------------------------------ */
/* Insights                                                            */
/* ------------------------------------------------------------------ */

const DAY_NAMES = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"];

const hourText = (h) => {
    const d = new Date();
    d.setHours(h, 0, 0, 0);
    return d.toLocaleTimeString([], { hour: "numeric" });
};

export const buildInsights = (data) => {

    const out = [];
    const { insights, calls, overview, topContacts } = data;

    if (insights?.peakTime) {
        out.push({
            icon: "⏰",
            text: <>You're most active on <b>{DAY_NAMES[insights.peakTime.day]}</b> around <b>{hourText(insights.peakTime.hour)}</b>.</>,
        });
    }

    if (insights?.busiestDay) {
        out.push({
            icon: "📈",
            text: <>Your busiest day was <b>{new Date(`${insights.busiestDay.date}T00:00:00`).toLocaleDateString([], { weekday: "long", day: "numeric", month: "short" })}</b> with <b>{insights.busiestDay.total}</b> messages.</>,
        });
    }

    if (topContacts?.[0]) {
        out.push({
            icon: "💬",
            text: <>You chat most with <b>{topContacts[0].name}</b> — {topContacts[0].messages} messages this period.</>,
        });
    }

    if (calls?.longest) {
        out.push({
            icon: "📞",
            text: <>Longest call: <b>{formatCallDuration(calls.longest)}</b>. Average call: <b>{formatCallDuration(calls.averageDuration)}</b>.</>,
        });
    }

    if (insights?.replyRatio !== null && insights?.replyRatio !== undefined) {
        const r = insights.replyRatio;
        out.push({
            icon: r >= 1 ? "🗣️" : "👂",
            text: r >= 1
                ? <>You send <b>{r}×</b> as many messages as you receive — a great conversation starter!</>
                : <>You're a great listener: you receive more messages than you send.</>,
        });
    }

    if (overview?.unread) {
        out.push({ icon: "📬", text: <>You have <b>{overview.unread}</b> unread {overview.unread === 1 ? "message" : "messages"} waiting.</> });
    }

    if (!out.length) {
        out.push({ icon: "✨", text: <>Start chatting and calling — insights about your activity will appear here.</> });
    }

    return out.slice(0, 5);
};

export const InsightsCard = ({ data }) => (
    <Card title="Insights" subtitle="Patterns from your activity">
        <ul className="space-y-3">
            {buildInsights(data).map((item, i) => (
                <li key={i} className="flex gap-3 rounded-2xl bg-zinc-50 p-3 text-sm text-zinc-600 dark:bg-zinc-800/60 dark:text-zinc-300 [&_b]:font-semibold [&_b]:text-zinc-900 dark:[&_b]:text-white">
                    <span className="text-lg leading-5">{item.icon}</span>
                    <span>{item.text}</span>
                </li>
            ))}
        </ul>
    </Card>
);

