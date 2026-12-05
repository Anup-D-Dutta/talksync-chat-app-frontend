import { useCallback, useEffect, useRef, useState } from "react";
import {
    Activity,
    Ban,
    MessageCircle,
    Phone,
    RefreshCw,
    ScrollText,
    ShieldCheck,
    ShieldOff,
    UserCheck,
    UserPlus,
    Users,
    Wifi,
} from "lucide-react";
import toast from "react-hot-toast";

import Avatar from "../common/Avatar";
import { ActivityChart, Donut, Heatmap } from "./charts";
import { Card, StatCard } from "./widgets";
import UsersPanel, { StatusBadge } from "./UsersPanel";
import { getAdminStats, getAuditLog } from "../../api/admin.api";
import { getErrorMessage } from "../../api/axios";
import socket from "../../socket/socket";
import { SOCKET_EVENTS } from "../../socket/events";
import useAuth from "../../hooks/useAuth";
import { formatCallDuration, formatListTime } from "../../utils/format";

const RANGES = [
    { value: 7, label: "7 days" },
    { value: 30, label: "30 days" },
    { value: 90, label: "90 days" },
];

const SECTIONS = [
    { id: "overview", label: "Overview", icon: Activity },
    { id: "users", label: "Users", icon: Users },
    { id: "audit", label: "Audit log", icon: ScrollText },
];

const compact = (n = 0) =>
    n >= 10000 ? `${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}k` : n.toLocaleString();

const talkTimeLabel = (seconds = 0) => {
    if (!seconds) return "0m";
    const h = Math.floor(seconds / 3600);
    const m = Math.round((seconds % 3600) / 60);
    if (h) return `${h}h ${m}m`;
    return m ? `${m}m` : `${Math.round(seconds)}s`;
};

const MESSAGE_SERIES = [{ key: "messages", label: "Messages", color: "var(--series-1)" }];

const USER_SERIES = [
    { key: "active", label: "Active users", color: "var(--series-1)" },
    { key: "signups", label: "New sign-ups", color: "var(--series-2)" },
];

const ACTION_TEXT = {
    BAN_USER: { label: "banned", icon: Ban, tone: "text-rose-600 bg-rose-50 dark:bg-rose-500/10 dark:text-rose-400" },
    UNBAN_USER: { label: "unbanned", icon: UserCheck, tone: "text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400" },
    MAKE_ADMIN: { label: "made admin", icon: ShieldCheck, tone: "text-indigo-600 bg-indigo-50 dark:bg-indigo-500/10 dark:text-indigo-400" },
    REMOVE_ADMIN: { label: "removed admin from", icon: ShieldOff, tone: "text-amber-600 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-400" },
};

/* ------------------------------------------------------------------ */

const Skeleton = () => (
    <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <div key={i} className="h-40 animate-pulse rounded-3xl bg-zinc-200/70 dark:bg-zinc-800/60" />)}
        </div>
        <div className="grid gap-4 xl:grid-cols-3">
            <div className="h-80 animate-pulse rounded-3xl bg-zinc-200/70 xl:col-span-2 dark:bg-zinc-800/60" />
            <div className="h-80 animate-pulse rounded-3xl bg-zinc-200/70 dark:bg-zinc-800/60" />
        </div>
    </div>
);

const AuditLogPanel = () => {

    const [entries, setEntries] = useState(null);

    useEffect(() => {
        getAuditLog()
            .then((res) => setEntries(res.data.data))
            .catch((err) => { toast.error(getErrorMessage(err)); setEntries([]); });
    }, []);

    return (
        <Card title="Audit log" subtitle="Every ban, unban and role change, newest first">
            {!entries ? (
                <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />)}</div>
            ) : entries.length === 0 ? (
                <p className="py-12 text-center text-sm text-zinc-500">No admin actions yet.</p>
            ) : (
                <ol className="relative space-y-4 border-l border-zinc-200 pl-6 dark:border-zinc-800">
                    {entries.map((e) => {
                        const meta = ACTION_TEXT[e.action];
                        return (
                            <li key={e._id} className="relative">
                                <span className={`absolute -left-[37px] top-0.5 flex h-7 w-7 items-center justify-center rounded-full ring-4 ring-white dark:ring-zinc-900 ${meta.tone}`}>
                                    <meta.icon size={14} />
                                </span>
                                <p className="text-sm text-zinc-700 dark:text-zinc-300">
                                    <b className="text-zinc-900 dark:text-white">{e.admin?.name || "Deleted admin"}</b> {meta.label}{" "}
                                    <b className="text-zinc-900 dark:text-white">{e.target?.name || "deleted user"}</b>
                                    {e.target?.username && <span className="text-zinc-500"> @{e.target.username}</span>}
                                </p>
                                {e.note && <p className="mt-0.5 text-sm italic text-zinc-500">“{e.note}”</p>}
                                <p className="mt-0.5 text-xs text-zinc-400">{new Date(e.createdAt).toLocaleString()}</p>
                            </li>
                        );
                    })}
                </ol>
            )}
        </Card>
    );
};

/* ------------------------------------------------------------------ */

const AdminDashboard = () => {

    const { user } = useAuth();

    const [section, setSection] = useState("overview");
    const [userFilter, setUserFilter] = useState("all");
    const [range, setRange] = useState(7);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [forbidden, setForbidden] = useState(false);

    const rangeRef = useRef(range);
    rangeRef.current = range;
    const timer = useRef(null);

    const load = useCallback(async (r, { silent = false } = {}) => {
        if (silent) setRefreshing(true);
        try {
            const res = await getAdminStats(r);
            if (r === rangeRef.current) setData(res.data.data);
        } catch (err) {
            if (err.response?.status === 403) setForbidden(true);
            else if (!silent) toast.error(getErrorMessage(err, "Couldn't load admin stats."));
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        load(range, { silent: !!data });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [range, load]);

    // Live updates (debounced) + every minute
    useEffect(() => {
        const schedule = () => {
            clearTimeout(timer.current);
            timer.current = setTimeout(() => load(rangeRef.current, { silent: true }), 3000);
        };
        socket.on(SOCKET_EVENTS.ONLINE_USERS, schedule);
        socket.on(SOCKET_EVENTS.RECEIVE_MESSAGE, schedule);
        const interval = setInterval(() => load(rangeRef.current, { silent: true }), 60 * 1000);
        return () => {
            socket.off(SOCKET_EVENTS.ONLINE_USERS, schedule);
            socket.off(SOCKET_EVENTS.RECEIVE_MESSAGE, schedule);
            clearTimeout(timer.current);
            clearInterval(interval);
        };
    }, [load]);

    const openUsers = (filter) => {
        setUserFilter(filter);
        setSection("users");
    };

    if (forbidden) {
        return (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-zinc-50 p-8 text-center dark:bg-zinc-950">
                <ShieldOff size={40} className="text-zinc-300 dark:text-zinc-600" />
                <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Admins only</h2>
                <p className="max-w-sm text-zinc-500">You don't have access to the admin dashboard. Refresh the page if your role was just changed.</p>
            </div>
        );
    }

    const o = data?.overview;
    const calls = data?.calls;

    const callSegments = calls ? [
        { label: "Answered", value: calls.completed, color: "var(--series-1)" },
        { label: "Missed", value: calls.missed, color: "var(--series-2)" },
        { label: "Declined", value: calls.rejected, color: "var(--series-3)" },
        { label: "Cancelled", value: calls.cancelled, color: "var(--series-4)" },
    ] : [];

    return (
        <div className="dash h-full min-w-0 flex-1 overflow-y-auto bg-zinc-50 dark:bg-zinc-950">
            <div className="mx-auto max-w-[1400px] space-y-6 p-4 pb-10 sm:p-6 lg:p-8">

                {/* ============ HEADER ============ */}
                <section className="dash-hero dash-enter relative overflow-hidden rounded-[28px] p-6 text-white shadow-xl shadow-indigo-600/20 sm:p-8">
                    <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full border border-white/10" />
                    <div className="pointer-events-none absolute -right-2 -top-6 h-40 w-40 rounded-full border border-white/10" />

                    <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-center gap-4">
                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
                                <ShieldCheck size={32} />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-indigo-100">Signed in as {user?.name} · Admin</p>
                                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Admin dashboard</h1>
                                <p className="mt-1 text-sm text-indigo-100">
                                    {o ? <><b className="text-white">{o.onlineNow}</b> online now · <b className="text-white">{compact(o.totalUsers)}</b> users in total</> : "Loading platform stats…"}
                                </p>
                            </div>
                        </div>

                        <nav className="flex gap-1 rounded-2xl bg-white/10 p-1 ring-1 ring-white/20 backdrop-blur">
                            {SECTIONS.map((s) => (
                                <button
                                    key={s.id}
                                    onClick={() => { setSection(s.id); if (s.id === "users") setUserFilter("all"); }}
                                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${section === s.id ? "bg-white text-indigo-700 shadow" : "text-white/85 hover:bg-white/10 hover:text-white"}`}
                                >
                                    <s.icon size={16} /> {s.label}
                                </button>
                            ))}
                        </nav>
                    </div>

                    {o && (
                        <div className="relative mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {[
                                { label: "Total chats", value: compact(o.chats), click: null },
                                { label: "Friendships", value: compact(o.friendships), click: null },
                                { label: "Admins", value: o.admins, click: () => openUsers("admins") },
                                { label: "Banned users", value: o.banned, click: () => openUsers("banned") },
                            ].map((s) => (
                                <button
                                    key={s.label}
                                    type="button"
                                    disabled={!s.click}
                                    onClick={s.click || undefined}
                                    className="rounded-2xl bg-white/10 px-4 py-3 text-left ring-1 ring-white/15 backdrop-blur transition enabled:hover:bg-white/20"
                                >
                                    <p className="text-xl font-bold tabular-nums sm:text-2xl">{s.value}</p>
                                    <p className="text-xs text-indigo-100">{s.label}</p>
                                </button>
                            ))}
                        </div>
                    )}
                </section>

                {section === "users" && <UsersPanel initialFilter={userFilter} onChanged={() => load(range, { silent: true })} />}

                {section === "audit" && <AuditLogPanel />}

                {section === "overview" && (loading && !data ? <Skeleton /> : data && (
                    <>
                        {/* Filter row */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Platform activity</h2>
                                <p className="text-sm text-zinc-500">Compared with the previous {range} days</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <div role="tablist" className="flex rounded-2xl bg-white p-1 shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
                                    {RANGES.map((r) => (
                                        <button
                                            key={r.value}
                                            role="tab"
                                            aria-selected={range === r.value}
                                            onClick={() => setRange(r.value)}
                                            className={`rounded-xl px-3.5 py-1.5 text-sm font-semibold transition ${range === r.value ? "bg-indigo-600 text-white shadow" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"}`}
                                        >
                                            {r.label}
                                        </button>
                                    ))}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => load(range, { silent: true })}
                                    title="Refresh"
                                    className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-zinc-500 shadow-sm ring-1 ring-zinc-200 transition hover:text-indigo-600 dark:bg-zinc-900 dark:ring-zinc-800"
                                >
                                    <RefreshCw size={17} className={refreshing ? "animate-spin" : ""} />
                                </button>
                            </div>
                        </div>

                        {/* KPI cards */}
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            <StatCard
                                icon={UserPlus}
                                label="New users"
                                value={compact(o.newUsers)}
                                trend={o.trends.newUsers}
                                spark={data.series.map((d) => d.signups)}
                                sparkColor="var(--series-2)"
                                tint="bg-linear-to-br from-violet-500 to-fuchsia-600"
                                sub={`${compact(o.totalUsers)} total users`}
                            />
                            <StatCard
                                icon={Wifi}
                                label="Active users"
                                value={compact(o.activeUsers)}
                                trend={o.trends.activeUsers}
                                spark={data.series.map((d) => d.active)}
                                sparkColor="var(--series-1)"
                                tint="bg-linear-to-br from-sky-500 to-blue-600"
                                sub={<span className="flex items-center gap-1.5"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />{o.onlineNow} online right now</span>}
                                delay={60}
                            />
                            <StatCard
                                icon={MessageCircle}
                                label="Messages"
                                value={compact(o.messages)}
                                trend={o.trends.messages}
                                spark={data.series.map((d) => d.messages)}
                                sparkColor="var(--series-1)"
                                tint="bg-linear-to-br from-orange-400 to-rose-500"
                                sub={`${o.messagesPerActiveUser} per active user`}
                                delay={120}
                            />
                            <StatCard
                                icon={Phone}
                                label="Calls"
                                value={compact(o.calls)}
                                trend={o.trends.calls}
                                spark={data.series.map((d) => d.calls)}
                                sparkColor="var(--series-3)"
                                tint="bg-linear-to-br from-emerald-400 to-teal-600"
                                sub={`${talkTimeLabel(o.talkTime)} talk time`}
                                delay={180}
                            />
                        </div>

                        {/* Users chart + calls */}
                        <div className="grid gap-4 xl:grid-cols-3">
                            <Card className="xl:col-span-2" title="Users over time" subtitle="Active users and new sign-ups per day">
                                <ActivityChart data={data.series} series={USER_SERIES} extra={null} ariaLabel="Active users and sign-ups per day" emptyText="No user activity in this period yet" />
                            </Card>

                            <Card title="Calls" subtitle={`${calls.total} calls in the last ${range} days`}>
                                <div className="flex flex-col items-center gap-6 sm:flex-row xl:flex-col 2xl:flex-row">
                                    <Donut
                                        segments={callSegments}
                                        center={
                                            <>
                                                <span className="text-2xl font-bold tabular-nums text-zinc-900 dark:text-white">{talkTimeLabel(calls.talkTime)}</span>
                                                <span className="text-xs text-zinc-500">talk time</span>
                                            </>
                                        }
                                    />
                                    <ul className="w-full flex-1 space-y-2">
                                        {callSegments.map((s) => (
                                            <li key={s.label} className="flex items-center justify-between gap-3 text-sm">
                                                <span className="flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
                                                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                                                    {s.label}
                                                </span>
                                                <span className="font-semibold tabular-nums text-zinc-900 dark:text-white">{s.value}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <div className="mt-6 grid grid-cols-2 gap-2 text-sm">
                                    <div className="rounded-2xl bg-zinc-50 px-3 py-2.5 dark:bg-zinc-800/60"><p className="font-semibold tabular-nums text-zinc-900 dark:text-white">{calls.video}</p><p className="text-xs text-zinc-500">Video calls</p></div>
                                    <div className="rounded-2xl bg-zinc-50 px-3 py-2.5 dark:bg-zinc-800/60"><p className="font-semibold tabular-nums text-zinc-900 dark:text-white">{calls.audio}</p><p className="text-xs text-zinc-500">Voice calls</p></div>
                                </div>
                                {calls.longest > 0 && <p className="mt-4 text-xs text-zinc-500">Longest call: {formatCallDuration(calls.longest)}</p>}
                            </Card>
                        </div>

                        {/* Messages chart (separate chart: different scale) */}
                        <Card title="Messages per day" subtitle="All messages sent on TalkSync">
                            <ActivityChart data={data.series} series={MESSAGE_SERIES} extra={{ key: "calls", label: "Calls" }} ariaLabel="Messages per day" />
                        </Card>

                        {/* Heatmap + top users */}
                        <div className="grid gap-4 xl:grid-cols-3">
                            <Card className="xl:col-span-2" title="Peak hours" subtitle="When people send messages (your time zone)">
                                <Heatmap grid={data.heatmap} />
                            </Card>

                            <Card title="Most active users" subtitle={`By messages sent in the last ${range} days`}>
                                {data.topUsers.length === 0 ? (
                                    <p className="py-10 text-center text-sm text-zinc-500">No messages yet.</p>
                                ) : (
                                    <ol className="space-y-3">
                                        {data.topUsers.map((u, i) => {
                                            const max = data.topUsers[0].messages || 1;
                                            return (
                                                <li key={u._id} className="flex items-center gap-3">
                                                    <span className="w-4 text-center text-sm font-bold text-zinc-300 dark:text-zinc-600">{i + 1}</span>
                                                    <Avatar src={u.avatar?.url} name={u.name} size={38} online={u.online} />
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex justify-between gap-2">
                                                            <p className="truncate text-sm font-medium text-zinc-900 dark:text-white">{u.name}</p>
                                                            <p className="shrink-0 text-xs tabular-nums text-zinc-500">{u.messages.toLocaleString()}</p>
                                                        </div>
                                                        <div className="mt-1.5 h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800">
                                                            <div className="h-full rounded-full" style={{ width: `${(u.messages / max) * 100}%`, background: "var(--series-1)" }} />
                                                        </div>
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ol>
                                )}
                            </Card>
                        </div>

                        {/* Recent sign-ups */}
                        <Card
                            title="Newest members"
                            subtitle="Latest people to join"
                            action={<button onClick={() => openUsers("new")} className="text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">View all</button>}
                        >
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {data.recentSignups.map((u) => (
                                    <div key={u._id} className="flex items-center gap-3 rounded-2xl bg-zinc-50 p-3 dark:bg-zinc-800/60">
                                        <Avatar src={u.avatar?.url} name={u.name} size={42} online={u.online} />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-medium text-zinc-900 dark:text-white">{u.name}</p>
                                            <p className="truncate text-xs text-zinc-500">@{u.username} · joined {formatListTime(u.createdAt)}</p>
                                        </div>
                                        <StatusBadge user={u} />
                                    </div>
                                ))}
                            </div>
                        </Card>

                        <p className="text-center text-xs text-zinc-400">
                            Updated {new Date(data.generatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · refreshes automatically
                        </p>
                    </>
                ))}

            </div>
        </div>
    );
};

export default AdminDashboard;
