import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Phone,
    PhoneIncoming,
    PhoneMissed,
    PhoneOutgoing,
    Video,
} from "lucide-react";

import Avatar from "../common/Avatar";
import PanelHeader from "../common/PanelHeader";
import { getCallHistory } from "../../api/message.api";
import socket from "../../socket/socket";
import { SOCKET_EVENTS } from "../../socket/events";
import useAuth from "../../hooks/useAuth";
import useCall from "../../context/CallContext";
import {
    callStatusText,
    formatListTime,
    getOtherMember,
    idOf,
    isCallMessage,
} from "../../utils/format";

const FILTERS = [
    { id: "all", label: "All" },
    { id: "missed", label: "Missed" },
];

const CallHistory = ({ onlineUsers = [] }) => {
    const { user } = useAuth();
    const { startCall } = useCall();

    const [calls, setCalls] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState("all");

    const load = useCallback(async () => {
        try {
            const res = await getCallHistory();
            setCalls(res.data.data || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();

        const onMessage = (message) => {
            if (isCallMessage(message)) load();
        };

        socket.on(SOCKET_EVENTS.RECEIVE_MESSAGE, onMessage);

        return () => socket.off(SOCKET_EVENTS.RECEIVE_MESSAGE, onMessage);
    }, [load]);

    const items = useMemo(() => {
        return calls
            .filter((c) => c.chat && !c.chat.isGroupChat)
            .map((c) => {
                const outgoing = idOf(c.sender) === user._id;
                const status = c.call?.status;
                const missed = !outgoing && (status === "missed" || status === "cancelled");
                return {
                    ...c,
                    outgoing,
                    missed,
                    peer: getOtherMember(c.chat, user._id),
                };
            })
            .filter((c) => c.peer && (filter === "all" || c.missed));
    }, [calls, filter, user._id]);

    return (
        <div className="flex h-full flex-col">
            <PanelHeader title="Calls" />

            <div className="flex gap-2 px-4 pb-3">
                {FILTERS.map((f) => (
                    <button
                        key={f.id}
                        onClick={() => setFilter(f.id)}
                        className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${filter === f.id
                            ? "bg-indigo-600 text-white"
                            : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                            }`}
                    >
                        {f.label}
                    </button>
                ))}
            </div>
            <div className="flex-1 overflow-y-auto px-2 pb-4">
                {loading && (
                    <div className="space-y-2 p-2">
                        {[0, 1, 2, 3].map((i) => (
                            <div key={i} className="h-16 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800/60" />
                        ))}
                    </div>
                )}

                {!loading && items.length === 0 && (
                    <div className="flex flex-col items-center px-8 pt-16 text-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                            <Phone size={28} />
                        </div>
                        <h3 className="mt-4 font-semibold text-zinc-900 dark:text-white">
                            {filter === "missed" ? "No missed calls" : "No calls yet"}
                        </h3>
                        <p className="mt-1 text-sm text-zinc-500">
                            Start a voice or video call from any chat.
                        </p>
                    </div>
                )}

                {items.map((c) => {
                    const StatusIcon = c.missed
                        ? PhoneMissed
                        : c.outgoing ? PhoneOutgoing : PhoneIncoming;

                    const isVideo = c.type === "videoCall";

                    return (
                        <div
                            key={c._id}
                            className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
                        >
                            <Avatar
                                src={c.peer.avatar?.url}
                                name={c.peer.name}
                                size={46}
                                online={onlineUsers.includes(c.peer._id)}
                            />

                            <div className="min-w-0 flex-1">
                                <p className={`truncate font-medium ${c.missed ? "text-red-500" : "text-zinc-900 dark:text-white"}`}>
                                    {c.peer.name}
                                </p>
                                <p className="flex items-center gap-1.5 text-xs text-zinc-500">
                                    <StatusIcon size={13} className={c.missed ? "text-red-500" : c.outgoing ? "text-indigo-500" : "text-emerald-500"} />
                                    {isVideo ? "Video" : "Voice"} · {callStatusText(c, c.outgoing)} · {formatListTime(c.createdAt)}
                                </p>
                            </div>
                            <div className="flex gap-1">
                                <button
                                    title="Voice call"
                                    onClick={() => startCall({ peer: c.peer, chatId: c.chat._id, type: "audio" })}
                                    className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 transition hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-400"
                                >
                                    <Phone size={18} />
                                </button>
                                <button
                                    title="Video call"
                                    onClick={() => startCall({ peer: c.peer, chatId: c.chat._id, type: "video" })}
                                    className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 transition hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-400"
                                >
                                    <Video size={18} />
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default CallHistory;
