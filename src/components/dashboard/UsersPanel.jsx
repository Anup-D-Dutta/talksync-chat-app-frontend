import { useCallback, useEffect, useRef, useState } from "react";
import {
    Ban,
    ChevronLeft,
    ChevronRight,
    EllipsisVertical,
    Eye,
    LoaderCircle,
    ShieldCheck,
    ShieldOff,
    UserCheck,
    X,
} from "lucide-react";
import toast from "react-hot-toast";

import Avatar from "../common/Avatar";
import SearchInput from "../common/SearchInput";
import { Sparkline } from "./charts";
import { getAdminUser, getAdminUsers, setUserBan, setUserRole } from "../../api/admin.api";
import { getErrorMessage } from "../../api/axios";
import useAuth from "../../hooks/useAuth";
import { formatCallDuration, formatListTime } from "../../utils/format";

const FILTERS = [
    { id: "all", label: "All" },
    { id: "online", label: "Online" },
    { id: "new", label: "New (7d)" },
    { id: "admins", label: "Admins" },
    { id: "banned", label: "Banned" },
];

const SORTS = [
    { id: "newest", label: "Newest" },
    { id: "active", label: "Last active" },
    { id: "name", label: "Name A–Z" },
    { id: "oldest", label: "Oldest" },
];

const joinedDate = (d) =>
    d ? new Date(d).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }) : "—";

export const StatusBadge = ({ user }) => {
    if (user.isBanned) {
        return <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-400"><Ban size={11} /> Banned</span>;
    }
    if (user.online) {
        return <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Online</span>;
    }
    return <span className="text-xs text-zinc-500">{user.lastActiveAt ? `Seen ${formatListTime(user.lastActiveAt)}` : "Not seen yet"}</span>;
};

export const RoleBadge = ({ role }) =>
    role === "ADMIN" ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
            <ShieldCheck size={11} /> Admin
        </span>
    ) : (
        <span className="text-xs text-zinc-500">User</span>
    );

/* ------------------------------------------------------------------ */
/* Confirm dialog with optional note (goes into the audit log)         */
/* ------------------------------------------------------------------ */

const ConfirmDialog = ({ action, onCancel, onConfirm, busy }) => {

    const [note, setNote] = useState("");

    if (!action) return null;

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-zinc-950/50 backdrop-blur-sm animate-fade-in" onClick={onCancel} />
            <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl animate-pop-in dark:bg-zinc-900">
                <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${action.danger ? "bg-rose-50 text-rose-600 dark:bg-rose-500/10" : "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400"}`}>
                    <action.icon size={22} />
                </div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white">{action.title}</h3>
                <p className="mt-1 text-sm text-zinc-500">{action.description}</p>

                <label className="mt-5 block">
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Reason (optional, saved in the audit log)</span>
                    <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        maxLength={300}
                        rows={2}
                        className="mt-1.5 w-full resize-none rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                    />
                </label>

                <div className="mt-5 flex gap-2">
                    <button onClick={onCancel} className="flex-1 rounded-xl bg-zinc-100 py-2.5 font-semibold text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700">
                        Cancel
                    </button>
                    <button
                        onClick={() => onConfirm(note)}
                        disabled={busy}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 font-semibold text-white disabled:opacity-60 ${action.danger ? "bg-rose-600 hover:bg-rose-500" : "bg-indigo-600 hover:bg-indigo-500"}`}
                    >
                        {busy && <LoaderCircle size={16} className="animate-spin" />}
                        {action.confirm}
                    </button>
                </div>
            </div>
        </div>
    );
};

/* ------------------------------------------------------------------ */
/* Row action menu                                                     */
/* ------------------------------------------------------------------ */

const ActionMenu = ({ user, isSelf, onView, onAction }) => {

    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        if (!open) return;
        const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
        document.addEventListener("mousedown", close);
        return () => document.removeEventListener("mousedown", close);
    }, [open]);

    const item = (Icon, label, fn, danger) => (
        <button
            type="button"
            onClick={() => { setOpen(false); fn(); }}
            className={`flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm ${danger ? "text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10" : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"}`}
        >
            <Icon size={15} /> {label}
        </button>
    );

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white"
                aria-label="Actions"
            >
                <EllipsisVertical size={17} />
            </button>
            {open && (
                <div className="absolute right-0 top-9 z-30 w-48 overflow-hidden rounded-xl border border-zinc-200 bg-white py-1 shadow-xl animate-pop-in dark:border-zinc-700 dark:bg-zinc-900">
                    {item(Eye, "View details", onView)}
                    {!isSelf && (
                        <>
                            {user.role === "ADMIN"
                                ? item(ShieldOff, "Remove admin", () => onAction("demote", user))
                                : !user.isBanned && item(ShieldCheck, "Make admin", () => onAction("promote", user))}
                            {user.isBanned
                                ? item(UserCheck, "Unban user", () => onAction("unban", user))
                                : user.role !== "ADMIN" && item(Ban, "Ban user", () => onAction("ban", user), true)}
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

/* ------------------------------------------------------------------ */
/* User detail drawer                                                  */
/* ------------------------------------------------------------------ */

const UserDrawer = ({ userId, onClose, onAction, isSelf }) => {

    const [user, setUser] = useState(null);

    useEffect(() => {
        let cancelled = false;
        setUser(null);
        getAdminUser(userId)
            .then((res) => !cancelled && setUser(res.data.data))
            .catch((err) => { toast.error(getErrorMessage(err)); onClose(); });
        return () => { cancelled = true; };
    }, [userId, onClose]);

    const stat = (label, value) => (
        <div className="rounded-2xl bg-zinc-50 p-3 dark:bg-zinc-800/60">
            <p className="text-lg font-bold tabular-nums text-zinc-900 dark:text-white">{value}</p>
            <p className="text-xs text-zinc-500">{label}</p>
        </div>
    );

    return (
        <div className="fixed inset-0 z-[65] flex justify-end">
            <div className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm animate-fade-in" onClick={onClose} />
            <aside className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl animate-slide-in dark:bg-zinc-900">

                <div className="flex h-16 shrink-0 items-center justify-between border-b border-zinc-200 px-5 dark:border-zinc-800">
                    <h2 className="font-semibold text-zinc-900 dark:text-white">User details</h2>
                    <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Close"><X size={19} /></button>
                </div>

                {!user ? (
                    <div className="flex flex-1 items-center justify-center"><LoaderCircle className="animate-spin text-zinc-400" /></div>
                ) : (
                    <div className="flex-1 overflow-y-auto p-6">

                        <div className="flex flex-col items-center text-center">
                            <Avatar src={user.avatar?.url} name={user.name} size={88} online={user.online} />
                            <h3 className="mt-3 text-xl font-bold text-zinc-900 dark:text-white">{user.name}</h3>
                            <p className="text-sm text-zinc-500">@{user.username} · {user.email}</p>
                            <div className="mt-2 flex items-center gap-2">
                                <RoleBadge role={user.role} />
                                <StatusBadge user={user} />
                            </div>
                            {user.bio && <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">“{user.bio}”</p>}
                        </div>

                        <div className="mt-6 grid grid-cols-3 gap-2">
                            {stat("Messages", user.stats.messagesSent.toLocaleString())}
                            {stat("Calls made", user.stats.callsMade)}
                            {stat("Friends", user.friendsCount)}
                            {stat("Chats", user.stats.chats)}
                            {stat("Groups", user.stats.groups)}
                            {stat("Talk time", formatCallDuration(user.stats.talkTime))}
                        </div>

                        <div className="mt-5 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-semibold text-zinc-900 dark:text-white">Messages, last 14 days</p>
                                <p className="text-xs text-zinc-500">{user.activity.reduce((a, b) => a + b, 0)} total</p>
                            </div>
                            <div className="mt-2 flex justify-end [&_svg]:h-14 [&_svg]:w-full">
                                <Sparkline values={user.activity} />
                            </div>
                        </div>

                        <dl className="mt-5 space-y-2 text-sm">
                            {[
                                ["Joined", joinedDate(user.createdAt)],
                                ["Last active", user.online ? "Online now" : user.lastActiveAt ? formatListTime(user.lastActiveAt) : "—"],
                                ["Last message", user.stats.lastMessageAt ? formatListTime(user.stats.lastMessageAt) : "—"],
                                ["Pending requests", `${user.stats.requestsSent} sent · ${user.stats.requestsReceived} received`],
                                ...(user.isBanned ? [["Banned on", joinedDate(user.bannedAt)]] : []),
                            ].map(([k, v]) => (
                                <div key={k} className="flex justify-between gap-4">
                                    <dt className="text-zinc-500">{k}</dt>
                                    <dd className="text-right font-medium text-zinc-800 dark:text-zinc-200">{v}</dd>
                                </div>
                            ))}
                        </dl>

                        {user.history?.length > 0 && (
                            <div className="mt-6">
                                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Admin history</p>
                                <ul className="space-y-2">
                                    {user.history.map((h) => (
                                        <li key={h._id} className="rounded-xl bg-zinc-50 px-3 py-2 text-xs text-zinc-600 dark:bg-zinc-800/60 dark:text-zinc-300">
                                            <b className="text-zinc-900 dark:text-white">{h.action.replace(/_/g, " ").toLowerCase()}</b> by {h.admin?.name || "admin"} · {formatListTime(h.createdAt)}
                                            {h.note && <p className="mt-0.5 italic text-zinc-500">“{h.note}”</p>}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}

                {user && !isSelf && (
                    <div className="flex gap-2 border-t border-zinc-200 p-4 dark:border-zinc-800">
                        {user.role === "ADMIN" ? (
                            <button onClick={() => onAction("demote", user)} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-zinc-100 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200">
                                <ShieldOff size={16} /> Remove admin
                            </button>
                        ) : !user.isBanned && (
                            <button onClick={() => onAction("promote", user)} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-50 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-300">
                                <ShieldCheck size={16} /> Make admin
                            </button>
                        )}
                        {user.isBanned ? (
                            <button onClick={() => onAction("unban", user)} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500">
                                <UserCheck size={16} /> Unban
                            </button>
                        ) : user.role !== "ADMIN" && (
                            <button onClick={() => onAction("ban", user)} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white hover:bg-rose-500">
                                <Ban size={16} /> Ban user
                            </button>
                        )}
                    </div>
                )}

            </aside>
        </div>
    );
};

/* ------------------------------------------------------------------ */
/* Users panel                                                         */
/* ------------------------------------------------------------------ */

const ACTIONS = {
    ban: (u) => ({ icon: Ban, danger: true, title: `Ban ${u.name}?`, description: "They'll be logged out immediately, any call will end, and they won't be able to log in until unbanned.", confirm: "Ban user" }),
    unban: (u) => ({ icon: UserCheck, title: `Unban ${u.name}?`, description: "They'll be able to log in and use TalkSync again.", confirm: "Unban" }),
    promote: (u) => ({ icon: ShieldCheck, title: `Make ${u.name} an admin?`, description: "Admins can see platform stats, ban users and manage other admins.", confirm: "Make admin" }),
    demote: (u) => ({ icon: ShieldOff, danger: true, title: `Remove admin from ${u.name}?`, description: "They'll lose access to the admin dashboard right away.", confirm: "Remove admin" }),
};

const UsersPanel = ({ initialFilter = "all", onChanged }) => {

    const { user: me } = useAuth();

    const [search, setSearch] = useState("");
    const [status, setStatus] = useState(initialFilter);
    const [sort, setSort] = useState("newest");
    const [page, setPage] = useState(1);
    const [data, setData] = useState({ users: [], total: 0, pages: 1 });
    const [loading, setLoading] = useState(true);
    const [viewing, setViewing] = useState(null);
    const [pending, setPending] = useState(null); // { type, user }
    const [busy, setBusy] = useState(false);

    const seq = useRef(0);

    const load = useCallback(async () => {
        const n = ++seq.current;
        setLoading(true);
        try {
            const res = await getAdminUsers({ search, status, sort, page, limit: 15 });
            if (n === seq.current) setData(res.data.data);
        } catch (err) {
            if (n === seq.current) toast.error(getErrorMessage(err));
        } finally {
            if (n === seq.current) setLoading(false);
        }
    }, [search, status, sort, page]);

    useEffect(() => {
        const id = setTimeout(load, search ? 300 : 0);
        return () => clearTimeout(id);
    }, [load, search]);

    useEffect(() => { setPage(1); }, [search, status, sort]);
    useEffect(() => { setStatus(initialFilter); }, [initialFilter]);

    const closeDrawer = useCallback(() => setViewing(null), []);

    const runAction = async (note) => {
        const { type, user } = pending;
        setBusy(true);
        try {
            if (type === "ban" || type === "unban") await setUserBan(user._id, type === "ban", note);
            else await setUserRole(user._id, type === "promote" ? "ADMIN" : "USER", note);
            toast.success({
                ban: `${user.name} was banned`,
                unban: `${user.name} was unbanned`,
                promote: `${user.name} is now an admin`,
                demote: `${user.name} is no longer an admin`,
            }[type]);
            setPending(null);
            if (viewing) { const v = viewing; setViewing(null); setTimeout(() => setViewing(v), 0); }
            load();
            onChanged?.();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setBusy(false);
        }
    };

    const askAction = (type, user) => setPending({ type, user });

    return (
        <section className="dash-card dash-enter p-0! sm:p-0!">

            {/* Toolbar */}
            <div className="flex flex-col gap-3 border-b border-zinc-100 p-5 lg:flex-row lg:items-center lg:justify-between dark:border-zinc-800">
                <div>
                    <h2 className="font-semibold text-zinc-900 dark:text-white">Users</h2>
                    <p className="text-sm text-zinc-500">{data.total.toLocaleString()} {data.total === 1 ? "user" : "users"}</p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="sm:w-64"><SearchInput value={search} onChange={setSearch} placeholder="Name, username or email" /></div>
                    <select
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                        className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-700 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                        aria-label="Sort users"
                    >
                        {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                    </select>
                </div>
            </div>

            <div className="flex gap-2 overflow-x-auto px-5 pt-4">
                {FILTERS.map((f) => (
                    <button
                        key={f.id}
                        onClick={() => setStatus(f.id)}
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${status === f.id ? "bg-indigo-600 text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"}`}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            {/* Table */}
            <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm">
                    <thead>
                        <tr className="text-left text-xs uppercase tracking-wide text-zinc-500">
                            <th className="px-5 py-3 font-medium">User</th>
                            <th className="px-3 py-3 font-medium">Role</th>
                            <th className="px-3 py-3 font-medium">Status</th>
                            <th className="px-3 py-3 text-right font-medium">Messages</th>
                            <th className="px-3 py-3 text-right font-medium">Friends</th>
                            <th className="px-3 py-3 font-medium">Joined</th>
                            <th className="w-12 px-5 py-3" />
                        </tr>
                    </thead>
                    <tbody className={`divide-y divide-zinc-100 transition-opacity dark:divide-zinc-800 ${loading ? "opacity-50" : ""}`}>
                        {data.users.map((u) => (
                            <tr key={u._id} className="cursor-pointer transition hover:bg-zinc-50 dark:hover:bg-zinc-800/40" onClick={() => setViewing(u._id)}>
                                <td className="px-5 py-3">
                                    <div className="flex items-center gap-3">
                                        <Avatar src={u.avatar?.url} name={u.name} size={38} online={u.online} />
                                        <div className="min-w-0">
                                            <p className="truncate font-medium text-zinc-900 dark:text-white">
                                                {u.name} {u._id === me?._id && <span className="text-xs font-normal text-zinc-400">(you)</span>}
                                            </p>
                                            <p className="truncate text-xs text-zinc-500">@{u.username} · {u.email}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-3 py-3"><RoleBadge role={u.role} /></td>
                                <td className="px-3 py-3"><StatusBadge user={u} /></td>
                                <td className="px-3 py-3 text-right tabular-nums text-zinc-700 dark:text-zinc-300">{u.messagesSent.toLocaleString()}</td>
                                <td className="px-3 py-3 text-right tabular-nums text-zinc-700 dark:text-zinc-300">{u.friendsCount}</td>
                                <td className="px-3 py-3 text-zinc-500">{joinedDate(u.createdAt)}</td>
                                <td className="px-5 py-3" onClick={(e) => e.stopPropagation()}>
                                    <ActionMenu user={u} isSelf={u._id === me?._id} onView={() => setViewing(u._id)} onAction={askAction} />
                                </td>
                            </tr>
                        ))}
                        {!loading && data.users.length === 0 && (
                            <tr><td colSpan={7} className="px-5 py-14 text-center text-zinc-500">No users match these filters.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-zinc-100 px-5 py-3 text-sm text-zinc-500 dark:border-zinc-800">
                <span>Page {data.page || 1} of {data.pages}</span>
                <div className="flex gap-1">
                    <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-zinc-800" aria-label="Previous page"><ChevronLeft size={18} /></button>
                    <button disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-zinc-800" aria-label="Next page"><ChevronRight size={18} /></button>
                </div>
            </div>

            {viewing && (
                <UserDrawer
                    userId={viewing}
                    isSelf={viewing === me?._id}
                    onClose={closeDrawer}
                    onAction={askAction}
                />
            )}

            <ConfirmDialog
                key={pending ? `${pending.type}-${pending.user._id}` : "none"}
                action={pending && ACTIONS[pending.type](pending.user)}
                busy={busy}
                onCancel={() => setPending(null)}
                onConfirm={runAction}
            />
        </section>
    );
};

export default UsersPanel;
