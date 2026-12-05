import { useCallback, useEffect, useRef, useState } from "react";
import { CircleDashed, ImagePlus, Plus, Type } from "lucide-react";
import toast from "react-hot-toast";

import PanelHeader, { IconButton } from "../common/PanelHeader";
import StatusRing from "./StatusRing";
import StatusViewer from "./StatusViewer";
import StatusComposer from "./StatusComposer";
import { getStatusFeed } from "../../api/status.api";
import { getErrorMessage } from "../../api/axios";
import socket from "../../socket/socket";
import { SOCKET_EVENTS } from "../../socket/events";
import useAuth from "../../hooks/useAuth";
import { timeAgo } from "./statusStyles";

const Row = ({ group, onOpen }) => {
    const last = group.statuses[group.statuses.length - 1];
    return (
        <button
            type="button"
            onClick={onOpen}
            className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
        >
            <StatusRing user={group.user} statuses={group.statuses} size={46} />
            <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-zinc-900 dark:text-white">{group.user.name}</p>
                <p className="text-sm text-zinc-500">
                    {timeAgo(last.createdAt)}
                    {group.statuses.length > 1 && ` · ${group.statuses.length} updates`}
                </p>
            </div>
            {group.unseen > 0 && <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" aria-label="New" />}
        </button>
    );
};

const StatusPanel = ({ onUnseenChange }) => {
    const { user } = useAuth();

    const [feed, setFeed] = useState({ mine: [], recent: [], viewed: [] });
    const [loading, setLoading] = useState(true);
    const [viewer, setViewer] = useState(null); // { groups, startGroup, own }
    const [composer, setComposer] = useState(null); // { mode, file }

    const fileRef = useRef(null);
    const reloadTimer = useRef(null);

    const load = useCallback(async () => {
        try {
            const res = await getStatusFeed();
            setFeed(res.data.data);
        } catch (err) {
            toast.error(getErrorMessage(err, "Couldn't load statuses."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();

        const schedule = () => {
            clearTimeout(reloadTimer.current);
            reloadTimer.current = setTimeout(load, 400);
        };

        const onViewed = ({ statusId, viewCount }) =>
            setFeed((f) => ({
                ...f,
                mine: f.mine.map((s) => (s._id === String(statusId) ? { ...s, viewCount } : s)),
            }));

        socket.on(SOCKET_EVENTS.STATUS_NEW, schedule);
        socket.on(SOCKET_EVENTS.STATUS_DELETED, schedule);
        socket.on(SOCKET_EVENTS.STATUS_VIEWED, onViewed);

        // Statuses expire after 24h: refresh now and then
        const interval = setInterval(load, 5 * 60 * 1000);

        return () => {
            socket.off(SOCKET_EVENTS.STATUS_NEW, schedule);
            socket.off(SOCKET_EVENTS.STATUS_DELETED, schedule);
            socket.off(SOCKET_EVENTS.STATUS_VIEWED, onViewed);
            clearTimeout(reloadTimer.current);
            clearInterval(interval);
        };
    }, [load]);

    useEffect(() => {
        onUnseenChange?.(feed.recent.length);
    }, [feed.recent.length, onUnseenChange]);

    // Seen locally right away (server is told by the viewer)
    const markSeen = useCallback((statusId) => {
        setFeed((f) => {
            const update = (groups) => groups.map((g) => {
                const statuses = g.statuses.map((s) => (s._id === statusId ? { ...s, viewed: true } : s));
                return { ...g, statuses, unseen: statuses.filter((s) => !s.viewed).length };
            });
            return { ...f, recent: update(f.recent), viewed: update(f.viewed) };
        });
    }, []);

    const closeViewer = () => {
        setViewer(null);
        load(); // re-sort recent → viewed
    };

    const others = [...feed.recent, ...feed.viewed];
    const myGroup = { user, statuses: feed.mine };

    return (
        <div className="flex h-full flex-col">
            <PanelHeader title="Status">
                <IconButton title="Text status" onClick={() => setComposer({ mode: "text" })}>
                    <Type size={19} />
                </IconButton>
                <IconButton title="Photo status" onClick={() => fileRef.current?.click()}>
                    <ImagePlus size={19} />
                </IconButton>
            </PanelHeader>
            <input
                ref={fileRef}
                type="file"
                hidden
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) setComposer({ mode: "image", file });
                }}
            />

            <div className="flex-1 overflow-y-auto px-2 pb-6">
                {/* My status */}
                <div className="flex items-center gap-3 rounded-2xl px-3 py-2">
                    <button
                        type="button"
                        onClick={() => feed.mine.length
                            ? setViewer({ groups: [myGroup], startGroup: 0, own: true })
                            : setComposer({ mode: "text" })}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                        <StatusRing user={user} statuses={feed.mine.map((s) => ({ ...s, viewed: false }))} size={50}>
                            {feed.mine.length === 0 && (
                                <span className="absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white ring-2 ring-white dark:ring-zinc-900">
                                    <Plus size={13} strokeWidth={3} />
                                </span>
                            )}
                        </StatusRing>
                        <div className="min-w-0">
                            <p className="font-semibold text-zinc-900 dark:text-white">My status</p>
                            <p className="truncate text-sm text-zinc-500">
                                {feed.mine.length
                                    ? `${feed.mine.length} ${feed.mine.length === 1 ? "update" : "updates"} · ${timeAgo(feed.mine[feed.mine.length - 1].createdAt)} · ${feed.mine.reduce((n, s) => n + (s.viewCount || 0), 0)} views`
                                    : "Tap to add a status update"}
                            </p>
                        </div>
                    </button>
                    {feed.mine.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setComposer({ mode: "text" })}
                            title="Add another"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-400"
                        >
                            <Plus size={18} />
                        </button>
                    )}
                </div>
                {/* Quick create cards */}
                {feed.mine.length === 0 && !loading && (
                    <div className="mx-3 mb-2 mt-1 grid grid-cols-2 gap-2">
                        <button
                            onClick={() => setComposer({ mode: "text" })}
                            className="flex h-20 flex-col items-center justify-center gap-1 rounded-2xl text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5"
                            style={{ background: "linear-gradient(135deg,#6366f1,#a855f7)" }}
                        >
                            <Type size={20} /> Text
                        </button>
                        <button
                            onClick={() => fileRef.current?.click()}
                            className="flex h-20 flex-col items-center justify-center gap-1 rounded-2xl text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5"
                            style={{ background: "linear-gradient(135deg,#f43f5e,#fb923c)" }}
                        >
                            <ImagePlus size={20} /> Photo
                        </button>
                    </div>
                )}

                {loading && (
                    <div className="space-y-2 p-3">
                        {[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800/60" />)}
                    </div>
                )}

                {!loading && feed.recent.length > 0 && (
                    <>
                        <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Recent updates</p>
                        {feed.recent.map((g, i) => (
                            <Row key={g.user._id} group={g} onOpen={() => setViewer({ groups: others, startGroup: i, own: false })} />
                        ))}
                    </>
                )}

                {!loading && feed.viewed.length > 0 && (
                    <>
                        <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Viewed updates</p>
                        {feed.viewed.map((g, i) => (
                            <Row key={g.user._id} group={g} onOpen={() => setViewer({ groups: others, startGroup: feed.recent.length + i, own: false })} />
                        ))}
                    </>
                )}

                {!loading && others.length === 0 && (
                    <div className="flex flex-col items-center px-8 pt-12 text-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                            <CircleDashed size={28} />
                        </div>
                        <h3 className="mt-4 font-semibold text-zinc-900 dark:text-white">No updates from friends</h3>
                        <p className="mt-1 text-sm text-zinc-500">
                            Your friends' statuses appear here for 24 hours.
                        </p>
                    </div>
                )}

                <p className="px-6 pt-8 text-center text-xs text-zinc-400">
                    🔒 Only your friends can see your status. Updates disappear after 24 hours.
                </p>
            </div>
            {viewer && (
                <StatusViewer
                    groups={viewer.own ? [{ user, statuses: feed.mine }] : viewer.groups}
                    startGroup={viewer.startGroup}
                    own={viewer.own}
                    onClose={closeViewer}
                    onViewed={markSeen}
                    onDeleted={(id) => setFeed((f) => ({ ...f, mine: f.mine.filter((s) => s._id !== id) }))}
                />
            )}

            {composer && (
                <StatusComposer
                    mode={composer.mode}
                    file={composer.file}
                    onClose={() => setComposer(null)}
                    onPosted={(status) => setFeed((f) => ({ ...f, mine: [...f.mine, status] }))}
                />
            )}
        </div>
    );
};

export default StatusPanel;
