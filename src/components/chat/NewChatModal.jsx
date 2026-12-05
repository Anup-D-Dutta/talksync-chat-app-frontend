import { useEffect, useRef, useState } from "react";
import { Check, Clock, MessageCircle, UserPlus, Users, X } from "lucide-react";
import toast from "react-hot-toast";

import Avatar from "../common/Avatar";
import SearchInput from "../common/SearchInput";
import { searchUsers } from "../../api/user.api";
import { acceptFriendRequest, sendFriendRequest } from "../../api/request.api";
import { getErrorMessage } from "../../api/axios";

const NewChatModal = ({
    open,
    onClose,
    onOpenChat,
    refreshChats,
    refreshNotificationCount,
}) => {
    const [keyword, setKeyword] = useState("");
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [busyId, setBusyId] = useState(null);

    const requestSeq = useRef(0);

    const load = async (value) => {
        const seq = ++requestSeq.current;

        setLoading(true);

        try {
            const res = await searchUsers(value);
            if (seq === requestSeq.current) setUsers(res.data.data || []);
        } catch (err) {
            if (seq === requestSeq.current) toast.error(getErrorMessage(err));
        } finally {
            if (seq === requestSeq.current) setLoading(false);
        }
    };

    // Debounced search
    useEffect(() => {
        if (!open) return;

        const id = setTimeout(() => load(keyword), 250);

        return () => clearTimeout(id);
    }, [keyword, open]);

    useEffect(() => {
        if (!open) {
            setKeyword("");
            setUsers([]);
        }
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    const patchUser = (id, patch) =>
        setUsers((prev) => prev.map((u) => (u._id === id ? { ...u, ...patch } : u)));

    async function addFriend(user) {
        setBusyId(user._id);
        try {
            await sendFriendRequest(user._id);
            patchUser(user._id, { requestSent: true });
            toast.success(`Request sent to ${user.name}`);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setBusyId(null);
        }
    }

    async function accept(user) {
        setBusyId(user._id);
        try {
            await acceptFriendRequest(user.requestId);
            patchUser(user._id, { isFriend: true, requestReceived: false });
            toast.success(`You and ${user.name} are now friends`);
            refreshChats?.();
            refreshNotificationCount?.();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setBusyId(null);
        }
    }

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <div className="absolute inset-0 bg-zinc-950/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />

            <div className="relative flex max-h-[85vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl animate-pop-in sm:max-w-md sm:rounded-3xl dark:bg-zinc-900">
                <div className="flex items-center justify-between px-6 pb-2 pt-5">
                    <div>
                        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Find people</h2>
                        <p className="text-sm text-zinc-500">Add friends to chat and call them.</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white"
                        aria-label="Close"
                    >
                        <X size={20} />
                    </button>
                </div>
                <div className="px-6 py-3">
                    <SearchInput value={keyword} onChange={setKeyword} placeholder="Search by name or username" autoFocus />
                </div>
                <div className="min-h-64 flex-1 overflow-y-auto px-3 pb-4">
                    {loading && users.length === 0 && (
                        <div className="space-y-2 px-3 pt-2">
                            {[0, 1, 2].map((i) => (
                                <div key={i} className="h-14 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800" />
                            ))}
                        </div>
                    )}

                    {!loading && users.length === 0 && (
                        <div className="flex flex-col items-center pt-10 text-center text-zinc-500">
                            <Users size={32} className="text-zinc-300 dark:text-zinc-600" />
                            <p className="mt-3 text-sm">No users found.</p>
                        </div>
                    )}

                    {users.map((u) => (
                        <div key={u._id} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/60">
                            <Avatar src={u.avatar?.url} name={u.name} size={44} />

                            <div className="min-w-0 flex-1">
                                <h3 className="truncate font-semibold text-zinc-900 dark:text-white">{u.name}</h3>
                                <p className="truncate text-sm text-zinc-500">@{u.username}</p>
                            </div>
                            {u.isFriend ? (
                                <button
                                    onClick={() => {
                                        onOpenChat?.(u);
                                        onClose();
                                    }}
                                    className="flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                                >
                                    <MessageCircle size={16} /> Message
                                </button>
                            ) : u.requestSent ? (
                                <span className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-amber-600 dark:text-amber-400">
                                    <Clock size={16} /> Requested
                                </span>
                            ) : u.requestReceived ? (
                                <button
                                    disabled={busyId === u._id}
                                    onClick={() => accept(u)}
                                    className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                                >
                                    <Check size={16} /> Accept
                                </button>
                            ) : (
                                <button
                                    disabled={busyId === u._id}
                                    onClick={() => addFriend(u)}
                                    className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
                                >
                                    <UserPlus size={16} /> Add
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default NewChatModal;
