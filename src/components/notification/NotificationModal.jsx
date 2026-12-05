import { useEffect, useState } from "react";
import { BellOff, Check, X } from "lucide-react";
import toast from "react-hot-toast";

import Avatar from "../common/Avatar";
import {
    acceptFriendRequest,
    getPendingRequests,
    rejectFriendRequest,
} from "../../api/request.api";
import { getErrorMessage } from "../../api/axios";
import { formatListTime } from "../../utils/format";

const NotificationModal = ({ open, onClose, refreshChats, refreshNotificationCount }) => {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(false);
    const [busyId, setBusyId] = useState(null);

    async function loadRequests() {
        setLoading(true);
        try {
            const res = await getPendingRequests();
            setRequests(res.data.data || []);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (open) loadRequests();
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    async function accept(request) {
        setBusyId(request._id);
        try {
            await acceptFriendRequest(request._id);
            setRequests((prev) => prev.filter((r) => r._id !== request._id));
            toast.success(`You and ${request.sender.name} are now friends`);
            refreshChats?.();
            refreshNotificationCount?.();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setBusyId(null);
        }
    }

    async function reject(request) {
        setBusyId(request._id);
        try {
            await rejectFriendRequest(request._id);
            setRequests((prev) => prev.filter((r) => r._id !== request._id));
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

            <div className="relative flex max-h-[80vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl animate-pop-in sm:max-w-md sm:rounded-3xl dark:bg-zinc-900">
                <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4 dark:border-zinc-800">
                    <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Friend requests</h2>
                    <button
                        onClick={onClose}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white"
                        aria-label="Close"
                    >
                        <X size={20} />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto p-3">
                    {loading && requests.length === 0 && (
                        <div className="space-y-2 p-2">
                            {[0, 1].map((i) => (
                                <div key={i} className="h-14 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800" />
                            ))}
                        </div>
                    )}

                    {!loading && requests.length === 0 && (
                        <div className="flex flex-col items-center py-14 text-center text-zinc-500">
                            <BellOff size={32} className="text-zinc-300 dark:text-zinc-600" />
                            <p className="mt-3 text-sm">You're all caught up.</p>
                        </div>
                    )}

                    {requests.map((request) => (
                        <div key={request._id} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/60">
                            <Avatar src={request.sender?.avatar?.url} name={request.sender?.name} size={44} />

                            <div className="min-w-0 flex-1">
                                <h3 className="truncate font-semibold text-zinc-900 dark:text-white">{request.sender?.name}</h3>
                                <p className="truncate text-sm text-zinc-500">
                                    @{request.sender?.username} · {formatListTime(request.createdAt)}
                                </p>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    disabled={busyId === request._id}
                                    onClick={() => accept(request)}
                                    title="Accept"
                                    className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-white transition hover:bg-emerald-500 disabled:opacity-50"
                                >
                                    <Check size={18} />
                                </button>
                                <button
                                    disabled={busyId === request._id}
                                    onClick={() => reject(request)}
                                    title="Decline"
                                    className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-zinc-600 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default NotificationModal;
